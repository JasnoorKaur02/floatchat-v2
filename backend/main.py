"""
FloatChat Backend — FastAPI + ChromaDB
======================================
Run:  uvicorn main:app --reload --port 8000
"""

from __future__ import annotations

import csv
import io
import json
import os
import tempfile
from contextlib import asynccontextmanager
from typing import Any, Union

import chromadb
import httpx
import numpy as np
import xarray as xr
from fastapi import FastAPI, File, HTTPException, Request, UploadFile, BackgroundTasks
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
from chromadb.utils import embedding_functions

from seed_data import (
    ANOMALY_HISTORY,
    ARGO_PROFILES,
    OCEAN_KNOWLEDGE,
    profile_to_text,
)

# ---------------------------------------------------------------------------
# ChromaDB — persistent local store (declared early so lifespan can use it)
# ---------------------------------------------------------------------------

CHROMA_PATH = os.path.join(os.path.dirname(__file__), "chroma_db")

print("FloatChat backend starting on Railway...")
print(f"ChromaDB path: {CHROMA_PATH}")

chroma_client = chromadb.PersistentClient(path=CHROMA_PATH)

default_ef = embedding_functions.DefaultEmbeddingFunction()

col_profiles  = chroma_client.get_or_create_collection("argo_profiles",  embedding_function=default_ef)
col_knowledge = chroma_client.get_or_create_collection("ocean_knowledge", embedding_function=default_ef)
col_anomalies = chroma_client.get_or_create_collection("anomaly_history", embedding_function=default_ef)


# ---------------------------------------------------------------------------
# Seed helper — used by lifespan and GET /seed
# ---------------------------------------------------------------------------

async def seed_database() -> dict:
    """Load Indian Ocean mock data into all three ChromaDB collections."""
    if ARGO_PROFILES:
        texts = [profile_to_text(p) for p in ARGO_PROFILES]
        col_profiles.upsert(
            ids       = [p["id"] for p in ARGO_PROFILES],
            documents = texts,
            metadatas = [
                {k: str(v) for k, v in p.items() if k != "id"}
                for p in ARGO_PROFILES
            ],
        )

    if OCEAN_KNOWLEDGE:
        texts = [k["text"] for k in OCEAN_KNOWLEDGE]
        col_knowledge.upsert(
            ids       = [k["id"] for k in OCEAN_KNOWLEDGE],
            documents = texts,
            metadatas = [{"topic": k["topic"]} for k in OCEAN_KNOWLEDGE],
        )

    if ANOMALY_HISTORY:
        texts = [a["text"] for a in ANOMALY_HISTORY]
        col_anomalies.upsert(
            ids       = [a["id"] for a in ANOMALY_HISTORY],
            documents = texts,
            metadatas = [
                {k: str(v) for k, v in a.items() if k not in ("id", "text")}
                for a in ANOMALY_HISTORY
            ],
        )

    return {
        "argo_profiles":   col_profiles.count(),
        "ocean_knowledge": col_knowledge.count(),
        "anomaly_history": col_anomalies.count(),
    }


# ---------------------------------------------------------------------------
# Lifespan — auto-seed on startup if collections are empty
# ---------------------------------------------------------------------------

@asynccontextmanager
async def lifespan(app: FastAPI):
    try:
        profiles_count = col_profiles.count()
        knowledge_count = col_knowledge.count()
        anomaly_count = col_anomalies.count()

        if profiles_count == 0:
            print("Collections empty — auto-seeding...")
            await seed_database()
            print("Auto-seed complete!")
        else:
            print(f"Collections have data: {profiles_count} profiles, "
                  f"{knowledge_count} knowledge, {anomaly_count} anomalies")
    except Exception as e:
        print(f"Startup seed error: {e}")

    yield


# ---------------------------------------------------------------------------
# App + CORS
# ---------------------------------------------------------------------------

app = FastAPI(title="FloatChat API", version="1.0.0", lifespan=lifespan)

app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost:3000",
        "https://floatflow-dash.vercel.app",
    ],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# ---------------------------------------------------------------------------
# Pydantic schemas
# ---------------------------------------------------------------------------

class FloatRecord(BaseModel):
    id:       str
    floatId:  str
    lat:      float
    lon:      float
    date:     str
    temp:     float
    salinity: float
    depth:    float | int
    region:   str
    program:  str | None = None
    cycle:    int | None = None


class QueryRequest(BaseModel):
    question:    str
    activeFloat: str | None = None
    activeTab:   str | None = None


# ---------------------------------------------------------------------------
# Helpers
# ---------------------------------------------------------------------------

