"""
seed_data.py — Realistic Indian Ocean ARGO mock data for FloatChat
Run directly:  python seed_data.py
Or via API:    GET /seed
"""

from datetime import datetime, timedelta
import math, random

# ---------------------------------------------------------------------------
# 1.  ARGO PROFILE RECORDS  (argo_profiles collection)
# ---------------------------------------------------------------------------

def _iso(days_ago: int) -> str:
    return (datetime.utcnow() - timedelta(days=days_ago)).strftime("%Y-%m-%d")


ARGO_PROFILES = [
    # ── Western Indian Ocean — warm pool ────────────────────────────────────
    {
        "id":       "prof-6901234-001",
        "floatId":  "WMO-6901234",
        "lat":      -5.2,
        "lon":      62.4,
        "date":     _iso(1),
        "temp":     29.6,
        "salinity": 35.1,
        "depth":    1200,
        "region":   "Western Indian Ocean",
        "program":  "India-Argo",
        "cycle":    42,
    },
    {
        "id":       "prof-6901234-002",
        "floatId":  "WMO-6901234",
        "lat":      -5.8,
        "lon":      62.1,
        "date":     _iso(11),
        "temp":     29.2,
        "salinity": 35.3,
        "depth":    1200,
        "region":   "Western Indian Ocean",
        "program":  "India-Argo",
        "cycle":    41,
    },
    # ── Arabian Sea ─────────────────────────────────────────────────────────
    {
        "id":       "prof-7903199-001",
        "floatId":  "WMO-7903199",
        "lat":      17.8,
        "lon":      62.4,
        "date":     _iso(2),
        "temp":     27.4,
        "salinity": 36.2,
        "depth":    800,
        "region":   "Arabian Sea",
        "program":  "India-Argo",
        "cycle":    155,
    },
    {
        "id":       "prof-7903199-002",
        "floatId":  "WMO-7903199",
        "lat":      18.3,
        "lon":      63.0,
        "date":     _iso(12),
        "temp":     27.1,
        "salinity": 36.4,
        "depth":    800,
        "region":   "Arabian Sea",
        "program":  "India-Argo",
        "cycle":    154,
    },
    # ── Bay of Bengal ───────────────────────────────────────────────────────
    {
        "id":       "prof-5907654-001",
        "floatId":  "WMO-5907654",
        "lat":      12.4,
        "lon":      86.3,
        "date":     _iso(3),
        "temp":     28.9,
        "salinity": 33.2,
        "depth":    350,
        "region":   "Bay of Bengal",
        "program":  "INCOIS",
        "cycle":    78,
    },
    {
        "id":       "prof-5907654-002",
        "floatId":  "WMO-5907654",
        "lat":      12.9,
        "lon":      85.7,
        "date":     _iso(13),
        "temp":     28.5,
        "salinity": 33.5,
        "depth":    350,
        "region":   "Bay of Bengal",
        "program":  "INCOIS",
        "cycle":    77,
    },
    # ── South Indian Ocean ──────────────────────────────────────────────────
    {
        "id":       "prof-4902876-001",
        "floatId":  "WMO-4902876",
        "lat":      -22.4,
        "lon":      72.3,
        "date":     _iso(1),
        "temp":     23.1,
        "salinity": 35.6,
        "depth":    2000,
        "region":   "South Indian Ocean",
        "program":  "India-Argo",
        "cycle":    321,
    },
    {
        "id":       "prof-4902876-002",
        "floatId":  "WMO-4902876",
        "lat":      -23.0,
        "lon":      72.8,
        "date":     _iso(11),
        "temp":     22.8,
        "salinity": 35.7,
        "depth":    2000,
        "region":   "South Indian Ocean",
        "program":  "India-Argo",
        "cycle":    320,
    },
    # ── Mozambique Channel ──────────────────────────────────────────────────
    {
        "id":       "prof-4904723-001",
        "floatId":  "WMO-4904723",
        "lat":      -18.5,
        "lon":      38.2,
        "date":     _iso(4),
        "temp":     27.8,
        "salinity": 35.4,
        "depth":    600,
        "region":   "Mozambique Channel",
        "program":  "Argo South Africa",
        "cycle":    44,
    },
    # ── Eastern Indian Ocean ────────────────────────────────────────────────
    {
        "id":       "prof-5904999-001",
        "floatId":  "WMO-5904999",
        "lat":      -10.6,
        "lon":      100.3,
        "date":     _iso(2),
        "temp":     28.3,
        "salinity": 34.0,
        "depth":    1500,
        "region":   "Eastern Indian Ocean",
        "program":  "AusFLOAT",
        "cycle":    88,
    },
    # ── Anomalous warm profile (SST spike) ──────────────────────────────────
    {
        "id":       "prof-7903199-anomaly",
        "floatId":  "WMO-7903199",
        "lat":      16.2,
        "lon":      61.8,
        "date":     _iso(30),
        "temp":     31.7,   # +4°C above climatology — anomalous
        "salinity": 35.9,
        "depth":    800,
        "region":   "Arabian Sea",
        "program":  "India-Argo",
        "cycle":    140,
    },
]


