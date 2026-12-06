"use client";

import Link from "next/link";
import { BookOpen, ExternalLink, ShieldAlert, Sigma } from "lucide-react";

import { Callout, ChartFrame, EvidenceBadge, MethodNote, PageHeader, Section } from "@/components/ui";
import { manifest, methods, overview } from "@/lib/data";
import { formatNumber } from "@/lib/utils";

export default function MethodsPage() {
  return (
    <div>
      <PageHeader
        eyebrow="Methods & limits"
        title="A signal is a question, not an answer."
        description="The statistical machinery, the deduplication rule, the indication flag, the spontaneous-reporting biases and the exact boundary of what this project does not claim."
        badges={
          <>
            <span className="chip chip-teal">REAL FAERS</span>
            <span className="chip chip-violet">DERIVED statistics</span>
            <span className="chip chip-amber">ILLUSTRATIVE NLP</span>
            <span className="chip chip-coral">NO CAUSALITY</span>
          </>
        }
        actions={
          <Link href="https://github.com/btbkhaled/pharmacovigilance-signal-detection" className="btn h-9 text-xs" target="_blank" rel="noreferrer">
            Repository <ExternalLink className="h-3.5 w-3.5" />
          </Link>
        }
      />

      <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-4">
        {methods.evidence_tiers.map((tier) => (
          <div key={tier.title} className="card p-4">
            <EvidenceBadge tier={tier.tier} />
            <h2 className="mt-3 text-sm font-semibold text-ink">{tier.title}</h2>
            <p className="mt-1 text-[11px] leading-relaxed text-muted">{tier.detail}</p>
          </div>
        ))}
      </div>

      <div className="mt-5 grid gap-4 xl:grid-cols-[1.05fr_0.95fr]">
        <ChartFrame title="Disproportionality formulas" description="Every dashboard metric is computed from the report-level 2 × 2 table." source="ROR, PRR, Yates χ², BH q-values">
          <div className="space-y-2">
            {methods.formulas.map((formula) => (
              <div key={formula.label} className="rounded-lg border border-line bg-paper/50 px-3 py-2.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-[0.12em] text-muted">
                    <Sigma className="h-3 w-3 text-violet" /> {formula.label}
                  </span>
                  <span className="text-[9px] text-muted">{formula.note}</span>
                </div>
                <div className="mono mt-1 text-[11px] leading-relaxed text-ink">{formula.expression}</div>
              </div>
            ))}
          </div>
        </ChartFrame>

        <div className="space-y-4">
          <div className="card p-4">
            <div className="flex items-center gap-2">
              <ShieldAlert className="h-4 w-4 text-coral" />
              <h2 className="text-sm font-semibold text-ink">Assumptions</h2>
            </div>
            <ul className="mt-3 space-y-2">
              {methods.assumptions.map((item) => (
                <li key={item} className="flex gap-2 text-[11px] leading-relaxed text-muted">
                  <span className="mt-1.5 h-1 w-1 shrink-0 rounded-full bg-violet" />
                  {item}
                </li>
              ))}
            </ul>
          </div>
          <div className="card p-4">
            <div className="flex items-center gap-2">
              <ShieldAlert className="h-4 w-4 text-amber" />
              <h2 className="text-sm font-semibold text-ink">Limitations</h2>
            </div>
            <ul className="mt-3 space-y-2">
              {methods.limitations.map((item) => (
                <li key={item} className="flex gap-2 text-[11px] leading-relaxed text-muted">
                  <span className="mt-1.5 h-1 w-1 shrink-0 rounded-full bg-amber" />
                  {item}
                </li>
              ))}
            </ul>
          </div>
        </div>
      </div>

      <Section title="Reporting biases" description="The dashboard surfaces these; it cannot remove them." className="mt-8">
        <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
          {methods.bias_notes.map((note, index) => (
            <div key={note} className="card p-4">
              <div className="mono text-[10px] text-coral">{String(index + 1).padStart(2, "0")}</div>
              <p className="mt-2 text-[11px] leading-relaxed text-muted">{note}</p>
            </div>
          ))}
        </div>
      </Section>

      <Section title="MedDRA and event categories" description="The terminology is licensed; the crosswalk is local and transparent.">
        <div className="grid gap-4 lg:grid-cols-[1fr_1fr]">
          <Callout tone="coral" title="MedDRA notice">
            {methods.meddra}
          </Callout>
          <div className="card p-4">
            <div className="flex items-center gap-2">
              <BookOpen className="h-4 w-4 text-violet" />
              <h3 className="text-sm font-semibold text-ink">What the taxonomy is</h3>
            </div>
            <p className="mt-2 text-[11px] leading-relaxed text-muted">
              A keyword crosswalk over the 300 most reported PTs. It groups terms for navigation (cardiac, infections,
              medication use, etc.) and is not a validated MedDRA SOC mapping. “Other” remains large by design.
            </p>
            <div className="mt-2 flex flex-wrap gap-1">
              <span className="chip">not MedDRA SOC</span>
              <span className="chip">communication aid</span>
              <span className="chip">fully visible</span>
            </div>
          </div>
        </div>
      </Section>

      <Section title="Source manifest" description="Four public quarterly extracts, hashed at ingestion.">
        <div className="card overflow-hidden">
          <div className="overflow-x-auto">
            <table className="table">
              <thead>
                <tr>
                  <th>Quarter</th>
                  <th>ZIP</th>
                  <th>SHA-256</th>
                  <th>Format</th>
                </tr>
              </thead>
              <tbody>
                {manifest.quarters.map((quarter) => (
                  <tr key={quarter.quarter}>
                    <td className="font-medium text-ink">{quarter.quarter}</td>
                    <td className="mono text-[10px]">{quarter.zip_mb ? `${quarter.zip_mb} MB` : "—"}</td>
                    <td className="mono max-w-[320px] truncate text-[9px] text-muted" title={quarter.sha256 ?? ""}>
                      {quarter.sha256 ?? "—"}
                    </td>
                    <td className="text-[10px] text-muted">{quarter.format}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </Section>

      <div className="mt-6 grid gap-4 lg:grid-cols-[1.1fr_0.9fr]">
        <div className="card p-4">
          <h3 className="text-sm font-semibold text-ink">Reproduce</h3>
          <div className="mt-3 space-y-2">
            {methods.reproducibility.map((command, index) => (
              <div key={command} className="flex items-start gap-3 rounded-lg border border-line bg-paper/50 px-3 py-2.5">
                <span className="mono text-[10px] text-violet">0{index + 1}</span>
                <code className="mono break-all text-[11px] text-ink">{command}</code>
              </div>
            ))}
          </div>
          <p className="mt-3 text-[10px] text-muted">{methods.data_budget}</p>
        </div>
        <div className="card p-4">
          <h3 className="text-sm font-semibold text-ink">Snapshot</h3>
          <div className="mt-3 space-y-1.5 text-[11px] text-muted">
            <div className="flex justify-between"><span>Cases</span><span className="mono text-ink">{formatNumber(overview.summary.total_cases)}</span></div>
            <div className="flex justify-between"><span>Drug–event pairs</span><span className="mono text-ink">{formatNumber(overview.summary.pairs)}</span></div>
            <div className="flex justify-between"><span>Priority signals</span><span className="mono text-ink">{formatNumber(overview.summary.priority_signals)}</span></div>
            <div className="flex justify-between"><span>Snapshot date</span><span className="mono text-ink">{methods.snapshot}</span></div>
          </div>
          <div className="mt-3 flex flex-wrap gap-1">
            {Object.entries(methods.software).map(([key, value]) => (
              <span key={key} className="chip mono text-[9px]">{key}</span>
            ))}
          </div>
        </div>
      </div>

      <div className="mt-6">
        <MethodNote title="The shortest possible summary">
          FAERS gives us reports, not exposure. ROR and PRR give us disproportionality, not causality. Indication flags,
          event competition, notoriety and reporting culture remain. The dashboard is useful precisely because it says
          this out loud.
        </MethodNote>
      </div>
    </div>
  );
}
