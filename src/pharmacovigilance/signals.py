"""Disproportionality analysis for FAERS drug-event pairs.

Metrics are report-level, not patient-level incidence. A signal is a
hypothesis-generating flag; it is not evidence of causality.
"""

from __future__ import annotations

from typing import Any

import numpy as np
import pandas as pd
from scipy.stats import chi2

EVENT_CATEGORIES: list[tuple[str, tuple[str, ...]]] = [
    ("Medication & product use", ("dose", "administration", "product use", "exposure", "medication error", "overdose", "wrong", "device", "therapeutic response", "product quality", "inappropriate")),
    ("Cardiac", ("cardiac", "myocardial", "arrhythm", "atrial", "ventricular", "heart", "tachycard", "bradycard", "palpitation", "pericard")),
    ("Vascular", ("thrombo", "embol", "haemorrh", "hemorrh", "hypertens", "hypotens", "vascul", "aort", "aneurysm", "infarction")),
    ("Gastrointestinal", ("nausea", "vomit", "diarrh", "constipation", "abdominal", "gastr", "intestin", "colitis", "pancreat", "hepat", "liver", "dyspep", "oesophag")),
    ("Infections", ("infection", "pneumonia", "sepsis", "covid", "influenza", "tubercul", "candid", "herpes", "urinary tract", "cellulitis", "abscess")),
    ("Respiratory", ("dyspnoea", "dyspnea", "cough", "respiratory", "pulmonary", "pleural", "asthma", "hypoxia", "apnoea", "apnea", "oxygen")),
    ("Neurological", ("headache", "dizz", "seizure", "neuropath", "paraesth", "paresth", "tremor", "migraine", "syncope", "encephal", "cerebro", "stroke", "ataxia")),
    ("Psychiatric", ("depress", "anxiety", "suicid", "insomnia", "psychosis", "hallucin", "mania", "panic", "agitation", "confusion", "delirium")),
    ("Musculoskeletal", ("arthralg", "myalg", "muscle", "back pain", "bone", "fracture", "osteonecrosis", "tendon", "joint")),
    ("Renal & urinary", ("renal", "kidney", "neph", "urinary", "bladder", "dialysis", "oliguria", "haematuria", "hematuria")),
    ("Metabolic & endocrine", ("hypogly", "hypergly", "diabet", "thyroid", "adrenal", "electrolyte", "sodium", "potassium", "acidosis", "dehydration", "weight")),
    ("Haematological", ("anaemia", "anemia", "neutropen", "thrombocytopen", "leukopen", "pancytopen", "coagul", "haematoma", "hematoma", "lymphopen")),
    ("Skin & hypersensitivity", ("rash", "urticaria", "prurit", "dermat", "angioedema", "stevens", "toxic epidermal", "hypersens", "anaphyl")),
    ("Eye & ear", ("vision", "ocular", "retin", "uveitis", "blind", "hearing", "tinnitus", "vertigo", "ear")),
    ("Neoplasm", ("neoplasm", "tumour", "tumor", "cancer", "carcinoma", "lymphoma", "leukaemia", "leukemia", "metasta")),
    ("Injury & procedural", ("fall", "injury", "fracture", "device", "procedural", "overdose", "off label", "medication error", "wrong")),
]


def _category(event: str) -> str:
    text = event.lower()
    for category, keywords in EVENT_CATEGORIES:
        if any(keyword in text for keyword in keywords):
            return category
    return "Other"


def _event_key(value: str) -> str:
    tokens = [token for token in value.lower().replace("'", "").replace("-", " ").split() if token]
    return " ".join(sorted(tokens))


def _bh_qvalues(pvalues: np.ndarray) -> np.ndarray:
    n = len(pvalues)
    if n == 0:
        return pvalues
    order = np.argsort(pvalues)
    ranked = pvalues[order]
    qvalues = ranked * n / np.arange(1, n + 1)
    qvalues = np.minimum.accumulate(qvalues[::-1])[::-1]
    result = np.empty_like(qvalues)
    result[order] = np.clip(qvalues, 0.0, 1.0)
    return result


