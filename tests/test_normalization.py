from __future__ import annotations

from pharmacovigilance.faers import normalize_drug, normalize_event


def test_brand_and_salt_normalization() -> None:
    assert normalize_drug("", "MOUNJARO") == "TIRZEPATIDE"
    assert normalize_drug("", "DUPIXENT") == "DUPILUMAB"
    assert normalize_drug("PANTOPRAZOLE SODIUM", "") == "PANTOPRAZOLE"
    assert normalize_drug("METFORMIN HYDROCHLORIDE", "") == "METFORMIN"
    assert normalize_drug("SEMAGLUTIDE", "") == "SEMAGLUTIDE"
    assert normalize_drug("NOT_A_PANEL_DRUG", "") is None


def test_event_normalization() -> None:
    assert normalize_event("  Dermatitis   atopic ") == "Dermatitis atopic"
    assert normalize_event("") is None
    assert normalize_event(None) is None
