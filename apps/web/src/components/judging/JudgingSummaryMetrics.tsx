'use client';

import React from 'react';
import {
  FileCode2,
  CheckCircle2,
  Clock,
  Users2,
  AlertTriangle,
  ArrowRight,
  ShieldAlert,
} from 'lucide-react';
import { JudgingMetrics } from './judging-types';

export interface JudgingSummaryMetricsProps {
  metrics: JudgingMetrics;
  activeTab: string;
  onSelectTab: (tab: 'OVERVIEW' | 'JUDGES' | 'SUBMISSIONS' | 'EVALUATIONS') => void;
}

export const JudgingSummaryMetrics: React.FC<JudgingSummaryMetricsProps> = ({
  metrics,
  activeTab,
  onSelectTab,
}) => {
  const cards = [
    {
      id: 'OVERVIEW' as const,
      label: 'Submissions Pool',
      value: metrics.totalSubmissions,
      icon: FileCode2,
      badgeColor: 'text-[#171914] bg-[#EAE7DC]',
      activeBorder: 'border-[#028051] bg-[#E2EBDD]/40',
      activeText: 'text-[#028051]',
    },
    {
      id: 'EVALUATIONS' as const,
      label: 'Evaluations Done',
      value: `${metrics.completedEvaluations}/${metrics.requiredEvaluations}`,
      icon: CheckCircle2,
      badgeColor: 'text-[#274535] bg-[#E2EBDD]',
      activeBorder: 'border-[#028051] bg-[#E2EBDD]/50',
      activeText: 'text-[#028051]',
    },
    {
      id: 'SUBMISSIONS' as const,
      label: 'Evaluations Remaining',
      value: metrics.remainingEvaluations,
      icon: Clock,
      badgeColor: 'text-[#785A12] bg-[#FFF4DC]',
      activeBorder: 'border-[#D97706] bg-[#FFF4DC]/50',
      activeText: 'text-[#785A12]',
    },
    {
      id: 'JUDGES' as const,
      label: 'Active Judges',
      value: metrics.totalJudges,
      icon: Users2,
      badgeColor: 'text-[#1E40AF] bg-[#DBEAFE]',
      activeBorder: 'border-[#2563EB] bg-[#DBEAFE]/40',
      activeText: 'text-[#1E40AF]',
    },
    {
      id: 'ATTENTION' as const,
      label: 'Needs Attention',
      value: metrics.submissionsNeedingAttention,
      icon: AlertTriangle,
      badgeColor: 'text-[#8B2C24] bg-[#FBE6E3]',
      activeBorder: 'border-[#DC2626] bg-[#FBE6E3]/50',
      activeText: 'text-[#8B2C24]',
    },
  ];

  return (
    <div className="space-y-3" role="region" aria-label="Judging Overview Metrics">
      {/* Actionable Attention Banners */}
      {metrics.submissionsNeedingAttention > 0 && activeTab !== 'SUBMISSIONS' && (
        <div className="p-3 bg-[#FFF4DC] border border-[#F0D597] rounded-[10px] flex flex-wrap items-center justify-between gap-3 text-xs text-[#785A12] shadow-2xs animate-in fade-in duration-150">
          <div className="flex items-center gap-2 font-mono">
            <AlertTriangle className="w-4 h-4 shrink-0 text-[#D97706]" />
            <span>
              {metrics.submissionsNeedingAttention === 1
                ? 'One project needs more reviews.'
                : metrics.submissionsNeedingAttention + ' projects need more reviews.'}
            </span>
          </div>
          <button
            type="button"
            onClick={() => onSelectTab('SUBMISSIONS')}
            className="px-3 py-1 rounded-[6px] bg-[#FFFDF8] border border-[#F0D597] text-xs font-mono font-bold text-[#785A12] hover:bg-[#F7F4EA] flex items-center gap-1 cursor-pointer shrink-0"
          >
            <span>View projects</span>
            <ArrowRight className="w-3 h-3" />
          </button>
        </div>
      )}

      {metrics.activeConflicts > 0 && (
        <div className="p-3 bg-[#FBE6E3] border border-[#F3C9B2] rounded-[10px] flex flex-wrap items-center justify-between gap-3 text-xs text-[#8B2C24] shadow-2xs animate-in fade-in duration-150">
          <div className="flex items-center gap-2 font-mono">
            <ShieldAlert className="w-4 h-4 shrink-0 text-[#DC2626]" />
            <span>
              <strong>{metrics.activeConflicts} conflict of interest disclosure</strong> is flagged
              in the judge roster.
            </span>
          </div>
          <button
            type="button"
            onClick={() => onSelectTab('JUDGES')}
            className="px-3 py-1 rounded-[6px] bg-[#FFFDF8] border border-[#F3C9B2] text-xs font-mono font-bold text-[#8B2C24] hover:bg-[#F7F4EA] flex items-center gap-1 cursor-pointer shrink-0"
          >
            <span>Inspect Conflicts</span>
            <ArrowRight className="w-3 h-3" />
          </button>
        </div>
      )}

      {/* 5-Card Metrics Grid */}
      <details className="reportDetails">
        <summary>Judging totals</summary>
        <div className="filterStrip">
          {cards.map((card) => {
            const isCardActive =
              (card.id === 'OVERVIEW' && activeTab === 'OVERVIEW') ||
              (card.id === 'JUDGES' && activeTab === 'JUDGES') ||
              (card.id === 'SUBMISSIONS' && activeTab === 'SUBMISSIONS') ||
              (card.id === 'EVALUATIONS' && activeTab === 'EVALUATIONS');

            return (
              <button
                key={card.label}
                type="button"
                onClick={() => {
                  if (card.id === 'ATTENTION') onSelectTab('SUBMISSIONS');
                  else onSelectTab(card.id);
                }}
                aria-pressed={isCardActive}
              >
                {card.label}
                <span>{card.value.toLocaleString()}</span>
              </button>
            );
          })}
        </div>
      </details>
    </div>
  );
};
