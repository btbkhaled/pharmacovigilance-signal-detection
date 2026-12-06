# Signal Desk — Pharmacovigilance & Drug Safety AI

**Signature Project 07.** A reproducible FAERS signal-detection workspace: deduplicated case reports, ROR/PRR
disproportionality, indication-confounding flags, temporal comparison and serious-outcome NLP triage.

> **Live dashboard:** <https://pharmacovigilance-signal-detection.vercel.app>  
> **Repository:** <https://github.com/btbkhaled/pharmacovigilance-signal-detection>

[![Next.js](https://img.shields.io/badge/Next.js-16-000000?logo=nextdotjs)](https://nextjs.org)
[![Vercel](https://img.shields.io/badge/Vercel-deployed-000000?logo=vercel)](https://vercel.com)
[![Python](https://img.shields.io/badge/Python-3.12-3776AB?logo=python&logoColor=white)](https://www.python.org)
[![CI](https://github.com/btbkhaled/pharmacovigilance-signal-detection/actions/workflows/ci.yml/badge.svg)](https://github.com/btbkhaled/pharmacovigilance-signal-detection/actions/workflows/ci.yml)

![Signal Desk overview](marketing/dashboard/overview.png)

> **Research and teaching use only.** Spontaneous reporting data cannot establish causality, incidence or comparative
> risk. No regulatory or clinical claim is made. Lighthouse on the live overview: accessibility 100, best practices 100,
> SEO 100.

## Headline results

| Metric | Value |
|---|---|
| FAERS quarters | 2025 Q1–Q4 |
| Deduplicated cases | **1,469,305** |
| Drug–event pairs | **170,742** |
| Statistical signals | **39,501** |
| Safety signals (not indication-confounded) | **34,027** |
| Priority signals | **3,459** |
| Serious-outcome prevalence | **28.5%** |
| NLP serious-outcome AUROC | **0.882** (250k sample) |
| Temporal holdout AUROC | **0.873** |

## What is inside

- **Real FAERS ingestion** — four quarterly ASCII extracts, case-version deduplication, OUTC serious flags, INDI
  indication mapping and a 40-drug curated panel.
- **Disproportionality engine** — report-level ROR, PRR, Yates χ², 95% confidence intervals and Benjamini–Hochberg
  q-values, with Haldane–Anscombe correction for empty cells.
- **Indication confounding** — events that are also reported indications for the same drug are flagged and separated
  from safety signals.
- **Temporal comparison** — 2025 H1 vs H2 ROR, emerging/declining/new flags with both-period support.
- **Event taxonomy** — 16-category keyword crosswalk over MedDRA PT strings, explicitly *not* MedDRA SOC.
- **Serious-outcome NLP** — TF-IDF + logistic regression on 250k case samples, stratified and temporal holdouts,
  calibration and top coefficients.
- **Next.js dashboard** — eight static routes, interactive signal explorer, drug profiles and CSV export.

## Stack note

The portfolio standard is a static **Next.js** dashboard rather than Streamlit; Recharts replaces Plotly. FAERS intermediates are parquet and the deployed dashboard consumes precomputed JSON, so PostgreSQL is not required for the public build.

## Dashboard routes

| Route | What it answers |
|---|---|
| `/` | What is the overall safety-reporting picture? |
| `/data` | How were cases deduplicated and normalized? |
| `/signals` | Which drug–event pairs are disproportionate? |
| `/drugs` | What does one drug’s reporting profile look like? |
| `/events` | Which event terms and categories dominate? |
| `/temporal` | What changed between 2025 H1 and H2? |
| `/nlp` | Can coded terms triage serious reports? |
| `/methods` | What are the formulas, biases and limits? |

## Quick start

The raw FAERS files are **not committed** (about 260 MB compressed, several GB uncompressed). Download them first:

```bash
uv sync --extra dev
uv run python scripts/download_faers.py --raw-dir data/raw
uv run python -m pharmacovigilance.pipeline
cd dashboard && pnpm install && pnpm build
```

The pipeline writes browser-ready JSON to `dashboard/src/data/`, a summary to `reports/pipeline_summary.json`, and
priority signals to `reports/priority_signals.csv`.

## Evidence tiers

| Tier | Meaning |
|---|---|
| **REAL** | FDA FAERS public quarterly extracts, 2025 Q1–Q4. |
| **DERIVED** | Deduplication, ROR/PRR/χ²/q-values, indication flags, temporal comparison. |
| **DERIVED** | TF-IDF + logistic regression on coded MedDRA PT strings. |
| **ILLUSTRATIVE** | The 16-category communication crosswalk and the dashboard’s tier labels. |

## Why this project exists

Pharmacovigilance dashboards often stop at a ranked list of disproportionality ratios. That list is easy to
misread. This project makes the three hard parts visible:

1. **The denominator** — FAERS has reports, not exposed patients.
2. **The indication** — the “adverse event” may be the disease the drug treats.
3. **The report** — voluntary, stimulated, duplicated and incomplete.

The result is not a safer-drug ranking. It is an auditable workflow for forming better safety questions.

## Repository map

```text
src/pharmacovigilance/
  faers.py              ingestion, dedupe, normalization, panel
  signals.py            ROR/PRR, q-values, temporal comparison, taxonomy
  nlp.py                TF-IDF + logistic regression triage
  export_dashboard.py   compact JSON payloads
  pipeline.py           end-to-end build
tests/                  unit tests for normalization, formulas and NLP
r/cross_check.R         independent 2 × 2 calculation
dashboard/              Next.js 16 static dashboard
docs/                   technical report, provenance, acceptance
marketing/              screenshots, demo script, social card
```

## Key limitations

- FAERS is voluntary and under-reported; notoriety and stimulated reporting can create signals.
- No exposed-patient denominator; no incidence, relative risk or causal effect is estimated.
- The 40-drug panel is curated, not a complete dictionary.
- MedDRA PT strings are used as distributed; no MedDRA dictionary or SOC files are redistributed.
- The event-category crosswalk is a communication aid, not a validated MedDRA SOC mapping.
- The NLP model uses coded terms, not narratives; death/hospitalisation terms are strong by construction.
- Deduplication reduces, but does not eliminate, duplicate follow-up reports.

## Citation and licence

Code: MIT. FAERS data: U.S. public domain. MedDRA® is a registered trademark of ICH; this project does not redistribute
the MedDRA dictionary. See `docs/data_provenance.md` and `CITATION.cff`.
