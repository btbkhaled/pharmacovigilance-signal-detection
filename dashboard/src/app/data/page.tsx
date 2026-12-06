"use client";

import { Database, FileCheck2, GitMerge, Layers3, ShieldCheck } from "lucide-react";

import { Callout, ChartFrame, EvidenceBadge, MethodNote, PageHeader, Section } from "@/components/ui";
import { manifest, overview } from "@/lib/data";
import { formatNumber } from "@/lib/utils";

const normalization = [
  ["MOUNJARO / ZEPBOUND", "TIRZEPATIDE"],
  ["DUPIXENT", "DUPILUMAB"],
  ["INFLECTRA / REMICADE", "INFLIXIMAB"],
  ["OZEMPIC / WEGOVY / RYBELSUS", "SEMAGLUTIDE"],
  ["ELIQUIS", "APIXABAN"],
  ["XARELTO", "RIVAROXABAN"],
  ["JARDIANCE", "EMPAGLIFLOZIN"],
  ["FARXIGA", "DAPAGLIFLOZIN"],
];

export default function DataPage() {
  const summary = overview.summary;
  const funnel = [
    { label: "Quarterly case rows", value: Number(summary.total_rows), note: "after latest-version deduplication" },
    { label: "Drug–event pairs", value: Number(summary.pairs), note: "panel drugs × coded events" },
    { label: "Statistical signals", value: Number(summary.signals), note: "ROR/PRR/χ²/q flag" },
    { label: "Priority signals", value: Number(summary.priority_signals), note: "stronger count and effect thresholds" },
  ];
  const max = Math.max(...funnel.map((item) => item.value), 1);

  return (
    <div>
      <PageHeader
        eyebrow="Data & provenance"
        title="The denominator is part of the argument."
        description="Four quarterly FAERS ASCII extracts, one row per latest case version, forty curated drugs and a transparent event taxonomy. Raw files are downloaded on demand and excluded from Git."
        badges={
          <>
            <EvidenceBadge tier="REAL" label="FAERS 2025 Q1–Q4" />
            <EvidenceBadge tier="DERIVED" label="case-level dedupe" />
            <span className="chip chip-cyan">raw excluded from repo</span>
          </>
        }
        actions={
          <div className="flex items-center gap-2 text-[10px] text-muted">
            <Database className="h-3.5 w-3.5 text-violet" /> {manifest.quarters.length} quarters · public domain
          </div>
        }
      />

      <div className="grid gap-4 xl:grid-cols-[1.05fr_0.95fr]">
        <ChartFrame
          title="From reports to signals"
          description="Each step is a documented reduction, not a black box. The funnel is not a patient cohort."
          source="Signal Desk ingestion manifest · 2025 Q1–Q4"
        >
          <div className="space-y-3">
            {funnel.map((item, index) => (
              <div key={item.label}>
                <div className="flex items-baseline justify-between gap-3">
                  <div className="flex items-center gap-2">
                    <span className="mono text-[9px] text-muted">0{index + 1}</span>
                    <span className="text-[11px] font-medium text-ink">{item.label}</span>
                  </div>
                  <span className="mono text-[11px] text-violet">{formatNumber(item.value)}</span>
                </div>
                <div className="mt-1.5 h-2 overflow-hidden rounded-full bg-line">
                  <div
                    className="h-full rounded-full"
                    style={{
                      width: `${Math.max(4, (item.value / max) * 100)}%`,
                      background: ["#5b21b6", "#7c3aed", "#e11d48", "#b45309"][index],
                    }}
                  />
                </div>
                <div className="mt-1 text-[10px] text-muted">{item.note}</div>
              </div>
            ))}
          </div>
        </ChartFrame>

        <div className="space-y-4">
          <div className="card p-4 sm:p-5">
            <div className="flex items-start justify-between gap-3">
              <div>
                <div className="eyebrow">Deduplication rule</div>
                <h2 className="display mt-1 text-[1.35rem] text-ink">One case, latest version.</h2>
              </div>
              <GitMerge className="h-4 w-4 text-violet" />
            </div>
            <ol className="mt-4 space-y-2">
              {[
                "Read primaryid, caseid, caseversion, FDA receipt date and report date.",
                "Sort by caseid, numeric caseversion, receipt date and primaryid.",
                "Keep the last row per caseid; older follow-up primary ids are dropped.",
                "Link only the drug, reaction and outcome rows attached to the kept primary id.",
              ].map((step, index) => (
                <li key={step} className="flex gap-2.5 text-[11px] leading-relaxed text-muted">
                  <span className="mono mt-0.5 grid h-4 w-4 shrink-0 place-items-center rounded-full bg-violetsoft text-[8px] text-violet">{index + 1}</span>
                  {step}
                </li>
              ))}
            </ol>
            <div className="mt-3 flex flex-wrap gap-1.5">
              <span className="chip chip-teal">{formatNumber(summary.total_cases)} cases kept</span>
              <span className="chip chip-amber">{formatNumber(summary.indication_confounded)} indication flags</span>
            </div>
          </div>

          <Callout tone="amber" title="What deduplication cannot fix">
            Public FAERS is not a clean clinical registry. Case versions are imperfect, drug names are free text, and
            reports can be stimulated by media or litigation. Deduplication reduces double counting; it does not create
            a denominator.
          </Callout>
        </div>
      </div>

      <Section title="Quarterly source manifest" description="Four ASCII extracts, downloaded from the FDA and hashed at ingestion." className="mt-8">
        <div className="card overflow-hidden">
          <div className="overflow-x-auto">
            <table className="table">
              <thead>
                <tr>
                  <th>Quarter</th>
                  <th>ZIP size</th>
                  <th>SHA-256</th>
                  <th>Source</th>
                  <th>Format</th>
                </tr>
              </thead>
              <tbody>
                {manifest.quarters.map((quarter) => (
                  <tr key={quarter.quarter}>
                    <td className="font-medium text-ink">{quarter.quarter}</td>
                    <td className="mono text-[11px]">{quarter.zip_mb ? `${quarter.zip_mb} MB` : "—"}</td>
                    <td className="mono max-w-[240px] truncate text-[10px] text-muted" title={quarter.sha256 ?? ""}>
                      {quarter.sha256 ? `${quarter.sha256.slice(0, 24)}…` : "—"}
                    </td>
                    <td className="max-w-[300px] truncate text-[10px] text-muted" title={quarter.source}>
                      {quarter.source}
                    </td>
                    <td className="text-[10px] text-muted">{quarter.format}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </Section>

      <Section title="Drug normalization" description="A brand is not an active ingredient. The panel maps common brands to a canonical ingredient.">
        <div className="grid gap-4 lg:grid-cols-[1.1fr_0.9fr]">
          <ChartFrame title="Examples" description="The full alias map is in src/pharmacovigilance/faers.py.">
            <table className="table">
              <thead>
                <tr>
                  <th>Reported brand(s)</th>
                  <th>Canonical panel drug</th>
                </tr>
              </thead>
              <tbody>
                {normalization.map(([brand, ingredient]) => (
                  <tr key={ingredient}>
                    <td className="text-[11px] text-muted">{brand}</td>
                    <td className="mono text-[11px] font-medium text-violet">{ingredient}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </ChartFrame>
          <div className="space-y-4">
            <div className="card p-4">
              <div className="flex items-center gap-2">
                <Layers3 className="h-4 w-4 text-teal" />
                <h3 className="text-sm font-semibold text-ink">Panel size</h3>
              </div>
              <p className="mt-2 text-[11px] leading-relaxed text-muted">
                Forty drugs across GLP-1 receptor agonists, SGLT2 inhibitors, anticoagulants, biologics, antidepressants,
                analgesics and common cardiovascular therapies. The panel is curated for interpretability, not
                completeness.
              </p>
            </div>
            <div className="card p-4">
              <div className="flex items-center gap-2">
                <FileCheck2 className="h-4 w-4 text-violet" />
                <h3 className="text-sm font-semibold text-ink">Event mapping</h3>
              </div>
              <p className="mt-2 text-[11px] leading-relaxed text-muted">
                MedDRA preferred terms are used as distributed in FAERS. A transparent keyword crosswalk groups terms into
                16 communication categories; it is not a MedDRA SOC hierarchy.
              </p>
            </div>
          </div>
        </div>
      </Section>

      <Section title="What is deliberately excluded" description="The exclusions are as important as the joins.">
        <div className="grid gap-3 md:grid-cols-3">
          <div className="card p-4">
            <ShieldCheck className="h-4 w-4 text-amber" />
            <h3 className="mt-2 text-sm font-semibold text-ink">No exposed-patient denominator</h3>
            <p className="mt-1 text-[11px] leading-relaxed text-muted">
              FAERS does not contain the number of patients exposed. No incidence, risk or rate is estimated.
            </p>
          </div>
          <div className="card p-4">
            <ShieldCheck className="h-4 w-4 text-amber" />
            <h3 className="mt-2 text-sm font-semibold text-ink">No narrative text</h3>
            <p className="mt-1 text-[11px] leading-relaxed text-muted">
              The public quarterly files contain coded reaction terms, not case narratives. The NLP page is explicit
              about this limit.
            </p>
          </div>
          <div className="card p-4">
            <ShieldCheck className="h-4 w-4 text-amber" />
            <h3 className="mt-2 text-sm font-semibold text-ink">No causal inference</h3>
            <p className="mt-1 text-[11px] leading-relaxed text-muted">
              ROR and PRR are disproportionality measures. They are not relative risks, odds ratios of exposure, or
              causal effects.
            </p>
          </div>
        </div>
      </Section>

      <div className="mt-6">
        <MethodNote title="Why the raw files are not committed">
          The four FAERS ASCII ZIPs are roughly 260 MB compressed and several gigabytes uncompressed. The repository
          keeps the downloader, the hashes, the compact parquet intermediates under a local-only path, and the exported
          browser aggregates. The committed data budget stays below 2 GB.
        </MethodNote>
      </div>
    </div>
  );
}
