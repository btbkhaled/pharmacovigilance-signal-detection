import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function formatNumber(value: number | null | undefined, digits = 0): string {
  if (value === null || value === undefined || Number.isNaN(value)) return "—";
  const rounded = Number(value).toFixed(digits);
  const negative = rounded.startsWith("-");
  const [integerPart, fractionPart] = (negative ? rounded.slice(1) : rounded).split(".");
  const grouped = (integerPart ?? "0").replace(/\B(?=(\d{3})+(?!\d))/g, ",");
  return `${negative ? "-" : ""}${grouped}${fractionPart ? `.${fractionPart}` : ""}`;
}

export function formatCompact(value: number | null | undefined): string {
  if (value === null || value === undefined || Number.isNaN(value)) return "—";
  if (Math.abs(value) >= 1_000_000) return `${(value / 1_000_000).toFixed(1)}M`;
  if (Math.abs(value) >= 1_000) return `${(value / 1_000).toFixed(1)}k`;
  return formatNumber(value);
}

export function formatPercent(value: number | null | undefined, digits = 1): string {
  if (value === null || value === undefined || Number.isNaN(value)) return "—";
  return `${(value * 100).toFixed(digits)}%`;
}

export function formatRor(value: number | null | undefined): string {
  if (value === null || value === undefined || Number.isNaN(value)) return "—";
  if (value >= 9999) return ">9999";
  if (value >= 999) return ">999";
  if (value >= 100) return formatNumber(value, 0);
  return formatNumber(value, 1);
}

export function formatRorCi(low: number | null | undefined, high: number | null | undefined): string {
  if (low === null || low === undefined || high === null || high === undefined) return "—";
  if (high >= 9999) return ">9999";
  if (high >= 999) return ">999";
  return `${formatRor(low)}–${formatRor(high)}`;
}

export function formatSigned(value: number, digits = 2): string {
  if (Number.isNaN(value)) return "—";
  return `${value > 0 ? "+" : ""}${value.toFixed(digits)}`;
}

export const TIER_STYLES: Record<string, string> = {
  REAL: "chip chip-teal",
  DERIVED: "chip chip-violet",
  ILLUSTRATIVE: "chip chip-amber",
  real: "chip chip-teal",
  derived: "chip chip-violet",
  illustrative: "chip chip-amber",
};

export const SIGNAL_COLORS = {
  priority: "#e11d48",
  safety: "#5b21b6",
  statistical: "#b45309",
  indication: "#94a3b8",
};

export const CATEGORY_COLORS: Record<string, string> = {
  "Medication & product use": "#b45309",
  Cardiac: "#e11d48",
  Vascular: "#be123c",
  Gastrointestinal: "#d97706",
  Infections: "#0e7490",
  Respiratory: "#0891b2",
  Neurological: "#5b21b6",
  Psychiatric: "#7c3aed",
  Musculoskeletal: "#0f766e",
  "Renal & urinary": "#2563eb",
  "Metabolic & endocrine": "#65a30d",
  Haematological: "#9333ea",
  "Skin & hypersensitivity": "#db2777",
  "Eye & ear": "#4f46e5",
  Neoplasm: "#b91c1c",
  "Injury & procedural": "#78716c",
  Other: "#64748b",
};

export const PALETTE = ["#5b21b6", "#e11d48", "#b45309", "#0e7490", "#0f766e", "#7c3aed", "#be123c", "#64748b"];
