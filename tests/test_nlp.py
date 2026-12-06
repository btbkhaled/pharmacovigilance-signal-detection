from __future__ import annotations

import pandas as pd

from pharmacovigilance.nlp import train_triage


def test_triage_trains_on_a_small_synthetic_table() -> None:
    rows = []
    for index in range(400):
        serious = index % 2 == 0
        text = "Death | Hospitalisation" if serious else "Rash | Headache"
        rows.append({"primaryid": f"P{index}", "text": text, "n_events": 2, "serious": serious, "period": "2025-H1" if index < 250 else "2025-H2"})
    table = pd.DataFrame(rows)
    result = train_triage({"cases": table[["primaryid", "serious", "period"]], "text": table[["primaryid", "text", "n_events"]]}, sample_size=1000)
    assert 0.5 <= result["random_split"]["metrics"]["auroc"] <= 1.0
    assert result["sample_size"] == 400
    assert len(result["random_split"]["top_positive"]) > 0
