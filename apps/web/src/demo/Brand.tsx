import React from 'react';

export function Brand({ compact = false }: { compact?: boolean }) {
  return (
    <span className="brand stride-brand">
      <svg width="36" height="32" viewBox="0 0 40 36" fill="currentColor" aria-hidden="true">
        <path d="M16 3H39L33 12H15.5L11 18H1L7 9Q11 3 16 3ZM13 15H39L31 27Q27 33 20 33H0L6 24H22L24 21H9Z" />
      </svg>
      <span className={compact ? 'sr-only' : ''}>Stride</span>
    </span>
  );
}
