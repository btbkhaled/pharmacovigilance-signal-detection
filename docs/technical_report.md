# Signal Desk — technical report

**Snapshot:** 2026-12-06  
**Data:** FDA FAERS 2025 Q1–Q4, ASCII quarterly extracts  
**Scope:** Research and teaching. No causal, incidence, regulatory or clinical claim.

## 1. Objective

Build an auditable pharmacovigilance workspace that:

1. deduplicates quarterly FAERS cases;
2. computes report-level drug–event disproportionality;
3. separates indication-confounded pairs from safety signals;
4. compares 2025 H1 and H2 reporting patterns;
5. demonstrates a serious-outcome triage model on coded terms;
6. exposes every formula, denominator and limitation in a static dashboard.

## 2. Data

| Quarter | ZIP size | Cases kept |
|---|---:|---:|
| 2025 Q1 | 64.3 MB | 333,222 |
| 2025 Q2 | 61.5 MB | 338,595 |
| 2025 Q3 | 73.2 MB | 412,200 |
| 2025 Q4 | 64.0 MB | 385,288 |
| **Total** | **263 MB** | **1,469,305** |

The raw files are downloaded from `fis.fda.gov`, hashed at ingestion and excluded from Git. The committed data budget
is below 2 GB.

### 2.1 Case deduplication

The quarterly files are not cumulative. A case can appear as a follow-up in a later quarter. The pipeline:

1. reads `primaryid`, `caseid`, `caseversion`, `fda_dt`, `rept_dt`, demographics and report code;
2. sorts by `caseid`, numeric `caseversion`, `fda_dt`, `primaryid`;
3. keeps the last row per `caseid`;
4. retains only DRUG, REAC, OUTC and INDI rows linked to the kept `primaryid`.

This collapses 1,617,444 quarterly DEMO rows to 1,469,305 cases. It reduces, but does not eliminate, duplicate
follow-ups or free-text product duplication.

### 2.2 Drug panel

Forty active ingredients were selected for interpretability and volume: GLP-1 receptor agonists, SGLT2 inhibitors,
anticoagulants, biologics, antidepressants, analgesics, statins and common cardiovascular therapies. Brand names are
mapped to active ingredients (`MOUNJARO`/`ZEPBOUND` → `TIRZEPATIDE`, `DUPIXENT` → `DUPILUMAB`, etc.). Common salt
suffixes are stripped. The panel is curated, not a complete FAERS dictionary.

### 2.3 Events and indications

MedDRA preferred terms are used as distributed in FAERS. A transparent keyword crosswalk groups the top events into
16 communication categories. It is **not** a MedDRA System Organ Class mapping. MedDRA is licensed and no dictionary or
SOC files are redistributed.

INDI terms are linked to DRUG rows by `primaryid` and `indi_drug_seq`. An event that matches a reported indication for
the same drug is flagged `indication_confounded`; it is not silently deleted.

## 3. Disproportionality

For each drug–event pair, the report-level 2 × 2 table is:

|  | Event | No event |
|---|---:|---:|
| Drug | a | b |
| No drug | c | d |

- `ROR = (a/c) / (b/d)`
- `PRR = [a/(a+b)] / [c/(c+d)]`
- Yates χ² with 1 df
- 95% CIs via the log transform (ROR) and delta method (PRR)
- Benjamini–Hochberg q-values across all pairs
- Haldane–Anscombe +0.5 correction for empty cells in estimates and CIs; raw counts are exported

**Statistical signal:** a ≥ 3, ROR025 > 1, PRR ≥ 2, χ² ≥ 4, q < 0.05.  
**Safety signal:** statistical signal and not indication-confounded.  
**Priority signal:** safety signal, a ≥ 20, ROR025 ≥ 3, PRR ≥ 10, q < 0.01.

## 4. Results

| Metric | Value |
|---|---:|
| Deduplicated cases | 1,469,305 |
| Serious outcome (DE/LT/HO/DS/CA/RI) | 418,587 (28.5%) |
| Death / life-threatening | 151,228 (10.3%) |
| Drug–event pairs | 170,742 |
| Statistical signals | 39,501 |
| Indication-confounded among statistical signals | 11,381 |
| Safety signals | 34,027 |
| Priority signals | 3,459 |

