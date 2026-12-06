"""FAERS quarterly ASCII ingestion, case deduplication and drug-event counts.

The public FAERS extracts are *not* cumulative. A case can appear in several
quarters as a follow-up. We keep the highest case version (then the latest FDA
receipt date) and use only the drug/reaction rows attached to that primary id.

No raw FAERS file is committed to the repository. The pipeline writes compact
parquet intermediates and browser-ready aggregates.
"""

from __future__ import annotations

import hashlib
import re
import zipfile
from collections.abc import Iterable, Iterator
from dataclasses import dataclass
from pathlib import Path
from urllib.request import urlretrieve

import numpy as np
import pandas as pd

QUARTERS = ["2025Q1", "2025Q2", "2025Q3", "2025Q4"]
BASE_URL = "https://fis.fda.gov/content/Exports/faers_ascii_{quarter_lower}.zip"

DEMO_COLUMNS = [
    "primaryid",
    "caseid",
    "caseversion",
    "fda_dt",
    "rept_dt",
    "event_dt",
    "sex",
    "age",
    "age_cod",
    "reporter_country",
    "occr_country",
    "rept_cod",
]
DRUG_COLUMNS = ["primaryid", "caseid", "drug_seq", "role_cod", "drugname", "prod_ai", "route", "dose_vbm"]
REAC_COLUMNS = ["primaryid", "caseid", "pt"]
OUTC_COLUMNS = ["primaryid", "caseid", "outc_cod"]
INDI_COLUMNS = ["primaryid", "caseid", "indi_drug_seq", "indi_pt"]

SERIOUS_CODES = {"DE", "LT", "HO", "DS", "CA", "RI"}
DEATH_LT_CODES = {"DE", "LT"}

# A transparent, deliberately bounded panel. The dashboard is not a full
# dictionary of every product in FAERS.
PANEL: dict[str, list[str]] = {
    "TIRZEPATIDE": ["TIRZEPATIDE", "MOUNJARO", "ZEPBOUND"],
    "SEMAGLUTIDE": ["SEMAGLUTIDE", "OZEMPIC", "WEGOVY", "RYBELSUS"],
    "EMPAGLIFLOZIN": ["EMPAGLIFLOZIN", "JARDIANCE"],
    "DAPAGLIFLOZIN": ["DAPAGLIFLOZIN", "FARXIGA"],
    "METFORMIN": ["METFORMIN", "GLUCOPHAGE"],
    "ATORVASTATIN": ["ATORVASTATIN", "LIPITOR"],
    "ROSUVASTATIN": ["ROSUVASTATIN", "CRESTOR"],
    "APIXABAN": ["APIXABAN", "ELIQUIS"],
    "RIVAROXABAN": ["RIVAROXABAN", "XARELTO"],
    "WARFARIN": ["WARFARIN", "COUMADIN"],
    "IBUPROFEN": ["IBUPROFEN", "ADVIL", "MOTRIN"],
    "NAPROXEN": ["NAPROXEN", "ALEVE"],
    "ACETAMINOPHEN": ["ACETAMINOPHEN", "PARACETAMOL", "TYLENOL"],
    "AMOXICILLIN": ["AMOXICILLIN", "AMOXIL"],
    "AZITHROMYCIN": ["AZITHROMYCIN", "ZITHROMAX"],
    "DOXYCYCLINE": ["DOXYCYCLINE", "VIBRAMYCIN"],
    "SERTRALINE": ["SERTRALINE", "ZOLOFT"],
    "FLUOXETINE": ["FLUOXETINE", "PROZAC"],
    "ESCITALOPRAM": ["ESCITALOPRAM", "LEXAPRO"],
    "BUPROPION": ["BUPROPION", "WELLBUTRIN"],
    "METHYLPHENIDATE": ["METHYLPHENIDATE", "RITALIN", "CONCERTA"],
    "ADALIMUMAB": ["ADALIMUMAB", "HUMIRA"],
    "PEMBROLIZUMAB": ["PEMBROLIZUMAB", "KEYTRUDA"],
    "NIVOLUMAB": ["NIVOLUMAB", "OPDIVO"],
    "TRASTUZUMAB": ["TRASTUZUMAB", "HERCEPTIN"],
    "DUPILUMAB": ["DUPILUMAB", "DUPIXENT"],
    "USTEKINUMAB": ["USTEKINUMAB", "STELARA"],
    "INFLIXIMAB": ["INFLIXIMAB", "INFLECTRA", "REMICADE"],
    "RITUXIMAB": ["RITUXIMAB", "RITUXAN"],
    "TOCILIZUMAB": ["TOCILIZUMAB", "ACTEMRA"],
    "VEDOLIZUMAB": ["VEDOLIZUMAB", "ENTYVIO"],
    "OMALIZUMAB": ["OMALIZUMAB", "XOLAIR"],
    "ETANERCEPT": ["ETANERCEPT", "ENBREL"],
    "PREDNISONE": ["PREDNISONE"],
    "METHOTREXATE": ["METHOTREXATE"],
    "GABAPENTIN": ["GABAPENTIN"],
    "PANTOPRAZOLE": ["PANTOPRAZOLE"],
    "FUROSEMIDE": ["FUROSEMIDE"],
    "LEVOTHYROXINE": ["LEVOTHYROXINE"],
    "LENALIDOMIDE": ["LENALIDOMIDE", "REVLIMID"],
}