def _record_to_text(r: FloatRecord) -> str:
    lat_dir = "N" if r.lat >= 0 else "S"
    lon_dir = "E" if r.lon >= 0 else "W"
    return (
        f"Float {r.floatId} at {abs(r.lat):.2f}°{lat_dir} "
        f"{abs(r.lon):.2f}°{lon_dir} on {r.date}: "
        f"surface temp {r.temp}°C, salinity {r.salinity} PSU, "
        f"depth {r.depth}m, region {r.region}"
        + (f", program {r.program}" if r.program else "")
        + (f", cycle {r.cycle}" if r.cycle is not None else "")
        + "."
    )


def _safe_float(val: Any, default: float = 0.0) -> float:
    try:
        f = float(val)
        return default if (np.isnan(f) or np.isinf(f)) else f
    except Exception:
        return default


# ---------------------------------------------------------------------------
# ARGO GDAC DAC lookup — try the five largest data centres in order
# ---------------------------------------------------------------------------

GDAC_BASE = "https://data-argo.ifremer.fr/dac"
GDAC_DACS = ["incois", "csio", "kordi", "aoml", "coriolis", "bodc", "meds", "nmdis"]


async def _fetch_gdac_nc(wmo_id: str) -> bytes:
    """Try each DAC in turn; return raw .nc bytes on first hit."""
    async with httpx.AsyncClient(timeout=30.0) as client:
        for dac in GDAC_DACS:
            url = f"{GDAC_BASE}/{dac}/{wmo_id}/{wmo_id}_prof.nc"
            resp = await client.get(url)
            if resp.status_code == 200:
                return resp.content
    raise HTTPException(
        status_code=404,
        detail=f"WMO {wmo_id} not found on GDAC. Checked DACs: {GDAC_DACS}",
    )


def _parse_nc_bytes(raw: bytes) -> dict[str, Any]:
    """
    Parse ARGO standard NetCDF bytes with xarray.
    Returns a JSON-serialisable summary dict.
    """
    with tempfile.NamedTemporaryFile(suffix=".nc", delete=False) as tmp:
        tmp.write(raw)
        tmp_path = tmp.name

    try:
        ds = xr.open_dataset(tmp_path, engine="netcdf4", mask_and_scale=True)

        def _str_var(name: str) -> list[str]:
            if name not in ds:
                return []
            raw_val = ds[name].values
            if raw_val.dtype.kind in ("S", "U", "O"):
                if raw_val.ndim == 1:
                    return [str(v).strip() for v in raw_val]
                return ["".join(str(c) for c in row).strip() for row in raw_val]
            return [str(v) for v in raw_val.flatten()]

        wmo_list = _str_var("PLATFORM_NUMBER")
        dates     = _str_var("JULD")

        lats  = ds["LATITUDE"].values.tolist()  if "LATITUDE"  in ds else []
        lons  = ds["LONGITUDE"].values.tolist() if "LONGITUDE" in ds else []
        pres  = ds["PRES"].values.tolist()      if "PRES"      in ds else []
        temps = ds["TEMP"].values.tolist()      if "TEMP"      in ds else []
        psals = ds["PSAL"].values.tolist()      if "PSAL"      in ds else []

        n_prof = int(ds.dims.get("N_PROF", 0))

        profiles: list[dict] = []
        for i in range(n_prof):
            profiles.append(
                {
                    "profile":   i + 1,
                    "wmo":       wmo_list[i] if i < len(wmo_list) else None,
                    "date":      dates[i]    if i < len(dates)    else None,
                    "lat":       lats[i]     if i < len(lats)     else None,
                    "lon":       lons[i]     if i < len(lons)     else None,
                    "n_levels":  len(pres[i]) if pres else 0,
                    "pres_range": (
                        [_safe_float(pres[i][0]), _safe_float(pres[i][-1])]
                        if pres and len(pres[i]) > 1
                        else []
                    ),
                    "temp_surface": _safe_float(temps[i][0]) if temps else None,
                    "psal_surface": _safe_float(psals[i][0]) if psals else None,
                }
            )

        ds.close()
        return {
            "n_profiles": n_prof,
            "variables":  sorted(ds.data_vars),
            "dimensions": dict(ds.dims),
            "profiles":   profiles,
        }
    finally:
        os.unlink(tmp_path)


# ---------------------------------------------------------------------------
# Endpoints
# ---------------------------------------------------------------------------