def profile_to_text(p: dict) -> str:
    """Convert a profile record to an embeddable natural-language sentence."""
    lat_dir = "N" if p["lat"] >= 0 else "S"
    lon_dir = "E" if p["lon"] >= 0 else "W"
    return (
        f"Float {p['floatId']} at {abs(p['lat']):.2f}°{lat_dir} "
        f"{abs(p['lon']):.2f}°{lon_dir} on {p['date']}: "
        f"surface temp {p['temp']}°C, salinity {p['salinity']} PSU, "
        f"depth {p['depth']}m, region {p['region']}, "
        f"program {p['program']}, cycle {p['cycle']}."
    )


# ---------------------------------------------------------------------------
# 2.  OCEAN KNOWLEDGE  (ocean_knowledge collection)
# ---------------------------------------------------------------------------

OCEAN_KNOWLEDGE = [
    {
        "id":    "ok-001",
        "topic": "Indian Ocean Dipole",
        "text": (
            "The Indian Ocean Dipole (IOD) is a coupled ocean-atmosphere phenomenon "
            "characterised by anomalous cooling of the eastern Indian Ocean and warming "
            "of the western Indian Ocean during its positive phase. A strong positive IOD "
            "typically elevates SST in the Arabian Sea by 1–2°C and suppresses rainfall "
            "over Indonesia and Australia while increasing precipitation over East Africa."
        ),
    },
    {
        "id":    "ok-002",
        "topic": "ARGO Float Technology",
        "text": (
            "ARGO floats are autonomous profiling instruments that drift at a parking depth "
            "(typically 1000 m), then descend to 2000 m before ascending to the surface "
            "while collecting CTD (conductivity, temperature, depth) profiles. Each cycle "
            "takes approximately 10 days. Data are transmitted via Iridium or ARGOS satellite "
            "as the float surfaces. The global fleet exceeds 4000 active floats."
        ),
    },
    {
        "id":    "ok-003",
        "topic": "Bay of Bengal Freshwater Lens",
        "text": (
            "The Bay of Bengal receives massive freshwater input from rivers (Ganges, Brahmaputra, "
            "Irrawaddy), creating a persistent low-salinity cap (33–34 PSU) at the surface. "
            "This stratification suppresses vertical mixing, trapping heat near the surface and "
            "leading to exceptionally warm SSTs (>29°C in summer) that fuel Bay of Bengal cyclones. "
            "ARGO floats in this region show a sharp halocline at 20–40 m depth."
        ),
    },
    {
        "id":    "ok-004",
        "topic": "Arabian Sea Upwelling",
        "text": (
            "The southwest monsoon (June–September) drives coastal upwelling along the coast of "
            "Oman and Somalia (Somali Current). Cold, nutrient-rich water from 100–200 m depth "
            "is brought to the surface, lowering SST by 4–6°C and creating one of the world's "
            "most productive fisheries. ARGO floats detect this as anomalously cool, high-salinity "
            "profiles near the western Arabian Sea boundary."
        ),
    },
    {
        "id":    "ok-005",
        "topic": "Indian Ocean Warm Pool",
        "text": (
            "The Indo-Pacific Warm Pool is the region where SSTs persistently exceed 28°C, "
            "centred on the eastern Indian Ocean and western Pacific. It is the largest "
            "reservoir of warm water on Earth and the primary driver of deep atmospheric "
            "convection. The 29°C isotherm marks the active convective zone; SSTs above "
            "30°C are considered anomalously warm and can intensify tropical cyclones rapidly."
        ),
    },
    {
        "id":    "ok-006",
        "topic": "Thermocline and Mixed Layer",
        "text": (
            "In the Indian Ocean, the mixed layer depth (MLD) ranges from 20–30 m in the "
            "Bay of Bengal to 60–80 m in the Arabian Sea. Below the MLD, temperature drops "
            "sharply through the thermocline from ~28°C to ~8°C over 100–400 m. "
            "ARGO float profiles resolve this structure with measurements at standard depths: "
            "5, 10, 20, 30, 50, 75, 100, 125, 150, 200, 250, 300, 400, 500, 600, 700, 800, "
            "1000, 1200, 1500, and 2000 m."
        ),
    },
    {
        "id":    "ok-007",
        "topic": "Salinity and Ocean Circulation",
        "text": (
            "Sea surface salinity (SSS) in the Indian Ocean ranges from 32 PSU in the "
            "Bay of Bengal to 37 PSU in the Red Sea outflow. High-salinity water from the "
            "Arabian Sea and Red Sea sinks and contributes to the Indian Ocean's intermediate "
            "water masses. ARGO floats have revolutionised salinity monitoring, revealing "
            "long-term freshening trends in the Bay of Bengal attributed to increased "
            "monsoonal precipitation under climate change."
        ),
    },
    {
        "id":    "ok-008",
        "topic": "Float Battery and Lifespan",
        "text": (
            "ARGO floats are powered by lithium batteries with an expected lifespan of "
            "3–5 years (approximately 150 profiling cycles). Battery level below 40% is "
            "considered a warning threshold; below 20% the float is at risk of data loss "
            "before the next transmission. Float operators may extend battery life by "
            "increasing the park depth interval or reducing profile frequency."
        ),
    },
    {
        "id":    "ok-009",
        "topic": "Mozambique Channel Eddies",
        "text": (
            "The Mozambique Channel is characterised by large (200–300 km diameter) mesoscale "
            "eddies that propagate southward at ~4 cm/s. These eddies significantly modulate "
            "SST (±2°C), mixed layer depth, and biological productivity. ARGO floats in the "
            "channel trace tight cyclonic and anticyclonic spirals, with warm-core anticyclones "
            "showing SSTs up to 1.5°C above the regional mean and deep 26°C isotherms."
        ),
    },
    {
        "id":    "ok-010",
        "topic": "ARGO Data Quality Control",
        "text": (
            "Real-time ARGO data undergo automated quality control (RT-QC) within 24 hours "
            "of transmission, flagging values outside climatological ranges (e.g., T > 40°C "
            "or S < 2 PSU). Delayed-mode quality control (DMQC) is performed within 12 months, "
            "applying salinity drift corrections using deep-ocean reference data. QC flags: "
            "1=good, 2=probably good, 3=probably bad, 4=bad, 9=missing."
        ),
    },
]


