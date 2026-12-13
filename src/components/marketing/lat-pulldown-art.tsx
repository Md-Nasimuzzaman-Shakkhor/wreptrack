/**
 * Preview of the WRepTrack exercise-illustration style (faceless steel figure, equipment in graphite,
 * target muscles in titanium). The full 72-exercise library is generated in Phase 4.
 */
export function LatPulldownArt({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 200 200" className={className} role="img" aria-label="Lat pulldown illustration">
      <defs>
        <linearGradient id="lp-body" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#5C636B" />
          <stop offset="1" stopColor="#343A40" />
        </linearGradient>
        <linearGradient id="lp-muscle" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#F4F4F4" />
          <stop offset="1" stopColor="#929BA5" />
        </linearGradient>
      </defs>
      {/* machine frame */}
      <g stroke="#343A40" strokeWidth="5" fill="none" strokeLinecap="square">
        <path d="M150 186V22H58" />
        <path d="M150 60h22v126" />
      </g>
      <rect x="156" y="120" width="22" height="50" fill="#22262A" stroke="#343A40" strokeWidth="2" />
      <g stroke="#5C636B" strokeWidth="1.5">
        <path d="M158 128h18M158 136h18M158 144h18M158 152h18M158 160h18" />
      </g>
      {/* cable + bar */}
      <path d="M100 22V46" stroke="#929BA5" strokeWidth="1.5" />
      <rect x="54" y="44" width="92" height="5" rx="1" fill="#C8CDD3" />
      {/* seat + knee pad */}
      <rect x="72" y="150" width="56" height="8" fill="#343A40" />
      <rect x="96" y="158" width="8" height="28" fill="#2A2E33" />
      <rect x="104" y="128" width="30" height="7" rx="1.5" fill="#343A40" />
      {/* figure — faceless, angular */}
      <g fill="url(#lp-body)">
        <path d="M100 63a10 11 0 1 0 0.01 0Z" />
        {/* forearms reaching to bar */}
        <path d="M62 48l6-2 10 34-7 3Z" />
        <path d="M138 48l-6-2-10 34 7 3Z" />
        {/* thighs + shins */}
        <path d="M84 138h40l4 12H82Z" />
        <path d="M118 140l9-3 6 36-8 2Z" />
        <path d="M84 140l9-3-6 37-8-1Z" />
      </g>
      {/* torso with lats highlighted (target muscles) */}
      <path d="M82 84l18-6 18 6-4 54H86Z" fill="#3D4349" />
      <path d="M82 84l10 4 4 34-10 12Z" fill="url(#lp-muscle)" />
      <path d="M118 84l-10 4-4 34 10 12Z" fill="url(#lp-muscle)" />
      {/* upper arms */}
      <path d="M71 83l11 1 0 7-14 0Z" fill="#5C636B" />
      <path d="M129 83l-11 1 0 7 14 0Z" fill="#5C636B" />
      {/* floor */}
      <path d="M16 187h168" stroke="#343A40" strokeWidth="2" />
    </svg>
  );
}