@app.get("/health")
async def health() -> dict:
    """Return server status and collection document counts."""
    return {
        "status":      "ok",
        "model":       "chromadb-default-ef",
        "chroma_path": CHROMA_PATH,
        "collections": {
            "argo_profiles":   col_profiles.count(),
            "ocean_knowledge": col_knowledge.count(),
            "anomaly_history": col_anomalies.count(),
        },
    }


@app.get("/floats")
async def get_floats():
    try:
        results = col_profiles.get(include=["metadatas"])
        metadatas = results.get("metadatas", [])

        # Group by floatId, keep latest record per float
        float_map = {}
        for meta in metadatas:
            if not meta:
                continue
            fid = meta.get("floatId", "unknown")
            if fid not in float_map:
                float_map[fid] = meta
            else:
                existing_date = float_map[fid].get("date", "")
                new_date = meta.get("date", "")
                if new_date > existing_date:
                    float_map[fid] = meta

        floats = []
        for fid, meta in float_map.items():
            floats.append({
                "floatId":  fid,
                "lat":      _safe_float(meta.get("lat", 0)),
                "lon":      _safe_float(meta.get("lon", 0)),
                "temp":     _safe_float(meta.get("temp", 0)),
                "salinity": _safe_float(meta.get("salinity", 0)),
                "date":     meta.get("date", ""),
                "region":   meta.get("region", "Indian Ocean"),
                "program":  meta.get("program", "ARGO"),
                "depth":    _safe_float(meta.get("depth", 0)),
                "status":   "active",
            })

        floats.sort(key=lambda x: x["date"], reverse=True)
        return {"floats": floats, "total": len(floats)}
    except Exception as e:
        return {"floats": [], "total": 0, "error": str(e)}


@app.get("/float/{wmo_id}/profile")
async def get_float_profile(wmo_id: str):
    try:
        results = col_profiles.get(
            where={"floatId": wmo_id},
            include=["metadatas", "documents"],
        )
        metadatas = results.get("metadatas", [])

        profiles = []
        for meta in metadatas:
            if not meta:
                continue
            profiles.append({
                "date":     meta.get("date", ""),
                "lat":      _safe_float(meta.get("lat", 0)),
                "lon":      _safe_float(meta.get("lon", 0)),
                "temp":     _safe_float(meta.get("temp", 0)),
                "salinity": _safe_float(meta.get("salinity", 0)),
                "depth":    _safe_float(meta.get("depth", 0)),
            })

        profiles.sort(key=lambda x: x["depth"])
        return {"floatId": wmo_id, "profiles": profiles, "total": len(profiles)}
    except Exception as e:
        return {"floatId": wmo_id, "profiles": [], "total": 0, "error": str(e)}


@app.get("/float/{wmo_id}/timeseries")
async def get_float_timeseries(wmo_id: str):
    try:
        results = col_profiles.get(
            where={"floatId": wmo_id},
            include=["metadatas"],
        )
        metadatas = results.get("metadatas", [])

        timeseries = []
        for meta in metadatas:
            if not meta:
                continue
            timeseries.append({
                "date":     meta.get("date", ""),
                "lat":      _safe_float(meta.get("lat", 0)),
                "lon":      _safe_float(meta.get("lon", 0)),
                "temp":     _safe_float(meta.get("temp", 0)),
                "salinity": _safe_float(meta.get("salinity", 0)),
            })

        timeseries.sort(key=lambda x: x["date"])
        return {"floatId": wmo_id, "timeseries": timeseries, "total": len(timeseries)}
    except Exception as e:
        return {"floatId": wmo_id, "timeseries": [], "total": 0, "error": str(e)}


@app.get("/profiles/all")
async def get_profiles_all():
    try:
        results = col_profiles.get(include=["metadatas"])
        metadatas = results.get("metadatas", [])

        float_ids = set()
        regions   = set()
        temps, salinities, dates = [], [], []

        for meta in metadatas:
            if not meta:
                continue
            if meta.get("floatId"):
                float_ids.add(meta["floatId"])
            if meta.get("region"):
                regions.add(meta["region"])
            try:
                if meta.get("temp"):
                    temps.append(float(meta["temp"]))
            except Exception:
                pass
            try:
                if meta.get("salinity"):
                    salinities.append(float(meta["salinity"]))
            except Exception:
                pass
            if meta.get("date"):
                dates.append(meta["date"])

        return {
            "total_profiles":  len(metadatas),
            "unique_floats":   len(float_ids),
            "regions":         list(regions),
            "total_regions":   len(regions),
            "avg_temp":        round(sum(temps) / len(temps), 2) if temps else 0,
            "avg_salinity":    round(sum(salinities) / len(salinities), 2) if salinities else 0,
            "date_range": {
                "earliest": min(dates) if dates else "",
                "latest":   max(dates) if dates else "",
            },
            "float_ids": list(float_ids),
        }
    except Exception as e:
        return {"total_profiles": 0, "unique_floats": 0, "error": str(e)}


