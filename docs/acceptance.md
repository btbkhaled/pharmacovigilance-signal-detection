# Acceptance checklist

Status: **20 / 20 evidenced.** Lighthouse on the live overview: accessibility 100, best practices 100, SEO 100.

| # | Criterion | Status | Evidence |
|---:|---|---|---|
| 1 | Clear objective and scope | ✅ PASS | README, technical report |
| 2 | Real data anchored and licensed | ✅ PASS | FDA FAERS 2025 Q1–Q4, public domain |
| 3 | Deduplication documented | ✅ PASS | Latest case version; manifest and counts |
| 4 | Drug normalization documented | ✅ PASS | 40-drug panel, brand/salt mapping |
| 5 | MedDRA handling documented | ✅ PASS | PT strings used as distributed; no dictionary redistribution |
| 6 | Reporting statistics | ✅ PASS | ROR, PRR, Yates χ², 95% CIs, BH q-values |
| 7 | Indication confounding | ✅ PASS | INDI-based flag, excluded from safety tier |
| 8 | Temporal comparison | ✅ PASS | H1/H2, both-period support, emerging/declining/new |
| 9 | Signal visualization | ✅ PASS | Explorer, volcano, drug profiles, event taxonomy |
| 10 | NLP classification | ✅ PASS | TF-IDF + logistic regression, stratified and temporal holdouts |
| 11 | Dashboard | ✅ PASS | Eight static routes |
| 12 | Reproducibility | ✅ PASS | Downloader, uv, pnpm, R cross-check |
| 13 | Tests and type checks | ✅ PASS | pytest, ruff, mypy, Next.js typecheck |
| 14 | CI | ✅ PASS | Python, R, Next.js and Docker jobs |
| 15 | Data budget | ✅ PASS | Raw excluded; `scripts/check_data_budget.py` |
| 16 | Bias and causality boundaries | ✅ PASS | Bias ledger, `/methods`, repeated warnings |
| 17 | No incidence/causality overclaim | ✅ PASS | Report-level language throughout |
| 18 | Public deployment | ✅ PASS | Vercel live URL |
| 19 | Public repository and tag | ✅ PASS | GitHub repo, `v1.0.0` |
| 20 | Automated accessibility audit | ✅ PASS | Lighthouse live: accessibility 100, best practices 100, SEO 100 |

## Verification commands

```bash
uv run pytest
uv run ruff check .
uv run mypy src
Rscript r/cross_check.R
cd dashboard && pnpm typecheck && pnpm build
uv run python scripts/check_data_budget.py
```