def _disproportionality(a: np.ndarray, drug_total: np.ndarray, event_total: np.ndarray, total: int) -> dict[str, np.ndarray]:
    a = a.astype(float)
    b = np.maximum(drug_total - a, 0.0)
    c = np.maximum(event_total - a, 0.0)
    d = np.maximum(total - a - b - c, 0.0)
    # Haldane-Anscombe correction for empty cells; the raw counts stay untouched.
    aa, bb, cc, dd = a + 0.5, b + 0.5, c + 0.5, d + 0.5
    ror = (aa * dd) / (bb * cc)
    ror_se = np.sqrt(1 / aa + 1 / bb + 1 / cc + 1 / dd)
    ror_low = np.exp(np.log(ror) - 1.96 * ror_se)
    ror_high = np.exp(np.log(ror) + 1.96 * ror_se)
    prr = (aa / (aa + bb)) / (cc / (cc + dd))
    prr_se = np.sqrt(1 / aa - 1 / (aa + bb) + 1 / cc - 1 / (cc + dd))
    prr_low = np.exp(np.log(prr) - 1.96 * prr_se)
    prr_high = np.exp(np.log(prr) + 1.96 * prr_se)
    n = a + b + c + d
    chi2_stat = n * (np.abs(a * d - b * c) - n / 2) ** 2 / np.maximum((a + b) * (c + d) * (a + c) * (b + d), 1e-9)
    pvalue = chi2.sf(np.clip(chi2_stat, 0, None), 1)
    expected = drug_total * event_total / max(total, 1)
    return {
        "a": a,
        "b": b,
        "c": c,
        "d": d,
        "ror": ror,
        "ror_low": ror_low,
        "ror_high": ror_high,
        "prr": prr,
        "prr_low": prr_low,
        "prr_high": prr_high,
        "chi2": chi2_stat,
        "pvalue": pvalue,
        "expected": expected,
    }


def compute_signals(tables: dict[str, pd.DataFrame]) -> pd.DataFrame:
    total = int(tables["cases"]["primaryid"].nunique())
    pairs = tables["pairs"].copy()
    pairs = pairs.merge(tables["drug_counts"].rename(columns={"cases": "drug_total"}), on="drug", how="left")
    pairs = pairs.merge(tables["event_counts"].rename(columns={"cases": "event_total"}), on="event", how="left")
    stats = _disproportionality(
        pairs["cases"].to_numpy(),
        pairs["drug_total"].to_numpy(),
        pairs["event_total"].to_numpy(),
        total,
    )
    for key, value in stats.items():
        pairs[key] = value
    pairs["qvalue"] = _bh_qvalues(pairs["pvalue"].to_numpy())
    pairs["signal"] = (
        (pairs["a"] >= 3)
        & (pairs["ror_low"] > 1.0)
        & (pairs["prr"] >= 2.0)
        & (pairs["chi2"] >= 4.0)
        & (pairs["qvalue"] < 0.05)
    )
    pairs["priority"] = np.log2(np.maximum(pairs["ror_low"], 1.0)) * np.sqrt(pairs["a"])
    pairs["category"] = pairs["event"].map(_category)
    indications = tables.get("indications")
    indication_map: dict[str, set[str]] = {}
    if indications is not None and not indications.empty:
        for drug, group in indications.groupby("drug"):
            indication_map[str(drug)] = {_event_key(str(value)) for value in group["indication"]}
    pairs["indication_confounded"] = [
        _event_key(str(event)) in indication_map.get(str(drug), set())
        for drug, event in zip(pairs["drug"], pairs["event"], strict=True)
    ]
    pairs["safety_signal"] = pairs["signal"] & ~pairs["indication_confounded"]
    pairs["priority_signal"] = (
        pairs["safety_signal"]
        & (pairs["a"] >= 20)
        & (pairs["ror_low"] >= 3.0)
        & (pairs["prr"] >= 10.0)
        & (pairs["qvalue"] < 0.01)
    )
    pairs = pairs.sort_values(["priority_signal", "safety_signal", "signal", "priority"], ascending=[False, False, False, False]).reset_index(drop=True)
    return pairs