@app.get("/seed")
async def seed() -> dict:
    """
    Load realistic Indian Ocean mock data into all three ChromaDB collections.
    Safe to call multiple times — existing IDs are updated, not duplicated.
    """
    counts = await seed_database()
    return {"seeded": counts}


@app.post("/embed-profiles")
async def embed_profiles(request: Request) -> dict:
    """
    Embed float records and store them in argo_profiles.
    Accepts both formats:
      - Array directly:          [{ id, floatId, lat, ... }, ...]
      - Object with profiles key: { "profiles": [...] }
    """
    body = await request.json()

    # Normalise to a flat list
    if isinstance(body, dict):
        raw_list = body.get("profiles", [])
    elif isinstance(body, list):
        raw_list = body
    else:
        raise HTTPException(status_code=400, detail="Body must be a JSON array or {profiles: [...]}")

    if not raw_list:
        raise HTTPException(status_code=400, detail="No records provided.")

    records = [FloatRecord(**item) for item in raw_list]

    texts = [_record_to_text(r) for r in records]

    col_profiles.upsert(
        ids       = [r.id for r in records],
        documents = texts,
        metadatas = [
            {
                "floatId":  r.floatId,
                "lat":      str(r.lat),
                "lon":      str(r.lon),
                "date":     r.date,
                "temp":     str(r.temp),
                "salinity": str(r.salinity),
                "depth":    str(r.depth),
                "region":   r.region,
                "program":  r.program or "",
                "cycle":    str(r.cycle) if r.cycle is not None else "",
            }
            for r in records
        ],
    )

    return {"embedded": len(records), "total_profiles": col_profiles.count()}


@app.post("/parse-csv")
async def parse_csv(file: UploadFile = File(...)) -> dict:
    """
    Accept a CSV upload. Auto-detect column types.
    Returns parsed rows as JSON array plus column summary.
    """
    if not file.filename or not file.filename.lower().endswith(".csv"):
        raise HTTPException(status_code=400, detail="File must be a .csv")

    content = await file.read()
    text    = content.decode("utf-8-sig", errors="replace")

    reader  = csv.DictReader(io.StringIO(text))
    if reader.fieldnames is None:
        raise HTTPException(status_code=422, detail="CSV appears empty or malformed.")

    rows: list[dict] = []
    for row in reader:
        parsed: dict[str, Any] = {}
        for k, v in row.items():
            v = v.strip() if v else ""
            try:
                parsed[k] = int(v)
            except ValueError:
                try:
                    parsed[k] = float(v)
                except ValueError:
                    parsed[k] = v
        rows.append(parsed)

    return {
        "filename": file.filename,
        "columns":  list(reader.fieldnames),
        "n_rows":   len(rows),
        "rows":     rows,
    }


@app.post("/parse-netcdf")
async def parse_netcdf(file: UploadFile = File(...)) -> dict:
    """
    Accept a .nc file upload, parse with xarray, return a structured summary.
    Handles ARGO standard profile files (N_PROF × N_LEVELS).
    """
    fname = (file.filename or "").lower()
    if not (fname.endswith(".nc") or fname.endswith(".nc4")):
        raise HTTPException(status_code=400, detail="File must be a .nc or .nc4")

    raw = await file.read()
    return _parse_nc_bytes(raw)


@app.get("/fetch-gdac/{wmo_id}")
async def fetch_gdac(wmo_id: str) -> dict:
    """
    Fetch a real ARGO profile NetCDF from the IFREMER GDAC, parse it,
    and return the structured summary. Tries all major DAC centres in order.

    Example:  GET /fetch-gdac/6901234
    """
    wmo_id = wmo_id.strip()
    if not wmo_id.isdigit():
        raise HTTPException(status_code=400, detail="WMO ID must be numeric.")

    raw = await _fetch_gdac_nc(wmo_id)
    summary = _parse_nc_bytes(raw)
    summary["wmo_id"] = wmo_id
    summary["source"] = "IFREMER GDAC"
    return summary