The most frequent priority signals are dominated by medication/product-use terms and by known drug–event
associations, for example:

| Drug | Event | a | ROR (95% CI) | PRR |
|---|---|---:|---:|---:|
| TIRZEPATIDE | Incorrect dose administered | 11,440 | 16.6 (16.2–17.0) | 13.8 |
| DUPILUMAB | Exposure via skin contact | 6,207 | 32.1 (30.5–33.7) | 30.6 |
| TIRZEPATIDE | Extra dose administered | 3,988 | 40.3 (38.3–42.4) | 37.8 |
| TOCILIZUMAB | Synovitis | 1,549 | 343.2 (313.6–375.5) | 292.5 |
| TOCILIZUMAB | Duodenal ulcer perforation | 1,327 | 432.6 (389.2–480.7) | 377.8 |

These are reporting patterns. They are not incidence rates, causal effects or validated safety alerts.

### 4.1 Temporal comparison

| Metric | Value |
|---|---:|
| 2025 H1 cases | 671,817 |
| 2025 H2 cases | 797,488 |
| Emerging pairs | 3,615 |
| New / increased in H2 | 2,905 |
| Declining pairs | 4,685 |

Emerging requires ≥ 5 reports in each half, H2 ROR025 > 1 and H2/H1 ROR ratio ≥ 1.5, excluding indication-confounded
pairs. The denominator and reporting composition changed between halves; the comparison is descriptive.

## 5. Serious-outcome NLP triage

- Unit: deduplicated case.
- Text: up to 20 coded MedDRA PT terms joined by `|`.
- Label: any serious OUTC code.
- Sample: 250,000 cases, stratified by label.
- Features: TF-IDF word 1–2 grams, min df 3, max 6,000, sublinear TF.
- Model: logistic regression, C = 0.8, liblinear.
- Primary split: 75/25 stratified.
- Temporal split: train 2025 H1, test 2025 H2.

| Metric | Random holdout | Temporal holdout |
|---|---:|---:|
| AUROC | 0.882 | 0.873 |
| AUPRC | 0.772 | 0.761 |
| Brier | 0.120 | 0.125 |
| ECE (10 bins) | 0.016 | 0.012 |
| Prevalence | 0.285 | 0.288 |

The model is calibrated on this sample, but it is not a diagnostic device. Terms such as “death”, “hospitalisation”
and “suicide” are strongly associated with the serious label by construction. The model demonstrates a triage
workflow on coded terms, not free-text narrative understanding and not a causal discovery.

## 6. Dashboard

Eight static routes:

1. Overview
2. Data & provenance
3. Signal explorer (interactive filters, CSV export, 2 × 2 detail)
4. Drug profiles (selector and signal map)
5. Event taxonomy
6. Temporal comparison
7. NLP triage
8. Methods & limits

The dashboard is a static export of deterministic pipeline artefacts. It has no server-side patient data and no
external API dependency at runtime.

## 7. Limitations

1. **No denominator.** FAERS does not contain exposed patients; no incidence or risk is estimated.
2. **Voluntary reporting.** Under-reporting, notoriety bias, media attention and litigation affect reporting.
3. **Indication confounding.** The INDI-based flag is conservative but imperfect; word-order matching can miss
   synonyms.
4. **Event competition.** Reports with many events dilute pair-specific proportions.
5. **Deduplication.** Case-version dedupe reduces but does not eliminate duplicate or inconsistent follow-ups.
6. **Panel.** Forty drugs, not the full FAERS dictionary.
7. **Taxonomy.** The 16-category crosswalk is a communication aid, not MedDRA SOC.
8. **NLP.** Coded terms, not narratives; label leakage through outcome-defining terms is disclosed.
9. **Temporal.** H1/H2 differences may reflect reporting composition, not risk.
10. **No causality.** ROR/PRR are disproportionality measures, not causal effects.

## 8. Reproducibility

```bash
uv sync --extra dev
uv run python scripts/download_faers.py --raw-dir data/raw
uv run python -m pharmacovigilance.pipeline
cd dashboard && pnpm install && pnpm build
```

Independent R cross-check:

```bash
Rscript r/cross_check.R
```

CI runs Python lint/types/tests, the R 2 × 2 check, the Next.js build/route smoke test and a Docker image smoke test.
