'use client';

import React from 'react';
import { ArrowRight } from 'lucide-react';
import { Button } from '@almosthack/ui';
import { JudgeMetrics } from './judge-types';

export interface JudgeHeaderProps {
  metrics: JudgeMetrics;
  hackathonName?: string;
  onContinueNext: () => void;
}

export const JudgeHeader: React.FC<JudgeHeaderProps> = ({
  metrics,
  hackathonName = 'Assigned projects',
  onContinueNext,
}) => {
  const remaining = metrics.totalAssigned - metrics.completed;

  return (
    <div className="judgeBand">
      <div>
        <h1>Project reviews</h1>
        <p>
          {hackathonName} · {metrics.completed} of {metrics.totalAssigned} reviewed
        </p>
      </div>
      <progress
        aria-label="Review progress"
        max={Math.max(metrics.totalAssigned, 1)}
        value={metrics.completed}
      />
      {remaining > 0 && (
        <Button variant="primary" onClick={onContinueNext} rightIcon={<ArrowRight size={16} />}>
          Continue review
        </Button>
      )}
    </div>
  );
};