# ---------------------------------------------------------------------------
# 3.  ANOMALY HISTORY  (anomaly_history collection)
# ---------------------------------------------------------------------------

ANOMALY_HISTORY = [
    {
        "id":        "anom-001",
        "event":     "2019 Positive IOD",
        "date":      "2019-09-01",
        "region":    "Western Indian Ocean",
        "magnitude": "+1.8°C SST anomaly",
        "text": (
            "The 2019 Indian Ocean Dipole was one of the strongest positive events on record. "
            "SSTs in the western Indian Ocean (60–80°E) exceeded climatology by up to +1.8°C. "
            "The event contributed to catastrophic bushfires in Australia (suppressed rainfall "
            "in the east) and devastating floods in East Africa. ARGO floats recorded anomalously "
            "deep 28°C isotherms in the Arabian Sea and Mozambique Channel."
        ),
    },
    {
        "id":        "anom-002",
        "event":     "2020 Arabian Sea Heat Dome",
        "date":      "2020-05-18",
        "region":    "Arabian Sea",
        "magnitude": "+3.2°C SST anomaly",
        "text": (
            "In May 2020, a marine heat dome formed over the north Arabian Sea during a period "
            "of anomalously weak pre-monsoon winds. SSTs reached 34.2°C near the Oman coast, "
            "3.2°C above the 1981–2010 climatological mean. The event intensified Cyclone "
            "Nisarga (June 2020) before landfall near Mumbai. ARGO float WMO-7903199 recorded "
            "a surface temperature of 33.1°C — the highest in its deployment history."
        ),
    },
    {
        "id":        "anom-003",
        "event":     "2021 Bay of Bengal Super Cyclone Season",
        "date":      "2021-10-01",
        "region":    "Bay of Bengal",
        "magnitude": "+2.1°C SST anomaly",
        "text": (
            "October–November 2021 saw three consecutive cyclones (Gulab, Shaheen, Jawad) "
            "form in the Bay of Bengal over a background SST anomaly of +2.1°C. Anomalously "
            "shallow mixed layers (15–20 m) and fresh surface conditions (32.5 PSU) from "
            "above-normal monsoon rainfall created ideal rapid intensification conditions. "
            "ARGO floats deployed by INCOIS documented the heat content anomaly in the upper 100 m."
        ),
    },
    {
        "id":        "anom-004",
        "event":     "2023 Global Ocean Warming Record",
        "date":      "2023-07-04",
        "region":    "Global / Indian Ocean",
        "magnitude": "+0.9°C above 2016 record",
        "text": (
            "Global mean SST set a new daily record on 4 July 2023 at 20.96°C, surpassing "
            "the previous record from 2016 by 0.9°C. The Indian Ocean contributed significantly: "
            "SSTs across the basin were 0.5–1.2°C above the 20th-century average. Indian Ocean "
            "ARGO floats recorded the anomaly as a persistent shoaling of the 26°C isotherm "
            "and elevated ocean heat content in the 0–300 m layer."
        ),
    },
    {
        "id":        "anom-005",
        "event":     "2024 Mascarene High Weakening",
        "date":      "2024-02-10",
        "region":    "South Indian Ocean",
        "magnitude": "-15% trade wind anomaly",
        "text": (
            "An unusually weak Mascarene High anticyclone in February 2024 reduced southeast "
            "trade winds by ~15%, slowing the subtropical gyre and decreasing upwelling off "
            "the Agulhas Current retroflection. South Indian Ocean SSTs south of 25°S warmed "
            "by 0.8–1.4°C. ARGO float WMO-4902876 recorded the deepest mixed layer since "
            "deployment (87 m vs. 58 m climatological mean) at 22°S, 72°E."
        ),
    },
    {
        "id":        "anom-006",
        "event":     "2024 Western Indian Ocean Coral Bleaching",
        "date":      "2024-04-15",
        "region":    "Western Indian Ocean",
        "magnitude": "Degree Heating Weeks > 8 DHW",
        "text": (
            "Mass coral bleaching was declared across the Western Indian Ocean in April 2024, "
            "including the Seychelles, Maldives, and Chagos Archipelago. Accumulated thermal "
            "stress exceeded 8 Degree Heating Weeks — the threshold for near-total bleaching. "
            "SSTs remained 1.5–2.5°C above mean March–April climatology for six consecutive "
            "weeks. ARGO float WMO-6901234 at 5°S, 62°E recorded surface temperatures of "
            "31.2°C on 18 April 2024."
        ),
    },
]
