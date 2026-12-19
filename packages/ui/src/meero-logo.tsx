'use client';

import React from 'react';

export interface MeeroLogoProps {
  size?: number;
  showWordmark?: boolean;
  animated?: boolean;
  className?: string;
}

export function MeeroLogo({
  size = 28,
  showWordmark = true,
  animated = false,
  className = '',
}: MeeroLogoProps): React.ReactElement {
  const gradId = React.useId();

  return (
    <span className={`inline-flex items-center gap-2.5 select-none ${className}`}>
      <svg
        width={size}
        height={size}
        viewBox="0 0 64 64"
        fill="none"
        role="img"
        aria-label="Meero logo mark"
        className={animated ? 'animate-pulse motion-reduce:animate-none' : undefined}
      >
        <defs>
          <linearGradient id={gradId} x1="8" y1="8" x2="56" y2="56" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#49D8FF" />
            <stop offset="50%" stopColor="#818CF8" />
            <stop offset="100%" stopColor="#C084FC" />
          </linearGradient>
        </defs>
        <rect
          x="4"
          y="4"
          width="56"
          height="56"
          rx="16"
          fill={`url(#${gradId})`}
          fillOpacity="0.14"
          stroke={`url(#${gradId})`}
          strokeWidth="2.5"
        />
        <path
          d="M18 44V20L32 34L46 20V44"
          stroke={`url(#${gradId})`}
          strokeWidth="5.5"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
      {showWordmark && (
        <span
          className="font-semibold tracking-tight lowercase"
          style={{
            color: 'var(--text-primary)',
            fontSize: `${Math.max(16, Math.round(size * 0.72))}px`,
          }}
        >
          meero
        </span>
      )}
    </span>
  );
}
