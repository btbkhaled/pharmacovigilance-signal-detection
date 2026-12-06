import Link from "next/link";

export function Footer() {
  return (
    <footer className="border-t border-line bg-white/45">
      <div className="flex flex-col gap-3 px-4 py-6 text-[11px] text-muted sm:px-6 lg:flex-row lg:items-center lg:justify-between lg:px-10">
        <div>
          <span className="font-medium text-ink">Signal Desk · Pharmacovigilance & Drug Safety</span> · Signature Project 07
        </div>
        <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
          <Link href="/methods" className="link">
            Methods & limits
          </Link>
          <a href="https://open.fda.gov/data/faers/" className="link" target="_blank" rel="noreferrer">
            openFDA / FAERS
          </a>
          <a href="https://www.meddra.org/" className="link" target="_blank" rel="noreferrer">
            MedDRA
          </a>
          <span className="mono text-[10px]">FAERS public domain · code MIT</span>
        </div>
      </div>
    </footer>
  );
}
