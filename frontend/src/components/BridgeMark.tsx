interface BridgeMarkProps {
  compact?: boolean;
}

export function BridgeMark({ compact = false }: BridgeMarkProps) {
  return (
    <span className={`brand-lockup${compact ? ' brand-lockup-compact' : ''}`}>
      <span className="brand-mark" aria-hidden="true">
        <svg viewBox="0 0 40 40" fill="none">
          <rect x="1" y="1" width="38" height="38" rx="13" fill="url(#bridge-gradient)" />
          <path
            d="M8 25.5h4.5c1.1-5.5 3.7-8.3 7.5-8.3s6.4 2.8 7.5 8.3H32M10 29h20M15 27v2m10-2v2"
            stroke="#09211E"
            strokeWidth="2.2"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <circle cx="20" cy="11.5" r="2" fill="#09211E" />
          <defs>
            <linearGradient id="bridge-gradient" x1="6" y1="5" x2="35" y2="37" gradientUnits="userSpaceOnUse">
              <stop stopColor="#A5F3D9" />
              <stop offset="1" stopColor="#55D5BD" />
            </linearGradient>
          </defs>
        </svg>
      </span>
      <span className="brand-name">Bridge</span>
    </span>
  );
}
