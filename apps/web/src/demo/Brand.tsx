import React from 'react';

export function Brand({ compact = false }: { compact?: boolean }) {
  return (
    <span className="brand stride-brand" aria-label="Stride">
      <i aria-hidden="true" />
      <span className={compact ? 'sr-only' : ''}>Stride</span>
    </span>
  );
}
