import React, { useId } from 'react';

interface PaisaTrackLogoMarkProps {
  className?: string;
}

/**
 * Custom PaisaTrack brand emblem:
 * Combines a sleek abstract "P" / wallet contour, rupee-inspired crossbar,
 * and an upward-trending growth arrow in emerald, mint, and crisp white.
 */
export const PaisaTrackLogoMark: React.FC<PaisaTrackLogoMarkProps> = ({
  className = 'h-12 w-12',
}) => {
  const uid = useId().replace(/:/g, '');
  const bgGradId = `pt-bg-${uid}`;
  const mintGradId = `pt-mint-${uid}`;

  return (
    <svg
      viewBox="0 0 64 64"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      <defs>
        <linearGradient id={bgGradId} x1="4" y1="4" x2="60" y2="60" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#059669" />
          <stop offset="52%" stopColor="#10B981" />
          <stop offset="100%" stopColor="#0D9488" />
        </linearGradient>
        <linearGradient id={mintGradId} x1="20" y1="44" x2="50" y2="16" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#A7F3D0" />
          <stop offset="100%" stopColor="#FFFFFF" />
        </linearGradient>
      </defs>

      {/* Squircle Fintech Badge */}
      <rect width="64" height="64" rx="18" fill={`url(#${bgGradId})`} />
      <rect
        x="1"
        y="1"
        width="62"
        height="62"
        rx="17"
        stroke="rgba(255,255,255,0.24)"
        strokeWidth="2"
      />

      {/* Subtle inner wallet card outline */}
      <rect
        x="12"
        y="14"
        width="40"
        height="36"
        rx="9"
        fill="rgba(6, 78, 59, 0.24)"
        stroke="rgba(255, 255, 255, 0.22)"
        strokeWidth="1.5"
      />

      {/* Abstract P + Rupee-inspired dual bar */}
      <path
        d="M21 44V22.5C21 20.567 22.567 19 24.5 19H33.5C37.642 19 41 22.134 41 26C41 29.866 37.642 33 33.5 33H21"
        stroke="#FFFFFF"
        strokeWidth="4.2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      {/* Rupee-inspired accent crossbar */}
      <path
        d="M19 26H31.5"
        stroke="#A7F3D0"
        strokeWidth="2.8"
        strokeLinecap="round"
      />

      {/* Upward-trending growth chart line + arrow */}
      <path
        d="M28 43L35.5 36.5L40 39.5L48 29"
        stroke={`url(#${mintGradId})`}
        strokeWidth="3.2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M43 28.5H48.5V34"
        stroke="#FFFFFF"
        strokeWidth="3.2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
};

interface PaisaTrackLogoProps {
  size?: 'sm' | 'md' | 'lg';
  showTagline?: boolean;
}

export const PaisaTrackLogo: React.FC<PaisaTrackLogoProps> = ({
  size = 'lg',
  showTagline = true,
}) => {
  const iconSize =
    size === 'sm' ? 'h-9 w-9' : size === 'md' ? 'h-11 w-11' : 'h-12 w-12 sm:h-14 sm:w-14';
  const titleSize =
    size === 'sm' ? 'text-lg' : size === 'md' ? 'text-xl' : 'text-2xl sm:text-[26px]';

  return (
    <div className="inline-flex items-center gap-3.5">
      <div className="relative shrink-0">
        <div className="absolute -inset-1 rounded-2xl bg-emerald-400/25 blur-md dark:bg-emerald-400/20" />
        <PaisaTrackLogoMark className={`relative ${iconSize} drop-shadow-md`} />
      </div>
      <div className="min-w-0">
        <div className="flex items-center gap-2">
          <span
            className={`font-display ${titleSize} font-extrabold tracking-tight text-slate-900 dark:text-white`}
          >
            Paisa<span className="text-emerald-600 dark:text-emerald-400">Track</span>
          </span>
          <span className="hidden sm:inline-flex items-center rounded-full border border-emerald-500/25 bg-emerald-500/10 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-emerald-700 dark:border-emerald-400/25 dark:bg-emerald-400/10 dark:text-emerald-300">
            Beta
          </span>
        </div>
        {showTagline && (
          <p className="text-xs font-semibold tracking-wide text-emerald-700/90 dark:text-emerald-300/90">
            Money Moves. Made Smarter.
          </p>
        )}
      </div>
    </div>
  );
};