ALIAS_TO_CANONICAL = {alias: canonical for canonical, aliases in PANEL.items() for alias in aliases}

SALT_SUFFIXES = {
    "HYDROCHLORIDE",
    "BESYLATE",
    "MESYLATE",
    "MALEATE",
    "TARTRATE",
    "CITRATE",
    "SUCCINATE",
    "ACETATE",
    "PHOSPHATE",
    "SULFATE",
    "SODIUM",
    "POTASSIUM",
    "CALCIUM",
    "MAGNESIUM",
    "DIHYDRATE",
    "MONOHYDRATE",
    "HYDRATE",
    "FUMARATE",
    "OXALATE",
    "LACTATE",
    "GLUCONATE",
    "BROMIDE",
    "CHLORIDE",
    "IODIDE",
    "NITRATE",
    "CARBONATE",
    "BICARBONATE",
    "AMMONIUM",
    "MEGLUMINE",
    "DIPROPIONATE",
    "PROPIONATE",
    "VALERATE",
    "FUROATE",
    "PALMITATE",
    "STEARATE",
    "BENZOATE",
    "SALICYLATE",
    "GLYCINATE",
}


@dataclass(frozen=True)
class Sources:
    raw_dir: Path
    processed_dir: Path


def download_quarters(raw_dir: Path, quarters: Iterable[str] = QUARTERS, *, force: bool = False) -> list[Path]:
    """Download and extract the four FAERS ASCII quarters, keeping only needed tables."""

    raw_dir.mkdir(parents=True, exist_ok=True)
    paths: list[Path] = []
    for quarter in quarters:
        zip_path = raw_dir / f"faers_ascii_{quarter.lower()}.zip"
        if force or not zip_path.exists():
            url = BASE_URL.format(quarter_lower=quarter.lower())
            print(f"[download] {url}")
            urlretrieve(url, zip_path)
        target = raw_dir / quarter / "ASCII"
        target.mkdir(parents=True, exist_ok=True)
        suffix = quarter[2:]
        wanted = [
            f"ASCII/DEMO{suffix}.txt",
            f"ASCII/DRUG{suffix}.txt",
            f"ASCII/REAC{suffix}.txt",
            f"ASCII/OUTC{suffix}.txt",
            f"ASCII/INDI{suffix}.txt",
        ]
        with zipfile.ZipFile(zip_path) as archive:
            names = set(archive.namelist())
            for member in wanted:
                if member not in names:
                    raise FileNotFoundError(f"{member} not found in {zip_path}")
                archive.extract(member, raw_dir / quarter)
        paths.append(raw_dir / quarter)
    return paths


