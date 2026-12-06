export interface Kpi {
  label: string;
  value: number;
  unit: string;
  note: string;
}

export interface SignalRow {
  drug: string;
  event: string;
  category: string;
  a: number;
  drug_total: number;
  event_total: number;
  ror: number;
  ror_low: number;
  ror_high: number;
  prr: number;
  prr_low: number;
  prr_high: number;
  chi2: number;
  qvalue: number;
  priority: number;
  signal: boolean;
  safety_signal: boolean;
  priority_signal: boolean;
  indication_confounded: boolean;
}

export interface Summary {
  total_cases: number;
  total_rows: number;
  serious_cases: number;
  death_lt_cases: number;
  serious_rate: number;
  death_lt_rate: number;
  drugs: number;
  events: number;
  pairs: number;
  signals: number;
  safety_signals: number;
  priority_signals: number;
  indication_confounded: number;
  emerging: number;
  declining: number;
  new_in_h2: number;
  periods: string[];
}

export interface Overview {
  snapshot: string;
  title: string;
  headline: string;
  kpis: Kpi[];
  summary: Summary;
  top_signals: SignalRow[];
  top_categories: Array<{ category: string; events: number; cases: number; serious_cases: number; serious_rate: number }>;
  top_drugs: Array<{ drug: string; cases: number }>;
  nlp: Record<string, number | null>;
  manifest: Manifest;
}

export interface ManifestQuarter {
  quarter: string;
  zip_mb: number | null;
  sha256: string | null;
  source: string;
  format: string;
}

export interface Manifest {
  quarters: ManifestQuarter[];
  counts?: Summary;
  raw_excluded_from_git?: boolean;
}

export interface SignalsPayload {
  fields: string[];
  total_pairs: number;
  total_signals: number;
  priority_signals: number;
  rows: SignalRow[];
  drugs: string[];
  categories: string[];
}

export interface DrugProfile {
  drug: string;
  cases: number;
  serious_cases: number;
  death_lt_cases: number;
  serious_rate: number;
  death_lt_rate: number;
  median_age: number | null;
  signals: Array<{
    event: string;
    category: string;
    a: number;
    ror: number;
    ror_low: number;
    prr: number;
    qvalue: number;
    signal: boolean;
    safety_signal: boolean;
    priority_signal: boolean;
    indication_confounded: boolean;
  }>;
}

export interface EventsPayload {
  top: Array<{
    event: string;
    cases: number;
    serious_cases: number;
    serious_rate: number;
    death_lt_cases: number;
    death_lt_rate: number;
    category: string;
  }>;
  categories: Array<{ category: string; events: number; cases: number; serious_cases: number; serious_rate: number }>;
  total_events: number;
}

export type TemporalRow = Record<string, string | number | boolean | null>;

export interface TemporalPayload {
  summary: Record<string, number>;
  emerging: TemporalRow[];
  declining: TemporalRow[];
  new_in_h2: TemporalRow[];
  scatter: TemporalRow[];
}

export interface NlpMetrics {
  auroc: number;
  auprc: number;
  brier: number;
  prevalence: number;
  f1_at_0_5: number;
  sensitivity: number;
  specificity: number;
  best_threshold: number;
  f1_best: number;
  tp: number;
  tn: number;
  fp: number;
  fn: number;
  ece_10: number;
}

export interface NlpSplit {
  metrics: NlpMetrics;
  roc: Array<{ fpr: number; tpr: number }>;
  calibration: Array<{ predicted: number; observed: number; n: number }>;
  top_positive: Array<{ term: string; coefficient: number }>;
  top_negative: Array<{ term: string; coefficient: number }>;
  n_train: number;
  n_test: number;
  direction?: string;
}

export interface NlpPayload {
  sample_size: number;
  random_split: NlpSplit;
  temporal_split: NlpSplit | null;
  score_histogram: { bins: number[]; series: Array<{ label: string; counts: number[] }> };
  vectorizer: Record<string, unknown>;
  model: Record<string, unknown>;
  caveat: string;
}

export interface Methods {
  evidence_tiers: Array<{ tier: string; title: string; detail: string }>;
  assumptions: string[];
  limitations: string[];
  formulas: Array<{ label: string; expression: string; note: string }>;
  bias_notes: string[];
  meddra: string;
  reproducibility: string[];
  data_budget: string;
  software: Record<string, string | string[]>;
  snapshot: string;
  manifest?: Manifest;
}