def compute_temporal(tables: dict[str, pd.DataFrame], signals: pd.DataFrame) -> pd.DataFrame:
    cases = tables["cases"]
    total_by_period = cases.groupby("period")["primaryid"].nunique().to_dict()
    drug_period = tables["drug_cases"].merge(cases[["primaryid", "period"]], on="primaryid", how="left")
    drug_period = drug_period.groupby(["drug", "period"])["primaryid"].nunique().rename("drug_total").reset_index()
    event_period = tables["event_cases"].merge(cases[["primaryid", "period"]], on="primaryid", how="left")
    event_period = event_period.groupby(["event", "period"])["primaryid"].nunique().rename("event_total").reset_index()
    pairs = tables["pair_period"].merge(drug_period, on=["drug", "period"], how="left").merge(
        event_period, on=["event", "period"], how="left"
    )
    rows = []
    for period in ["2025-H1", "2025-H2"]:
        subset = pairs[pairs["period"] == period].copy()
        total = int(total_by_period.get(period, 0))
        if subset.empty or total == 0:
            continue
        stats = _disproportionality(
            subset["cases"].to_numpy(),
            subset["drug_total"].to_numpy(),
            subset["event_total"].to_numpy(),
            total,
        )
        for key in ["ror", "ror_low", "ror_high", "prr"]:
            subset[key] = stats[key]
        subset["period"] = period
        rows.append(subset[["drug", "event", "period", "cases", "drug_total", "event_total", "ror", "ror_low", "ror_high", "prr"]])
    temporal = pd.concat(rows, ignore_index=True)
    wide = temporal.pivot_table(index=["drug", "event"], columns="period", values=["cases", "ror", "ror_low"], aggfunc="first").reset_index()
    wide.columns = ["_".join([str(part) for part in column if part]).strip("_") for column in wide.columns.to_flat_index()]
    base = signals[["drug", "event", "category", "a", "signal", "safety_signal", "indication_confounded", "priority"]].rename(columns={"a": "a_total"})
    wide = wide.merge(base, on=["drug", "event"], how="left")
    wide["ror_ratio"] = wide["ror_2025-H2"] / wide["ror_2025-H1"].replace(0, np.nan)
    wide["emerging"] = (
        (wide["cases_2025-H1"] >= 5)
        & (wide["cases_2025-H2"] >= 5)
        & (wide["ror_low_2025-H2"] > 1.0)
        & (wide["ror_ratio"] >= 1.5)
        & ~wide["indication_confounded"].fillna(False)
    )
    wide["declining"] = (
        (wide["cases_2025-H1"] >= 5)
        & (wide["cases_2025-H2"] >= 5)
        & (wide["ror_low_2025-H1"] > 1.0)
        & (wide["ror_ratio"] <= 0.67)
        & ~wide["indication_confounded"].fillna(False)
    )
    wide["new_in_h2"] = (wide["cases_2025-H1"].fillna(0) < 5) & (wide["cases_2025-H2"] >= 10) & ~wide["indication_confounded"].fillna(False)
    return wide.sort_values(["emerging", "ror_ratio", "cases_2025-H2"], ascending=[False, False, False]).reset_index(drop=True)


