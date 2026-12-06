"""Serious-outcome triage from coded MedDRA reaction terms.

This is not free-text narrative NLP: FAERS public extracts contain coded
preferred terms, not the unstructured case narrative. The classifier learns
which combinations of coded terms are associated with a serious outcome. It
is a triage demonstration, not a causal or diagnostic model.
"""

from __future__ import annotations

from typing import Any

import numpy as np
import pandas as pd
from sklearn.calibration import calibration_curve
from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.linear_model import LogisticRegression
from sklearn.metrics import (
    average_precision_score,
    brier_score_loss,
    confusion_matrix,
    f1_score,
    roc_auc_score,
    roc_curve,
)
from sklearn.model_selection import train_test_split

RANDOM_STATE = 2026
SAMPLE_SIZE = 250_000


def _metrics(y_true: np.ndarray, probability: np.ndarray) -> dict[str, float]:
    threshold = 0.5
    prediction = probability >= threshold
    tn, fp, fn, tp = confusion_matrix(y_true, prediction, labels=[0, 1]).ravel()
    fpr, tpr, thresholds = roc_curve(y_true, probability)
    best_index = int(np.argmax(tpr - fpr))
    best_threshold = float(thresholds[best_index])
    best_prediction = probability >= best_threshold
    return {
        "auroc": round(float(roc_auc_score(y_true, probability)), 4),
        "auprc": round(float(average_precision_score(y_true, probability)), 4),
        "brier": round(float(brier_score_loss(y_true, probability)), 4),
        "prevalence": round(float(np.mean(y_true)), 4),
        "f1_at_0_5": round(float(f1_score(y_true, prediction)), 4),
        "sensitivity": round(float(tp / max(1, tp + fn)), 4),
        "specificity": round(float(tn / max(1, tn + fp)), 4),
        "best_threshold": round(best_threshold, 4),
        "f1_best": round(float(f1_score(y_true, best_prediction)), 4),
        "tp": int(tp),
        "tn": int(tn),
        "fp": int(fp),
        "fn": int(fn),
    }


def _calibration(y_true: np.ndarray, probability: np.ndarray) -> list[dict[str, float]]:
    fraction, mean_predicted = calibration_curve(y_true, probability, n_bins=10, strategy="quantile")
    return [
        {"predicted": round(float(pred), 4), "observed": round(float(obs), 4), "n": 1}
        for pred, obs in zip(mean_predicted, fraction, strict=True)
    ]


def _weighted_ece(y_true: np.ndarray, probability: np.ndarray, n_bins: int = 10) -> float:
    bins = np.linspace(0.0, 1.0, n_bins + 1)
    indices = np.clip(np.digitize(probability, bins) - 1, 0, n_bins - 1)
    total = len(y_true)
    value = 0.0
    for index in range(n_bins):
        mask = indices == index
        if not np.any(mask):
            continue
        value += abs(float(np.mean(y_true[mask])) - float(np.mean(probability[mask]))) * float(np.sum(mask)) / total
    return round(value, 4)


def _fit(train: pd.DataFrame, test: pd.DataFrame) -> tuple[dict[str, Any], LogisticRegression, TfidfVectorizer]:
    vectorizer = TfidfVectorizer(
        lowercase=True,
        ngram_range=(1, 2),
        min_df=3,
        max_features=6000,
        sublinear_tf=True,
        strip_accents="unicode",
    )
    x_train = vectorizer.fit_transform(train["text"])
    x_test = vectorizer.transform(test["text"])
    model = LogisticRegression(max_iter=1200, solver="liblinear", C=0.8, random_state=RANDOM_STATE)
    model.fit(x_train, train["serious"].astype(int))
    probability = model.predict_proba(x_test)[:, 1]
    metrics = _metrics(test["serious"].to_numpy(dtype=int), probability)
    metrics["ece_10"] = _weighted_ece(test["serious"].to_numpy(dtype=int), probability)
    fpr, tpr, _ = roc_curve(test["serious"].to_numpy(dtype=int), probability)
    roc = [
        {"fpr": round(float(x), 4), "tpr": round(float(y), 4)}
        for x, y in list(zip(fpr, tpr, strict=True))[:: max(1, len(fpr) // 60)]
    ]
    names = np.array(vectorizer.get_feature_names_out())
    coefficients = model.coef_[0]
    order = np.argsort(coefficients)
    top_positive = [
        {"term": str(names[index]), "coefficient": round(float(coefficients[index]), 4)}
        for index in order[::-1][:20]
    ]
    top_negative = [
        {"term": str(names[index]), "coefficient": round(float(coefficients[index]), 4)}
        for index in order[:20]
    ]
    result = {
        "metrics": metrics,
        "roc": roc,
        "calibration": _calibration(test["serious"].to_numpy(dtype=int), probability),
        "top_positive": top_positive,
        "top_negative": top_negative,
        "n_train": len(train),
        "n_test": len(test),
    }
    return result, model, vectorizer


def train_triage(tables: dict[str, pd.DataFrame], sample_size: int = SAMPLE_SIZE) -> dict[str, Any]:
    cases = tables["cases"][["primaryid", "serious", "period"]]
    text = tables["text"][["primaryid", "text", "n_events"]]
    data = text.merge(cases, on="primaryid", how="inner").dropna(subset=["text"])
    if len(data) > sample_size:
        data, _ = train_test_split(
            data,
            train_size=sample_size,
            random_state=RANDOM_STATE,
            stratify=data["serious"].astype(int),
        )
    data = data.reset_index(drop=True)
    train, test = train_test_split(
        data,
        test_size=0.25,
        random_state=RANDOM_STATE,
        stratify=data["serious"].astype(int),
    )
    random_result, model, vectorizer = _fit(train, test)

    h1 = data[data["period"] == "2025-H1"]
    h2 = data[data["period"] == "2025-H2"]
    temporal_result = None
    if len(h1) > 1000 and len(h2) > 1000:
        temporal_result, _, _ = _fit(h1, h2)
        temporal_result["direction"] = "train 2025-H1 → test 2025-H2"

    probability = model.predict_proba(vectorizer.transform(data["text"]))[:, 1]
    bins = np.linspace(0.0, 1.0, 16)
    histogram = []
    for label, name in [(0, "non-serious"), (1, "serious")]:
        counts, _ = np.histogram(probability[data["serious"].astype(int).to_numpy() == label], bins=bins)
        histogram.append({"label": name, "counts": counts.tolist()})

    return {
        "sample_size": len(data),
        "random_split": random_result,
        "temporal_split": temporal_result,
        "score_histogram": {"bins": [round(float(value), 3) for value in bins], "series": histogram},
        "vectorizer": {
            "ngram_range": [1, 2],
            "max_features": 6000,
            "min_df": 3,
            "sublinear_tf": True,
        },
        "model": {
            "type": "TF-IDF + logistic regression",
            "C": 0.8,
            "solver": "liblinear",
            "class_weight": "none",
        },
        "caveat": "Coded MedDRA preferred terms, not free-text narratives. Seriousness is a report-level outcome flag; the classifier is a triage demonstration.",
    }
