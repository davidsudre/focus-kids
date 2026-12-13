import React, { useMemo } from "react";

const LIGHT_BULB_COLORS = [
  "#ef4444", // holiday red
  "#facc15", // warm gold
  "#22c55e", // pine emerald
  "#38bdf8", // winter ice blue
  "#f97316", // warm amber
];

/**
 * Lightweight, zero-layout-shift Christmas Fairy Lights Garland Strip.
 * Uses pure CSS opacity glow animations and respects prefers-reduced-motion.
 */
export function ChristmasLightsGarland() {
  const bulbs = useMemo(() => Array.from({ length: 24 }, (_, i) => i), []);

  return (
    <div
      aria-hidden="true"
      className="w-full h-3.5 overflow-hidden relative pointer-events-none select-none bg-transparent"
    >
      {/* Subtle dark green garland wire */}
      <div className="absolute inset-x-0 top-0.5 h-[2px] bg-emerald-800/45 dark:bg-emerald-300/25" />

      <div className="max-w-6xl mx-auto px-2 flex items-start justify-between">
        {bulbs.map((idx) => {
          const color = LIGHT_BULB_COLORS[idx % LIGHT_BULB_COLORS.length];
          const delay = (idx % 5) * 0.45;
          return (
            <div key={idx} className="flex flex-col items-center">
              <span className="w-1.5 h-1 bg-slate-700/80 dark:bg-slate-400/70 rounded-t-sm" />
              <span
                className="w-2 h-2.5 rounded-b-full holiday-bulb-twinkle"
                style={{
                  backgroundColor: color,
                  boxShadow: `0 0 8px 1px ${color}`,
                  animationDelay: `${delay}s`,
                }}
              />
            </div>
          );
        })}
      </div>
    </div>
  );
}

/**
 * Ambient falling snowflakes across the viewport (compositor-only transform/opacity,
 * pointer-events-none, disabled under prefers-reduced-motion).
 */
export function HolidaySnowfallOverlay() {
  const flakes = useMemo(
    () =>
      Array.from({ length: 26 }, (_, i) => ({
        id: i,
        leftPct: ((i * 37 + 11) % 96) + 2,
        sizePx: 4 + (i % 4) * 2,
        durationSec: 9 + (i % 6) * 2.2,
        delaySec: -((i * 1.7) % 12),
        opacity: 0.32 + (i % 4) * 0.14,
      })),
    []
  );

  return (
    <div
      aria-hidden="true"
      className="fixed inset-0 z-20 pointer-events-none overflow-hidden holiday-snow-layer"
    >
      {flakes.map((flake) => (
        <span
          key={flake.id}
          className="holiday-snowflake"
          style={{
            left: `${flake.leftPct}%`,
            width: `${flake.sizePx}px`,
            height: `${flake.sizePx}px`,
            opacity: flake.opacity,
            animationDuration: `${flake.durationSec}s`,
            animationDelay: `${flake.delaySec}s`,
          }}
        />
      ))}
    </div>
  );
}