def _read_ascii(path: Path, columns: list[str]) -> pd.DataFrame:
    return pd.read_csv(
        path,
        sep="$",
        usecols=columns,
        dtype=str,
        encoding="latin-1",
        on_bad_lines="skip",
        low_memory=False,
    )


def load_kept_cases(raw_dir: Path, quarters: Iterable[str] = QUARTERS) -> pd.DataFrame:
    """Load all quarterly DEMO files and keep the latest version of each case."""

    frames = []
    for quarter in quarters:
        path = raw_dir / quarter / "ASCII" / f"DEMO{quarter[2:]}.txt"
        frame = _read_ascii(path, DEMO_COLUMNS)
        frame["quarter"] = quarter
        frames.append(frame)
    demo = pd.concat(frames, ignore_index=True)
    demo["caseversion_num"] = pd.to_numeric(demo["caseversion"], errors="coerce").fillna(0).astype(int)
    demo["fda_dt_num"] = pd.to_numeric(demo["fda_dt"], errors="coerce").fillna(0).astype(int)
    demo = demo.sort_values(["caseid", "caseversion_num", "fda_dt_num", "primaryid"])
    kept = demo.drop_duplicates("caseid", keep="last").copy()
    kept["period"] = np.where(
        pd.to_numeric(kept["fda_dt"].str[4:6], errors="coerce").fillna(0) <= 6,
        "2025-H1",
        "2025-H2",
    )
    kept["age_years"] = _age_to_years(kept["age"], kept["age_cod"])
    return kept[
        [
            "primaryid",
            "caseid",
            "caseversion",
            "fda_dt",
            "rept_dt",
            "event_dt",
            "sex",
            "age",
            "age_cod",
            "age_years",
            "reporter_country",
            "occr_country",
            "rept_cod",
            "quarter",
            "period",
        ]
    ].reset_index(drop=True)


def _age_to_years(age: pd.Series, code: pd.Series) -> pd.Series:
    values = pd.to_numeric(age, errors="coerce")
    factor = code.str.upper().map({"YR": 1.0, "MON": 1 / 12, "WK": 1 / 52, "DY": 1 / 365, "DEC": 10.0})
    return (values * factor).astype(float)


def normalize_drug(prod_ai: str | float, drugname: str | float) -> str | None:
    """Map an active ingredient or brand to the curated panel."""

    for raw in (prod_ai, drugname):
        if not isinstance(raw, str) or not raw.strip():
            continue
        text = re.sub(r"[^A-Z0-9 ]", " ", raw.upper().strip())
        text = re.sub(r"\s+", " ", text).strip()
        tokens = text.split()
        while tokens and tokens[-1] in SALT_SUFFIXES:
            tokens.pop()
        candidate = " ".join(tokens)
        if candidate in ALIAS_TO_CANONICAL:
            return ALIAS_TO_CANONICAL[candidate]
        if candidate in PANEL:
            return candidate
    return None


def normalize_event(value: str | float) -> str | None:
    if not isinstance(value, str) or not value.strip():
        return None
    text = re.sub(r"\s+", " ", value.strip())
    return text[:180]


def read_outcomes(path: Path) -> pd.DataFrame:
    frame = _read_ascii(path, OUTC_COLUMNS).drop_duplicates(["primaryid", "outc_cod"])
    frame["serious"] = frame["outc_cod"].isin(SERIOUS_CODES)
    frame["death_lt"] = frame["outc_cod"].isin(DEATH_LT_CODES)
    return (
        frame.groupby("primaryid", as_index=False)
        .agg(serious=("serious", "max"), death_lt=("death_lt", "max"), outcomes=("outc_cod", lambda values: "|".join(sorted(set(values)))))
    )


