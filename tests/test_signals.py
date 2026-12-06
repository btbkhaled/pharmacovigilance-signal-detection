from __future__ import annotations

import numpy as np
import pandas as pd

from pharmacovigilance.signals import _bh_qvalues, _category, _disproportionality, _event_key


def test_disproportionality_matches_hand_calculation() -> None:
    a = np.array([20.0])
    drug_total = np.array([100.0])
    event_total = np.array([200.0])
    total = 10_000
    stats = _disproportionality(a, drug_total, event_total, total)
    b = 80.0
    c = 180.0
    d = 9_720.0
    aa, bb, cc, dd = a[0] + 0.5, b + 0.5, c + 0.5, d + 0.5
    expected_ror = (aa * dd) / (bb * cc)
    expected_prr = (aa / (aa + bb)) / (cc / (cc + dd))
    assert np.isclose(stats["ror"][0], expected_ror)
    assert np.isclose(stats["prr"][0], expected_prr)
    assert stats["ror_low"][0] < stats["ror"][0] < stats["ror_high"][0]
    assert 0.0 <= stats["pvalue"][0] <= 1.0


def test_bh_qvalues_are_monotone_and_bounded() -> None:
    pvalues = np.array([0.001, 0.02, 0.03, 0.2, 0.9])
    qvalues = _bh_qvalues(pvalues)
    assert np.all((qvalues >= 0) & (qvalues <= 1))
    assert qvalues[0] <= qvalues[1] <= qvalues[2] <= qvalues[3] <= qvalues[4]


def test_event_key_is_word_order_insensitive() -> None:
    assert _event_key("Dermatitis atopic") == _event_key("atopic dermatitis")
    assert _event_key("Colitis ulcerative") == _event_key("ulcerative colitis")
    assert _event_key("Dermatitis atopic") != _event_key("Dermatitis")


def test_category_rules_are_deterministic() -> None:
    assert _category("Incorrect dose administered") == "Medication & product use"
    assert _category("Myocardial infarction") == "Cardiac"
    assert _category("Pneumonia") == "Infections"
    assert _category("Unclassified term") == "Other"


def test_toy_signal_table_flags_indication_confounding() -> None:
    from pharmacovigilance.signals import compute_signals

    cases = pd.DataFrame(
        {
            "primaryid": [f"P{i}" for i in range(1000)],
            "serious": [False] * 700 + [True] * 300,
            "period": ["2025-H1"] * 500 + ["2025-H2"] * 500,
        }
    )
    pairs = pd.DataFrame(
        {
            "drug": ["DRUG_A", "DRUG_A", "DRUG_B"],
            "event": ["Rash", "Dermatitis atopic", "Headache"],
            "cases": [40, 50, 30],
        }
    )
    drug_counts = pd.DataFrame({"drug": ["DRUG_A", "DRUG_B"], "cases": [100, 100]})
    event_counts = pd.DataFrame({"event": ["Rash", "Dermatitis atopic", "Headache"], "cases": [80, 60, 100]})
    indications = pd.DataFrame({"drug": ["DRUG_A"], "indication": ["Dermatitis atopic"], "cases": [60]})
    tables = {
        "cases": cases,
        "pairs": pairs,
        "drug_counts": drug_counts,
        "event_counts": event_counts,
        "indications": indications,
        "drug_serious": pd.DataFrame(),
        "event_serious": pd.DataFrame(),
        "pair_period": pd.DataFrame(),
        "drug_cases": pd.DataFrame(),
        "event_cases": pd.DataFrame(),
    }
    result = compute_signals(tables)
    row = result[result["event"] == "Dermatitis atopic"].iloc[0]
    assert bool(row["indication_confounded"]) is True
    assert bool(row["safety_signal"]) is False
