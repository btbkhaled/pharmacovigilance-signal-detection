# Data provenance

## Source

| Field | Value |
|---|---|
| Dataset | FDA Adverse Event Reporting System (FAERS) |
| Distribution | Quarterly ASCII data extract files |
| Landing page | <https://fis.fda.gov/extensions/FPD-QDE-FAERS/FPD-QDE-FAERS.html> |
| openFDA | <https://open.fda.gov/data/faers/> |
| Quarters | 2025 Q1, Q2, Q3, Q4 |
| Licence | U.S. public domain / CC0 |
| Tables used | DEMO, DRUG, REAC, OUTC, INDI |

The four ZIPs are approximately 263 MB compressed and several GB uncompressed. They are downloaded on demand by
`scripts/download_faers.py` and excluded from Git. SHA-256 hashes are recorded in the dashboard manifest.

## Case definition

A case is a unique `caseid` after keeping the highest `caseversion`, then the latest FDA receipt date. Drug,
reaction, outcome and indication rows are linked to the kept `primaryid`.

## Drug normalization

- `prod_ai` is preferred; `drugname` is used as a fallback.
- Text is uppercased, punctuation removed, whitespace collapsed and common salt suffixes stripped.
- Brands are mapped to active ingredients for the 40-drug panel.
- Drugs outside the panel are excluded from the pair analysis. They are not silently counted as "other".

## Event terms

- FAERS REAC `pt` strings are used as distributed.
- A case-event row is deduplicated by `primaryid` + normalized PT.
- A 16-category keyword crosswalk is applied for navigation. It is not MedDRA SOC.

## Indications

- FAERS INDI rows are linked to DRUG rows by `primaryid` + `indi_drug_seq`.
- Event and indication strings are compared with a word-order-insensitive key.
- Matches are flagged `indication_confounded`; they remain visible in the pair table and are excluded only from the
  safety/priority tiers.

## Serious outcomes

OUTC codes:

| Code | Meaning | Serious? |
|---|---|---|
| DE | Death | Yes |
| LT | Life-threatening | Yes |
| HO | Hospitalisation | Yes |
| DS | Disability | Yes |
| CA | Congenital anomaly | Yes |
| RI | Required intervention | Yes |
| OT | Other | No |

A case is serious if it has any serious outcome code. This is a report-level descriptor, not an incidence.

## Data budget

- Committed browser aggregates: < 3 MB.
- Local parquet intermediates: ~200 MB.
- Raw FAERS zips: not committed; downloaded on demand.
- The 2 GB budget script covers `data/`, `dashboard/src/data/` and `reports/`.

## MedDRA notice

MedDRA® is a registered trademark of the International Council for Harmonisation (ICH). The public FAERS files contain
MedDRA preferred terms. This project uses those PT strings as distributed and does **not** redistribute the MedDRA
dictionary, SOC hierarchy or licensed mapping files.

## Citation

FDA FAERS quarterly data are public domain. If you reuse this workflow, cite the repository and the FDA FAERS
documentation. See `CITATION.cff`.
