"use client";

import { Pill } from "lucide-react";

import { DrugProfiles } from "@/components/drug-profiles";
import { Callout, EvidenceBadge, MethodNote, PageHeader } from "@/components/ui";
import { drugs } from "@/lib/data";
import { formatNumber } from "@/lib/utils";

export default function DrugsPage() {
  return (
    <div>
      <PageHeader
        eyebrow="Drug profiles"
        title="A safety profile is a context, not a score."
        description="Select one of the forty panel drugs to see its report volume, serious-outcome proportion, age context and top disproportionality signals. Indication-confounded and medication/product-use terms are labelled."
        badges={
          <>
            <EvidenceBadge tier="DERIVED" label="panel profiles" />
            <span className="chip chip-violet">{drugs.length} drugs</span>
            <span className="chip chip-amber">descriptive only</span>
          </>
        }
        actions={
          <div className="flex items-center gap-2 text-[10px] text-muted">
            <Pill className="h-3.5 w-3.5 text-coral" /> top 12 signals per drug
          </div>
        }
      />

      <DrugProfiles />

      <div className="mt-6 grid gap-4 lg:grid-cols-2">
        <Callout tone="violet" title="What a profile can support">
          Forming hypotheses, prioritising a review, checking whether a known adverse event is reported
          disproportionately, and comparing the same drug across periods.
        </Callout>
        <Callout tone="amber" title="What a profile cannot support">
          Comparing drugs head-to-head as if they had the same indication and reporting context; estimating incidence;
          concluding that one drug is safer than another; or making a clinical decision.
        </Callout>
      </div>

      <div className="mt-6">
        <MethodNote title="Why the serious proportion is not a risk">
          The denominator is reports that mention the drug, not patients exposed to the drug. A drug used in a severe
          disease will look worse than a drug used in a mild one even if both have identical causal safety profiles.
          The profile is a report-level description, not a comparative safety estimate.
        </MethodNote>
      </div>
    </div>
  );
}