@app.post("/query")
async def query(req: QueryRequest) -> dict:
    """
    Semantic search across all three ChromaDB collections.

    Request body:
      {
        "question":    "What is the temperature anomaly in the Arabian Sea?",
        "activeFloat": "WMO-7903199",   // optional — boosts float-specific results
        "activeTab":   "profile"         // optional — hints which collection to weight
      }

    Returns top-5 chunks ranked by relevance, with source metadata.
    """
    if not req.question.strip():
        raise HTTPException(status_code=400, detail="question must not be empty.")

    # Build a richer query string when context is available
    query_text = req.question
    if req.activeFloat:
        query_text += f" Float {req.activeFloat}"
    if req.activeTab:
        query_text += f" {req.activeTab}"

    # How many results to pull from each collection
    tab = (req.activeTab or "").lower()
    if tab in ("profile", "fleet"):
        n_profiles, n_knowledge, n_anomalies = 4, 2, 2
    elif tab in ("timeseries", "map"):
        n_profiles, n_knowledge, n_anomalies = 3, 2, 3
    else:
        n_profiles, n_knowledge, n_anomalies = 3, 3, 2

    results: list[dict] = []

    def _query_col(col, n: int, source: str):
        if col.count() == 0:
            return
        actual_n = min(n, col.count())
        res = col.query(query_texts=[query_text], n_results=actual_n)
        for doc, meta, dist in zip(
            res["documents"][0],
            res["metadatas"][0],
            res["distances"][0],
        ):
            results.append(
                {
                    "source":    source,
                    "text":      doc,
                    "metadata":  meta,
                    "score":     round(1.0 - dist, 4),  # cosine similarity
                }
            )

    _query_col(col_profiles,  n_profiles,  "argo_profiles")
    _query_col(col_knowledge, n_knowledge, "ocean_knowledge")
    _query_col(col_anomalies, n_anomalies, "anomaly_history")

    # Rank all chunks by cosine similarity (descending), return top 5
    results.sort(key=lambda x: x["score"], reverse=True)
    top5 = results[:5]

    return {
        "question": req.question,
        "context":  {
            "activeFloat": req.activeFloat,
            "activeTab":   req.activeTab,
        },
        "results": top5,
        "total_candidates": len(results),
    }
@app.get("/seed-indian-ocean")
async def seed_indian_ocean(background_tasks: BackgroundTasks):
    async def run_seeder():
        import httpx
        print("Discovering Indian Ocean floats from Argovis...")
        discovered_ids = []
        try:
            async with httpx.AsyncClient(timeout=30) as client:
                url = "https://argovis-api.colorado.edu/platforms"
                params = {"polygon": [[20,-60],[120,-60],[120,30],[20,30],[20,-60]]}
                response = await client.get(url, params=params)
                if response.status_code == 200:
                    platforms = response.json()
                    for platform in platforms[:50]:
                        wmo = platform.get("platform_id") or platform.get("_id") if isinstance(platform, dict) else str(platform)
                        if wmo:
                            discovered_ids.append(str(wmo))
                    print(f"Discovered {len(discovered_ids)} floats")
        except Exception as e:
            print(f"Argovis failed: {e}")

        total = 0
        for wmo_id in discovered_ids:
            try:
                data = await fetch_gdac_data(wmo_id)
                if data and data.get("profiles"):
                    profiles = data["profiles"]
                    documents, ids, metadatas = [], [], []
                    for p in profiles:
                        wmo_clean = str(p.get("wmo", wmo_id)).replace("b'","").replace("'","").strip()
                        doc = f"Float WMO-{wmo_clean} at {p['lat']:.2f}N {p['lon']:.2f}E on {p['date'][:10]}: surface temp {p['temp_surface']:.1f}C, salinity {p['psal_surface']:.2f} PSU."
                        documents.append(doc)
                        ids.append(f"{wmo_clean}_{p['date'][:10]}_{p['profile']}")
                        metadatas.append({
                            "floatId": f"WMO-{wmo_clean}",
                            "lat": str(p["lat"]),
                            "lon": str(p["lon"]),
                            "date": p["date"][:10],
                            "temp": str(p["temp_surface"]),
                            "salinity": str(p["psal_surface"]),
                        })
                    for i in range(0, len(documents), 50):
                        argo_profiles.upsert(
                            documents=documents[i:i+50],
                            ids=ids[i:i+50],
                            metadatas=metadatas[i:i+50]
                        )
                    total += len(profiles)
                    print(f"Seeded WMO-{wmo_id}: {len(profiles)} profiles")
                await asyncio.sleep(1)
            except Exception as e:
                print(f"Failed WMO-{wmo_id}: {e}")
        print(f"Done! {total} total profiles embedded")

    background_tasks.add_task(run_seeder)
    return {"status": "seeding_started", "message": f"Discovering and fetching real Indian Ocean floats dynamically from Argovis API"}