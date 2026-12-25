// Overhead view of a printed scorecard, drawn with design tokens only.
const rows = [
  ['Ties each experiment to a number', 3],
  ['Names the trade-off accepted', 2],
  ['Rejected an AI suggestion', 3],
  ['Can defend the choice', 2],
]

export default function HeroVisual() {
  return (
    <svg className="hero-visual" viewBox="0 0 480 500" role="img"
      aria-label="A printed candidate scorecard with blue checkmarks beside the rubric rows and a pen resting across the page">
      <defs>
        <linearGradient id="daylight" x1="0" y1="0" x2="1" y2="0.4">
          <stop offset="0" stopColor="var(--ink)" stopOpacity="0" />
          <stop offset="1" stopColor="var(--ink)" stopOpacity="0.07" />
        </linearGradient>
      </defs>
      <g transform="rotate(-3 240 250)">
        <path d="M66 38H428V482H66Z" fill="var(--ink)" opacity="0.08" />
        <path d="M56 28H418V472H56Z" fill="var(--paper)" stroke="var(--ink)" strokeOpacity="0.28" />
        <path d="M56 28H418V472H56Z" fill="url(#daylight)" />
        <g fill="var(--ink)">
          <text x="84" y="74" className="v-title">Candidate scorecard</text>
          <text x="84" y="98" className="v-small" opacity="0.7">Growth Marketing Manager · Walkthrough, 15 min</text>
          <path d="M84 116H390" stroke="var(--ink)" strokeWidth="1.500" />
        </g>
        {rows.map(([label, score], i) => (
          <g key={label} transform={`translate(84 ${134 + i * 58})`}>
            <rect x="0.500" y="4.500" width="20" height="20" rx="2" fill="none" stroke="var(--ink)" strokeOpacity="0.6" />
            <path d="M3 14c3 2 5 5 6 8C13 12 19 4 28 -2" fill="none" stroke="var(--accent)" strokeWidth="3.500" strokeLinecap="round" strokeLinejoin="round" />
            <text x="40" y="20" className="v-row" fill="var(--ink)">{label}</text>
            {[0, 1, 2].map((n) => (
              <circle key={n} cx={270 + n * 16} cy="15" r="5" stroke="var(--accent)" strokeWidth="1.500" fill={n < score ? 'var(--accent)' : 'none'} />
            ))}
            <path d="M0 42H306" stroke="var(--ink)" strokeOpacity="0.16" />
          </g>
        ))}
        <text x="84" y="392" className="v-small" fill="var(--ink)" opacity="0.7">Notes</text>
        <path d="M84 418H390M84 444H390" stroke="var(--ink)" strokeOpacity="0.16" />
        <path d="M86 414c6-10 9-9 9-2s6 3 9-3 7-4 7 1 7 3 10-3 8-2 8 2 9 1 14-3M156 412c5-9 9-7 8-1s7 3 11-4 6 0 8 3 9 0 14-4" fill="none" stroke="var(--accent)" strokeWidth="2" strokeLinecap="round" />
      </g>
      <g transform="translate(236 452) rotate(-32)">
        <path d="M14 8H226V20H14Z" fill="var(--ink)" opacity="0.1" />
        <path d="M0 6 24 0V12Z" fill="var(--ink)" />
        <rect x="24" width="118" height="12" fill="var(--accent)" />
        <rect x="142" width="6" height="12" fill="var(--paper)" stroke="var(--ink)" strokeOpacity="0.4" />
        <rect x="148" width="76" height="12" rx="3" fill="var(--ink)" />
        <rect x="160" y="-4" width="56" height="4" rx="2" fill="var(--ink)" />
      </g>
    </svg>
  )
}
