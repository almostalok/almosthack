import React from 'react';

// A continuous family of offset ellipses. The same engraving appears on the pass and event pages.
export function Print({ variant = 0 }: { variant?: number }) {
  return (
    <svg
      className="engraving"
      aria-hidden="true"
      viewBox="0 0 400 280"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.5"
    >
      {Array.from({ length: 45 }, (_, i) => {
        const t = i / 44,
          a = t * Math.PI;
        return (
          <ellipse
            key={i}
            cx={109 + 182 * t}
            cy={148 + 32 * Math.sin(a * 2 + variant)}
            rx={84 + 13 * Math.cos(a + variant)}
            ry={40 + 18 * Math.sin(a)}
            transform={
              'rotate(' +
              (-48 + 155 * t + variant * 28) +
              ' ' +
              (109 + 182 * t) +
              ' ' +
              (148 + 32 * Math.sin(a * 2 + variant)) +
              ')'
            }
          />
        );
      })}
    </svg>
  );
}
