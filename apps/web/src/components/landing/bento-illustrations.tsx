import React from 'react';

export function FirewallWireframeSvg(): React.ReactElement {
  return (
    <svg viewBox="0 0 280 140" className="h-32 w-full" fill="none" aria-hidden="true">
      <defs>
        <linearGradient id="fw-grad" x1="0" y1="0" x2="280" y2="140" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#49D8FF" stopOpacity="0.9" />
          <stop offset="50%" stopColor="#818CF8" stopOpacity="0.9" />
          <stop offset="100%" stopColor="#C084FC" stopOpacity="0.9" />
        </linearGradient>
      </defs>
      <path d="M140 16L192 40V80C192 108 168 124 140 132C112 124 88 108 88 80V40L140 16Z" stroke="url(#fw-grad)" strokeWidth="1.5" fill="url(#fw-grad)" fillOpacity="0.06" />
      <path d="M124 72L135 83L158 58" stroke="#49D8FF" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
      <line x1="20" y1="54" x2="88" y2="54" stroke="currentColor" strokeOpacity="0.22" strokeDasharray="4 4" />
      <line x1="20" y1="86" x2="88" y2="86" stroke="currentColor" strokeOpacity="0.22" strokeDasharray="4 4" />
      <line x1="192" y1="70" x2="260" y2="70" stroke="#818CF8" strokeOpacity="0.6" strokeWidth="1.5" />
      <circle cx="20" cy="54" r="3" fill="#49D8FF" fillOpacity="0.7" />
      <circle cx="20" cy="86" r="3" fill="#C084FC" fillOpacity="0.7" />
      <circle cx="260" cy="70" r="3.5" fill="#4ADE80" />
    </svg>
  );
}

export function EvidenceGraphSvg(): React.ReactElement {
  return (
    <svg viewBox="0 0 280 140" className="h-32 w-full" fill="none" aria-hidden="true">
      <rect x="116" y="46" width="48" height="48" rx="12" stroke="#818CF8" strokeWidth="1.5" fill="#818CF8" fillOpacity="0.08" />
      <circle cx="140" cy="70" r="8" stroke="#49D8FF" strokeWidth="1.5" />
      <circle cx="48" cy="36" r="10" stroke="currentColor" strokeOpacity="0.3" />
      <circle cx="48" cy="104" r="10" stroke="currentColor" strokeOpacity="0.3" />
      <circle cx="232" cy="36" r="10" stroke="#C084FC" strokeOpacity="0.7" />
      <circle cx="232" cy="104" r="10" stroke="#49D8FF" strokeOpacity="0.7" />
      <path d="M58 39L116 62M58 101L116 78M164 62L222 39M164 78L222 101" stroke="currentColor" strokeOpacity="0.22" strokeDasharray="3 3" />
    </svg>
  );
}

export function RiskRadarSvg(): React.ReactElement {
  return (
    <svg viewBox="0 0 280 140" className="h-32 w-full" fill="none" aria-hidden="true">
      <polygon points="140,18 202,52 182,118 98,118 78,52" stroke="currentColor" strokeOpacity="0.16" />
      <polygon points="140,36 184,60 170,104 110,104 96,60" stroke="currentColor" strokeOpacity="0.22" />
      <polygon points="140,26 194,58 168,108 112,96 92,56" stroke="#C084FC" strokeWidth="1.8" fill="#818CF8" fillOpacity="0.14" />
      <circle cx="140" cy="26" r="3" fill="#49D8FF" />
      <circle cx="194" cy="58" r="3" fill="#818CF8" />
      <circle cx="168" cy="108" r="3" fill="#C084FC" />
    </svg>
  );
}

export function RoutingChainSvg(): React.ReactElement {
  const nodes = [36, 88, 140, 192, 244];
  return (
    <svg viewBox="0 0 280 120" className="h-28 w-full" fill="none" aria-hidden="true">
      <line x1="36" y1="60" x2="244" y2="60" stroke="currentColor" strokeOpacity="0.2" strokeWidth="1.5" />
      {nodes.map((x, idx) => (
        <g key={x}>
          <rect
            x={x - 16}
            y={44}
            width={32}
            height={32}
            rx={8}
            stroke={idx === 0 ? '#49D8FF' : idx === 2 ? '#818CF8' : 'currentColor'}
            strokeOpacity={idx <= 2 ? 0.9 : 0.3}
            fill={idx === 0 ? '#49D8FF' : '#818CF8'}
            fillOpacity={idx === 0 ? 0.14 : 0.05}
          />
          <text
            x={x}
            y={64}
            textAnchor="middle"
            fill="currentColor"
            fillOpacity={idx <= 2 ? 0.9 : 0.5}
            fontSize="11"
            fontFamily="monospace"
          >
            {idx + 1}
          </text>
        </g>
      ))}
      <text x="140" y="98" textAnchor="middle" fill="currentColor" fillOpacity="0.5" fontSize="10" fontFamily="monospace">
        RPM · RPD · TPM · TPD · Circuit Breakers
      </text>
    </svg>
  );
}

export function TimelineWireframeSvg(): React.ReactElement {
  return (
    <svg viewBox="0 0 280 120" className="h-28 w-full" fill="none" aria-hidden="true">
      <line x1="48" y1="22" x2="48" y2="98" stroke="currentColor" strokeOpacity="0.2" strokeWidth="1.5" />
      {[28, 60, 92].map((y, i) => (
        <g key={y}>
          <circle cx="48" cy={y} r="6" fill={i === 0 ? '#49D8FF' : i === 1 ? '#818CF8' : '#4ADE80'} />
          <rect x="68" y={y - 6} width={i === 1 ? 150 : 120} height="12" rx="4" fill="currentColor" fillOpacity={i === 2 ? 0.22 : 0.12} />
        </g>
      ))}
    </svg>
  );
}