def event_taxonomy(tables: dict[str, pd.DataFrame]) -> tuple[pd.DataFrame, pd.DataFrame]:
    events = tables["event_serious"].copy()
    events["serious_rate"] = events["serious_cases"] / events["cases"].replace(0, np.nan)
    events["death_lt_rate"] = events["death_lt_cases"] / events["cases"].replace(0, np.nan)
    events["category"] = events["event"].map(_category)
    events = events.sort_values("cases", ascending=False).reset_index(drop=True)
    categories = events.groupby("category", as_index=False).agg(events=("event", "nunique"), cases=("cases", "sum"), serious_cases=("serious_cases", "sum"))
    categories["serious_rate"] = categories["serious_cases"] / categories["cases"].replace(0, np.nan)
    categories = categories.sort_values("cases", ascending=False).reset_index(drop=True)
    return events, categories


def drug_profiles(signals: pd.DataFrame, tables: dict[str, pd.DataFrame]) -> list[dict[str, Any]]:
    serious = tables["drug_serious"].set_index("drug")
    profiles = []
    for drug, group in signals.groupby("drug"):
        top = group.sort_values(["priority_signal", "safety_signal", "signal", "priority"], ascending=[False, False, False, False]).head(12)
        row = serious.loc[drug] if drug in serious.index else None
        profiles.append(
            {
                "drug": drug,
                "cases": int(row["cases"]) if row is not None else int(group["drug_total"].max()),
                "serious_cases": int(row["serious_cases"]) if row is not None else 0,
                "death_lt_cases": int(row["death_lt_cases"]) if row is not None else 0,
                "serious_rate": round(float(row["serious_cases"] / max(1, row["cases"])), 4) if row is not None else 0.0,
                "death_lt_rate": round(float(row["death_lt_cases"] / max(1, row["cases"])), 4) if row is not None else 0.0,
                "median_age": round(float(row["median_age"]), 1) if row is not None and np.isfinite(row["median_age"]) else None,
                "signals": [
                    {
                        "event": item["event"],
                        "category": item["category"],
                        "a": int(item["a"]),
                        "ror": round(float(item["ror"]), 3),
                        "ror_low": round(float(item["ror_low"]), 3),
                        "prr": round(float(item["prr"]), 3),
                        "qvalue": round(float(item["qvalue"]), 5),
                        "signal": bool(item["signal"]),
                        "safety_signal": bool(item["safety_signal"]),
                        "priority_signal": bool(item["priority_signal"]),
                        "indication_confounded": bool(item["indication_confounded"]),
                    }
                    for _, item in top.iterrows()
                ],
            }
        )
    return sorted(profiles, key=lambda item: item["cases"], reverse=True)


def summary_payload(
    signals: pd.DataFrame,
    temporal: pd.DataFrame,
    events: pd.DataFrame,
    categories: pd.DataFrame,
    tables: dict[str, pd.DataFrame],
) -> dict[str, Any]:
    total = int(tables["cases"]["primaryid"].nunique())
    signal_count = int(signals["signal"].sum())
    safety_signal_count = int(signals["safety_signal"].sum())
    priority_signal_count = int(signals["priority_signal"].sum())
    top_signals = signals[signals["priority_signal"]].head(2000)
    return {
        "total_cases": total,
        "total_reports": len(tables["cases"]),
        "serious_cases": int(tables["cases"]["serious"].sum()),
        "death_lt_cases": int(tables["cases"]["death_lt"].sum()),
        "serious_rate": round(float(tables["cases"]["serious"].mean()), 4),
        "death_lt_rate": round(float(tables["cases"]["death_lt"].mean()), 4),
        "drugs": len(tables["drug_counts"]),
        "events": len(events),
        "pairs": len(signals),
        "signals": signal_count,
        "safety_signals": safety_signal_count,
        "priority_signals": priority_signal_count,
        "indication_confounded_signals": signal_count - safety_signal_count,
        "signal_rate": round(priority_signal_count / max(1, len(signals)), 4),
        "top_signals": top_signals,
        "temporal_emerging": int(temporal["emerging"].sum()),
        "temporal_declining": int(temporal["declining"].sum()),
        "categories": categories,
    }