def read_drugs(path: Path, kept_ids: set[str]) -> pd.DataFrame:
    frame = _read_ascii(path, DRUG_COLUMNS)
    frame = frame[frame["primaryid"].isin(kept_ids)].copy()
    frame["drug"] = [normalize_drug(ai, name) for ai, name in zip(frame["prod_ai"], frame["drugname"], strict=True)]
    frame = frame.dropna(subset=["drug"])
    return frame[["primaryid", "caseid", "drug", "drug_seq", "role_cod", "route"]]


def read_events(path: Path, kept_ids: set[str]) -> pd.DataFrame:
    frame = _read_ascii(path, REAC_COLUMNS)
    frame = frame[frame["primaryid"].isin(kept_ids)].copy()
    frame["event"] = frame["pt"].map(normalize_event)
    frame = frame.dropna(subset=["event"]).drop_duplicates(["primaryid", "event"])
    return frame[["primaryid", "caseid", "event"]]


def build_dataset(raw_dir: Path, processed_dir: Path, *, quarters: Iterable[str] = QUARTERS, cache: bool = True) -> dict[str, pd.DataFrame]:
    """Build case-level and aggregate tables with a small, explicit memory footprint."""

    processed_dir.mkdir(parents=True, exist_ok=True)
    demo_path = processed_dir / "cases.parquet"
    if cache and demo_path.exists():
        cases = pd.read_parquet(demo_path)
    else:
        cases = load_kept_cases(raw_dir, quarters)
        cases.to_parquet(demo_path, index=False)

    pair_parts: list[pd.DataFrame] = []
    period_parts: list[pd.DataFrame] = []
    event_parts: list[pd.DataFrame] = []
    drug_parts: list[pd.DataFrame] = []
    outcome_parts: list[pd.DataFrame] = []
    text_parts: list[pd.DataFrame] = []
    indication_parts: list[pd.DataFrame] = []

    for quarter in quarters:
        base = raw_dir / quarter / "ASCII"
        suffix = quarter[2:]
        kept = cases[cases["quarter"] == quarter]
        kept_ids = set(kept["primaryid"].astype(str))
        outcomes = read_outcomes(base / f"OUTC{suffix}.txt")
        outcomes = outcomes[outcomes["primaryid"].isin(kept_ids)]
        outcome_parts.append(outcomes)

        drugs = read_drugs(base / f"DRUG{suffix}.txt", kept_ids)
        drug_parts.append(drugs)
        indications = _read_ascii(base / f"INDI{suffix}.txt", INDI_COLUMNS)
        indications = indications[indications["primaryid"].isin(kept_ids)]
        indications["indication"] = indications["indi_pt"].map(normalize_event)
        indication_links = (
            drugs.merge(indications, left_on=["primaryid", "drug_seq"], right_on=["primaryid", "indi_drug_seq"], how="inner")
            .dropna(subset=["indication"])
            .drop_duplicates(["primaryid", "drug", "indication"])
        )
        indication_parts.append(
            indication_links.groupby(["drug", "indication"], as_index=False).agg(cases=("primaryid", "nunique"))
        )
        events = read_events(base / f"REAC{suffix}.txt", kept_ids)
        event_parts.append(events)
        text = (
            events.groupby("primaryid", as_index=False)
            .agg(text=("event", lambda values: " | ".join(sorted(set(values))[:20])), n_events=("event", "nunique"))
        )
        text_parts.append(text)

        merged = drugs.drop_duplicates(["primaryid", "drug"]).merge(events, on=["primaryid", "caseid"], how="inner")
        merged = merged.drop_duplicates(["primaryid", "drug", "event"])
        if not merged.empty:
            pair_parts.append(merged.groupby(["drug", "event"], as_index=False).size().rename(columns={"size": "cases"}))
            merged = merged.merge(kept[["primaryid", "period"]], on="primaryid", how="left")
            period_parts.append(
                merged.drop_duplicates(["primaryid", "drug", "event"])
                .groupby(["drug", "event", "period"], as_index=False)
                .size()
                .rename(columns={"size": "cases"})
            )

    all_outcomes = pd.concat(outcome_parts).drop_duplicates("primaryid").set_index("primaryid")
    cases["serious"] = cases["primaryid"].map(all_outcomes["serious"]).to_numpy(dtype=bool, na_value=False)
    cases["death_lt"] = cases["primaryid"].map(all_outcomes["death_lt"]).to_numpy(dtype=bool, na_value=False)
    cases.to_parquet(demo_path, index=False)

    drugs = pd.concat(drug_parts, ignore_index=True).drop_duplicates(["primaryid", "drug"])
    events = pd.concat(event_parts, ignore_index=True).drop_duplicates(["primaryid", "event"])
    outcomes = pd.concat(outcome_parts, ignore_index=True).drop_duplicates("primaryid")
    text = pd.concat(text_parts, ignore_index=True).drop_duplicates("primaryid")
    pairs = pd.concat(pair_parts, ignore_index=True).groupby(["drug", "event"], as_index=False)["cases"].sum()
    indications = pd.concat(indication_parts, ignore_index=True).groupby(["drug", "indication"], as_index=False)["cases"].sum()
    drugs_unique = drugs.drop_duplicates(["primaryid", "drug"])
    drug_counts = drugs_unique.groupby("drug", as_index=False).agg(cases=("primaryid", "nunique"))
    event_counts = events.groupby("event", as_index=False).agg(cases=("primaryid", "nunique"))

    # Seriousness by drug and by event, computed from case-level flags.
    case_flags = cases[["primaryid", "serious", "death_lt", "period", "age_years", "sex"]]
    drug_serious = drugs_unique.merge(case_flags, on="primaryid", how="left").groupby("drug", as_index=False).agg(
        cases=("primaryid", "nunique"),
        serious_cases=("serious", "sum"),
        death_lt_cases=("death_lt", "sum"),
        median_age=("age_years", "median"),
    )
    event_serious = events.merge(case_flags, on="primaryid", how="left").groupby("event", as_index=False).agg(
        cases=("primaryid", "nunique"),
        serious_cases=("serious", "sum"),
        death_lt_cases=("death_lt", "sum"),
    )

    pair_period = pd.concat(period_parts, ignore_index=True).groupby(["drug", "event", "period"], as_index=False)["cases"].sum()

    tables = {
        "cases": cases,
        "pairs": pairs,
        "drug_counts": drug_counts,
        "event_counts": event_counts,
        "drug_serious": drug_serious,
        "event_serious": event_serious,
        "pair_period": pair_period,
        "drug_cases": drugs,
        "event_cases": events,
        "outcomes": outcomes,
        "text": text,
        "indications": indications,
    }
    for name, frame in tables.items():
        if name not in {"cases", "indications"}:
            frame.to_parquet(processed_dir / f"{name}.parquet", index=False)
    indications.to_parquet(processed_dir / "indications.parquet", index=False)
    return tables


def data_manifest(raw_dir: Path) -> list[dict[str, object]]:
    rows = []
    for quarter in QUARTERS:
        zip_path = raw_dir / f"faers_ascii_{quarter.lower()}.zip"
        rows.append(
            {
                "quarter": quarter,
                "zip_mb": round(zip_path.stat().st_size / 1024**2, 1) if zip_path.exists() else None,
                "sha256": hashlib.sha256(zip_path.read_bytes()).hexdigest() if zip_path.exists() else None,
                "source": BASE_URL.format(quarter_lower=quarter.lower()),
                "format": "FDA FAERS ASCII quarterly extract (DEMO, DRUG, REAC, OUTC)",
            }
        )
    return rows


def quarter_files(raw_dir: Path, quarter: str) -> Iterator[Path]:
    base = raw_dir / quarter / "ASCII"
    suffix = quarter[2:]
    for table in ["DEMO", "DRUG", "REAC", "OUTC"]:
        yield base / f"{table}{suffix}.txt"
