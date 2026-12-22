import type { ReactNode } from 'react';

interface FestiveSnowPineFrameProps {
  variant?: 'navy' | 'pine';
  className?: string;
  children: ReactNode;
}

/**
 * Thick 3D festive holiday plaque draped with sculpted snowdrifts,
 * layered evergreen pine boughs, glossy red holly berries, and warm twinkling lights.
 */
export function FestiveSnowPineFrame({
  variant = 'navy',
  className = '',
  children,
}: FestiveSnowPineFrameProps) {
  const plaqueClass =
    variant === 'pine' ? 'festive-plaque-pine' : 'festive-plaque-navy';

  return (
    <div className={`animate-card-pop relative w-full ${className}`}>
      {/* Top Draped Snow Cap + Icicles overhanging the top border */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-[22px] inset-x-1.5 z-20 select-none"
      >
        <svg
          viewBox="0 0 480 54"
          fill="none"
          preserveAspectRatio="none"
          className="h-[42px] w-full drop-shadow-[0_7px_12px_rgba(2,8,20,0.5)] sm:h-[46px]"
        >
          <defs>
            <linearGradient id={`snowCap-${variant}`} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#ffffff" />
              <stop offset="68%" stopColor="#eef6ff" />
              <stop offset="100%" stopColor="#cbdcf5" />
            </linearGradient>
          </defs>
          {/* Soft frost underside shadow */}
          <path
            d="M14,22 C50,8 95,12 135,17 C175,22 215,9 265,13 C315,17 355,8 405,14 C438,18 458,15 468,23 C462,31 446,27 434,34 C424,39 415,25 400,29 C385,33 376,43 367,30 C358,20 338,24 320,30 C306,35 294,25 278,28 C264,31 255,44 246,30 C236,19 216,25 198,29 C182,32 168,22 152,29 C138,35 129,43 121,29 C112,20 92,24 76,31 C60,37 46,26 30,30 C20,32 13,27 14,22 Z"
            fill="rgba(148, 185, 232, 0.42)"
            transform="translate(0, 3)"
          />
          {/* Main pillowy snowdrift blanket */}
          <path
            d="M14,20 C48,6 94,10 135,15 C176,20 216,6 266,11 C316,15 356,6 406,12 C438,16 458,13 468,21 C462,29 446,25 434,32 C424,37 415,23 400,27 C385,31 376,42 367,28 C358,18 338,22 320,28 C306,33 294,23 278,26 C264,29 255,43 246,28 C236,17 216,23 198,27 C182,30 168,20 152,27 C138,33 129,42 121,27 C112,18 92,22 76,29 C60,35 46,24 30,28 C20,30 13,25 14,20 Z"
            fill={`url(#snowCap-${variant})`}
          />
          {/* Crisp white upper snow ridge highlight */}
          <path
            d="M36,15 C76,9 112,12 148,16 C188,20 226,9 272,13 C318,16 362,9 412,14"
            stroke="#ffffff"
            strokeWidth="2.4"
            strokeLinecap="round"
            opacity="0.95"
          />
        </svg>
      </div>

      {/* Top-Left Pine Bough Cluster + Holly Berries + Warm Light */}
      <svg
        aria-hidden="true"
        viewBox="0 0 130 110"
        fill="none"
        className="pointer-events-none absolute -top-6 -left-5 z-30 h-[86px] w-[104px] drop-shadow-[0_8px_14px_rgba(0,0,0,0.55)] sm:-top-7 sm:-left-6 sm:h-[98px] sm:w-[118px]"
      >
        {/* Back dark pine fronds */}
        <path
          d="M28,28 C12,38 5,56 9,74 C18,62 28,50 42,40 Z"
          fill="#064e3b"
        />
        <path
          d="M34,24 C56,10 82,9 108,18 C86,25 65,30 44,34 Z"
          fill="#065f46"
        />
        {/* Mid layered spruce needles */}
        <path
          d="M26,30 C16,46 16,68 25,88 C32,71 39,55 48,40 Z"
          fill="#0f766e"
        />
        <path
          d="M32,26 C52,18 76,20 96,31 C76,34 56,37 38,39 Z"
          fill="#15803d"
        />
        <path
          d="M30,30 C38,44 50,58 66,68 C54,52 46,39 40,28 Z"
          fill="#166534"
        />
        {/* Frosted needle tips */}
        <path
          d="M17,52 L25,44 M20,66 L30,56 M50,20 L62,17 M68,22 L82,21 M44,44 L54,50"
          stroke="#a7f3d0"
          strokeWidth="1.6"
          strokeLinecap="round"
          opacity="0.82"
        />
        {/* Snow dust tucked on pine branch */}
        <path
          d="M38,21 C54,14 70,15 84,20 C70,22 55,22 38,21 Z"
          fill="#f8fafc"
          opacity="0.92"
        />
        {/* Glossy crimson holly berries */}
        <circle cx="33" cy="31" r="6.2" fill="#dc2626" />
        <circle cx="43" cy="36" r="5.6" fill="#b91c1c" />
        <circle cx="35" cy="42" r="5.2" fill="#ef4444" />
        <circle cx="31" cy="29" r="1.7" fill="#fecaca" />
        <circle cx="41" cy="34" r="1.5" fill="#fecaca" />
        <circle cx="33" cy="40" r="1.4" fill="#fecaca" />
        {/* Twinkling warm gold fairy lights */}
        <circle cx="76" cy="26" r="3.4" fill="#fef08a" className="animate-twinkle-pulse" />
        <circle cx="24" cy="65" r="3" fill="#fde047" className="animate-twinkle-pulse" />
      </svg>

      {/* Top-Right Pine Bough Cluster (mirrored symmetrically) */}
      <svg
        aria-hidden="true"
        viewBox="0 0 130 110"
        fill="none"
        className="pointer-events-none absolute -top-6 -right-5 z-30 h-[86px] w-[104px] -scale-x-100 drop-shadow-[0_8px_14px_rgba(0,0,0,0.55)] sm:-top-7 sm:-right-6 sm:h-[98px] sm:w-[118px]"
      >
        <path
          d="M28,28 C12,38 5,56 9,74 C18,62 28,50 42,40 Z"
          fill="#064e3b"
        />
        <path
          d="M34,24 C56,10 82,9 108,18 C86,25 65,30 44,34 Z"
          fill="#065f46"
        />
        <path
          d="M26,30 C16,46 16,68 25,88 C32,71 39,55 48,40 Z"
          fill="#0f766e"
        />
        <path
          d="M32,26 C52,18 76,20 96,31 C76,34 56,37 38,39 Z"
          fill="#15803d"
        />
        <path
          d="M30,30 C38,44 50,58 66,68 C54,52 46,39 40,28 Z"
          fill="#166534"
        />
        <path
          d="M17,52 L25,44 M20,66 L30,56 M50,20 L62,17 M68,22 L82,21 M44,44 L54,50"
          stroke="#a7f3d0"
          strokeWidth="1.6"
          strokeLinecap="round"
          opacity="0.82"
        />
        <path
          d="M38,21 C54,14 70,15 84,20 C70,22 55,22 38,21 Z"
          fill="#f8fafc"
          opacity="0.92"
        />
        <circle cx="33" cy="31" r="6.2" fill="#dc2626" />
        <circle cx="43" cy="36" r="5.6" fill="#b91c1c" />
        <circle cx="35" cy="42" r="5.2" fill="#ef4444" />
        <circle cx="31" cy="29" r="1.7" fill="#fecaca" />
        <circle cx="41" cy="34" r="1.5" fill="#fecaca" />
        <circle cx="33" cy="40" r="1.4" fill="#fecaca" />
        <circle cx="76" cy="26" r="3.4" fill="#fef08a" className="animate-twinkle-pulse" />
        <circle cx="24" cy="65" r="3" fill="#fde047" className="animate-twinkle-pulse" />
      </svg>

      {/* Bottom Corner Pine Sprigs */}
      <svg
        aria-hidden="true"
        viewBox="0 0 90 64"
        fill="none"
        className="pointer-events-none absolute -bottom-3 -left-3 z-20 h-[52px] w-[72px] drop-shadow-[0_6px_10px_rgba(0,0,0,0.5)]"
      >
        <path d="M12,48 C28,44 48,46 68,54 C48,58 28,57 12,48 Z" fill="#065f46" />
        <path d="M14,48 C10,32 14,18 24,8 C25,24 24,36 22,48 Z" fill="#15803d" />
        <circle cx="20" cy="46" r="4" fill="#dc2626" />
        <circle cx="27" cy="49" r="3.5" fill="#ef4444" />
        <circle cx="19" cy="45" r="1.1" fill="#fecaca" />
      </svg>
      <svg
        aria-hidden="true"
        viewBox="0 0 90 64"
        fill="none"
        className="pointer-events-none absolute -right-3 -bottom-3 z-20 h-[52px] w-[72px] -scale-x-100 drop-shadow-[0_6px_10px_rgba(0,0,0,0.5)]"
      >
        <path d="M12,48 C28,44 48,46 68,54 C48,58 28,57 12,48 Z" fill="#065f46" />
        <path d="M14,48 C10,32 14,18 24,8 C25,24 24,36 22,48 Z" fill="#15803d" />
        <circle cx="20" cy="46" r="4" fill="#dc2626" />
        <circle cx="27" cy="49" r="3.5" fill="#ef4444" />
        <circle cx="19" cy="45" r="1.1" fill="#fecaca" />
      </svg>

      {/* Main Thick Embossed Card Body with Double Gold Inner Rim */}
      <div
        className={`${plaqueClass} relative rounded-[28px] border-[2.5px] border-[#e8d284]/60 p-[6px]`}
      >
        <div className="relative rounded-[22px] border border-[#f6e28b]/25 px-6 pt-8 pb-6 sm:px-8 sm:pt-9 sm:pb-7">
          {children}
        </div>
      </div>
    </div>
  );
}
