"use client";

import { Brain, CircleHelp, GitCompareArrows } from "lucide-react";

import { BarChart } from "@/components/charts/bar-chart";
import { LineChart } from "@/components/charts/line-chart";
import { RocChart } from "@/components/charts/roc-chart";
import { Callout, ChartFrame, EvidenceBadge, MethodNote, MetricCard, PageHeader, Section } from "@/components/ui";
import { nlp } from "@/lib/data";
import { formatNumber, formatPercent } from "@/lib/utils";

export default function NlpPage() {
  const split = nlp.random_split;
  const metrics = split.metrics;
  const calibration = split.calibration.map((point) => ({
    predicted: point.predicted,
    observed: point.observed,
    diagonal: point.predicted,
  }));
  const histogram = nlp.score_histogram.series[0]?.counts.map((count, index) => ({
    bin: nlp.score_histogram.bins[index] ?? index,
    nonserious: count,
    serious: nlp.score_histogram.series[1]?.counts[index] ?? 0,
  })) ?? [];
  const terms = [
    ...split.top_positive.slice(0, 8).map((term) => ({ term: term.term, weight: term.coefficient, direction: "serious" })),
    ...split.top_negative.slice(0, 8).map((term) => ({ term: term.term, weight: Math.abs(term.coefficient), direction: "non-serious" })),
  ];

  return (
    <div>
      <PageHeader
        eyebrow="NLP triage"
        title="Can coded event terms flag a serious report?"
        description="A TF-IDF + logistic-regression model is trained on 250,000 case samples and evaluated on a stratified holdout and a temporal holdout. The text is coded MedDRA preferred terms, not case narratives."
        badges={
          <>
            <EvidenceBadge tier="DERIVED" label="coded-term model" />
            <span className="chip chip-coral">250k sample</span>
            <span className="chip chip-violet">temporal validation</span>
            <span className="chip chip-amber">not a diagnostic device</span>
          </>
        }
        actions={
          <div className="flex items-center gap-2 text-[10px] text-muted">
            <Brain className="h-3.5 w-3.5 text-violet" /> TF-IDF + logistic regression
          </div>
        }
      />

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <MetricCard label="AUROC" value={formatNumber(metrics.auroc, 3)} note="serious vs non-serious reports" tone="violet" />
        <MetricCard label="AUPRC" value={formatNumber(metrics.auprc, 3)} note={`prevalence ${formatPercent(metrics.prevalence)}`} tone="coral" />
        <MetricCard label="Brier" value={formatNumber(metrics.brier, 3)} note="probability calibration, lower is better" tone="amber" />
        <MetricCard label="ECE (10 bins)" value={formatNumber(metrics.ece_10, 3)} note="expected calibration error" tone="teal" />
      </div>

      <div className="mt-5 grid gap-4 xl:grid-cols-[0.9fr_1.1fr]">
        <ChartFrame title="ROC curve" description="Stratified random holdout, 25% of the sampled cases." source={`AUROC ${formatNumber(metrics.auroc, 3)} · AUPRC ${formatNumber(metrics.auprc, 3)}`}>
          <RocChart data={split.roc} auc={metrics.auroc} height={290} />
        </ChartFrame>
        <ChartFrame title="Calibration" description="Predicted vs observed serious-outcome probability. The logistic model is close to the diagonal; this is not a clinical calibration claim." source={`Brier ${formatNumber(metrics.brier, 3)} · ECE ${formatNumber(metrics.ece_10, 3)}`}>
          <LineChart
            data={calibration}
            xKey="predicted"
            height={290}
            xFormatter={(value) => Number(value).toFixed(2)}
            yFormatter={(value) => Number(value).toFixed(2)}
            series={[
              { key: "diagonal", label: "perfect calibration", color: "#94a3b8", dashed: true },
              { key: "observed", label: "observed", color: "#5b21b6" },
            ]}
          />
        </ChartFrame>
      </div>

      <div className="mt-5 grid gap-4 xl:grid-cols-[1.1fr_0.9fr]">
        <ChartFrame title="Score distribution" description="Serious reports shift to higher predicted probabilities, with substantial overlap." source="Predicted probability bins · 15 bins">
          <BarChart
            data={histogram}
            xKey="bin"
            height={300}
            stacked
            xFormatter={(value) => Number(value).toFixed(2)}
            series={[
              { key: "nonserious", label: "non-serious", color: "#c4b5fd" },
              { key: "serious", label: "serious", color: "#e11d48" },
            ]}
            showLegend
          />
        </ChartFrame>
        <div className="space-y-4">
          <div className="card p-4">
            <div className="flex items-center gap-2">
              <CircleHelp className="h-4 w-4 text-amber" />
              <h3 className="text-sm font-semibold text-ink">What the model is learning</h3>
            </div>
            <p className="mt-2 text-[11px] leading-relaxed text-muted">
              Terms such as “death”, “hospitalisation” and “suicide” are strongly associated with a serious outcome by
              construction. The model is a triage demonstration on coded terms, not a novel causal predictor.
            </p>
            <div className="mt-3 grid grid-cols-2 gap-2">
              <div className="rounded-lg border border-line bg-paper/60 px-2.5 py-2">
                <div className="text-[8px] uppercase tracking-[0.12em] text-muted">Sensitivity</div>
                <div className="mono mt-1 text-sm text-coral">{formatPercent(metrics.sensitivity)}</div>
              </div>
              <div className="rounded-lg border border-line bg-paper/60 px-2.5 py-2">
                <div className="text-[8px] uppercase tracking-[0.12em] text-muted">Specificity</div>
                <div className="mono mt-1 text-sm text-teal">{formatPercent(metrics.specificity)}</div>
              </div>
            </div>
          </div>
          <div className="card p-4">
            <div className="flex items-center gap-2">
              <GitCompareArrows className="h-4 w-4 text-violet" />
              <h3 className="text-sm font-semibold text-ink">Temporal holdout</h3>
            </div>
            {nlp.temporal_split ? (
              <div className="mt-2 space-y-1.5 text-[11px] text-muted">
                <div className="flex justify-between"><span>AUROC</span><span className="mono text-ink">{formatNumber(nlp.temporal_split.metrics.auroc, 3)}</span></div>
                <div className="flex justify-between"><span>AUPRC</span><span className="mono text-ink">{formatNumber(nlp.temporal_split.metrics.auprc, 3)}</span></div>
                <div className="flex justify-between"><span>Brier</span><span className="mono text-ink">{formatNumber(nlp.temporal_split.metrics.brier, 3)}</span></div>
                <div className="flex justify-between"><span>Train → test</span><span className="mono text-ink">H1 → H2</span></div>
              </div>
            ) : (
              <p className="mt-2 text-[11px] text-muted">Not available.</p>
            )}
          </div>
        </div>
      </div>

      <Section title="Top weighted terms" description="Coefficients are on the TF-IDF scale. They are associations, not medical explanations." className="mt-8">
        <div className="grid gap-4 lg:grid-cols-2">
          <ChartFrame title="Toward serious" description="Positive coefficients in the logistic model.">
            <div className="space-y-1.5">
              {terms.filter((term) => term.direction === "serious").map((term) => (
                <div key={term.term} className="flex items-center gap-2">
                  <span className="w-32 truncate text-[10px] text-ink">{term.term}</span>
                  <div className="h-2 flex-1 overflow-hidden rounded-full bg-line">
                    <div className="h-full rounded-full bg-coral" style={{ width: `${Math.min(100, (term.weight / 7) * 100)}%` }} />
                  </div>
                  <span className="mono w-10 text-right text-[9px] text-muted">{term.weight.toFixed(1)}</span>
                </div>
              ))}
            </div>
          </ChartFrame>
          <ChartFrame title="Toward non-serious" description="Negative coefficients, shown as absolute magnitude.">
            <div className="space-y-1.5">
              {terms.filter((term) => term.direction === "non-serious").map((term) => (
                <div key={term.term} className="flex items-center gap-2">
                  <span className="w-32 truncate text-[10px] text-ink">{term.term}</span>
                  <div className="h-2 flex-1 overflow-hidden rounded-full bg-line">
                    <div className="h-full rounded-full bg-violet" style={{ width: `${Math.min(100, (term.weight / 4.5) * 100)}%` }} />
                  </div>
                  <span className="mono w-10 text-right text-[9px] text-muted">{term.weight.toFixed(1)}</span>
                </div>
              ))}
            </div>
          </ChartFrame>
        </div>
      </Section>

      <Section title="Confusion matrix at 0.5" description="A threshold is a decision rule, not a property of the model.">
        <div className="grid gap-4 lg:grid-cols-[0.6fr_1fr]">
          <div className="card p-4">
            <div className="grid grid-cols-2 gap-2">
              <div className="rounded-lg border border-line bg-tealsoft/60 p-3">
                <div className="text-[9px] uppercase tracking-[0.12em] text-muted">True negative</div>
                <div className="mono mt-1 text-xl text-teal">{formatNumber(metrics.tn, 0)}</div>
              </div>
              <div className="rounded-lg border border-line bg-coralsoft/60 p-3">
                <div className="text-[9px] uppercase tracking-[0.12em] text-muted">False positive</div>
                <div className="mono mt-1 text-xl text-coral">{formatNumber(metrics.fp, 0)}</div>
              </div>
              <div className="rounded-lg border border-line bg-ambersoft/60 p-3">
                <div className="text-[9px] uppercase tracking-[0.12em] text-muted">False negative</div>
                <div className="mono mt-1 text-xl text-amber">{formatNumber(metrics.fn, 0)}</div>
              </div>
              <div className="rounded-lg border border-line bg-violetsoft/60 p-3">
                <div className="text-[9px] uppercase tracking-[0.12em] text-muted">True positive</div>
                <div className="mono mt-1 text-xl text-violet">{formatNumber(metrics.tp, 0)}</div>
              </div>
            </div>
            <div className="mt-3 flex flex-wrap gap-1">
              <span className="chip">F1 {formatNumber(metrics.f1_at_0_5, 3)}</span>
              <span className="chip">best threshold {formatNumber(metrics.best_threshold, 3)}</span>
              <span className="chip">F1 best {formatNumber(metrics.f1_best, 3)}</span>
            </div>
          </div>
          <Callout tone="amber" title="The circularity is disclosed">
            A coded term such as “death” is both a feature and part of the serious-outcome label. The model is useful as a
            triage illustration, not as an independent discovery that death is serious. The temporal holdout is the more
            honest generalisation check.
          </Callout>
        </div>
      </Section>

      <div className="mt-6">
        <MethodNote title="Model card">
          {String(nlp.caveat)} Features: TF-IDF word 1–2 grams, max 6,000, min document frequency 3. Model: logistic
          regression, C = 0.8, liblinear. Sample: 250,000 cases stratified from 1.47 million. Primary split: 75/25
          stratified. Temporal split: train 2025 H1, test 2025 H2. No patient identifiers are used.
        </MethodNote>
      </div>
    </div>
  );
}
