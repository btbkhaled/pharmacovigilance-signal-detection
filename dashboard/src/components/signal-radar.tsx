export function SignalRadar({ compact = false }: { compact?: boolean }) {
  return (
    <div className={compact ? "relative h-[230px] w-full" : "relative h-[300px] w-full"}>
      <svg viewBox="0 0 420 320" className="h-full w-full" role="img" aria-label="Signal radar with case reports, drugs and adverse events">
        <defs>
          <radialGradient id="radar-glow" cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="#e11d48" stopOpacity="0.22" />
            <stop offset="55%" stopColor="#5b21b6" stopOpacity="0.08" />
            <stop offset="100%" stopColor="#1b1330" stopOpacity="0" />
          </radialGradient>
          <linearGradient id="sweep" x1="0" y1="0" x2="1" y2="0">
            <stop offset="0%" stopColor="#e11d48" stopOpacity="0.4" />
            <stop offset="100%" stopColor="#e11d48" stopOpacity="0" />
          </linearGradient>
        </defs>
        <rect width="420" height="320" fill="url(#radar-glow)" />
        <g transform="translate(210 160)">
          {[118, 88, 58, 28].map((radius) => (
            <circle key={radius} r={radius} fill="none" stroke="#ffffff" strokeOpacity={0.09} strokeWidth="1" />
          ))}
          <line x1="-128" y1="0" x2="128" y2="0" stroke="#ffffff" strokeOpacity={0.06} />
          <line x1="0" y1="-128" x2="0" y2="128" stroke="#ffffff" strokeOpacity={0.06} />
          <path d="M0 0 L-108 58 L0 0 L-108 -58 Z" fill="url(#sweep)" opacity="0.24" />
          <circle r="3.5" fill="#fda4af" />
          <circle r="7" fill="none" stroke="#fda4af" strokeOpacity="0.3" />

          {[
            { x: 56, y: -48, r: 5, color: "#fda4af", label: "serious" },
            { x: 82, y: 22, r: 4, color: "#c4b5fd", label: "priority" },
            { x: -38, y: -78, r: 3, color: "#fcd34d", label: "temporal" },
            { x: -92, y: 38, r: 3, color: "#67e8f9", label: "event" },
            { x: 18, y: 96, r: 3.2, color: "#c4b5fd", label: "drug" },
            { x: -56, y: -18, r: 2.6, color: "#fda4af", label: "case" },
            { x: 34, y: 52, r: 2.4, color: "#fcd34d", label: "case" },
          ].map((dot, index) => (
            <g key={index}>
              <circle cx={dot.x} cy={dot.y} r={dot.r + 5} fill={dot.color} opacity="0.12" />
              <circle cx={dot.x} cy={dot.y} r={dot.r} fill={dot.color} />
            </g>
          ))}
        </g>
        <g fontSize="9" fill="#ffffff" fillOpacity="0.42" fontWeight="600">
          <text x="22" y="28">FAERS</text>
          <text x="330" y="28">2025</text>
          <text x="22" y="300">REPORTS</text>
          <text x="320" y="300">SIGNALS</text>
        </g>
        <g fontSize="8" fill="#ffffff" fillOpacity="0.55">
          <text x="280" y="130">serious</text>
          <text x="286" y="144">priority</text>
          <text x="66" y="84">temporal</text>
          <text x="58" y="206">events</text>
        </g>
      </svg>
    </div>
  );
}
