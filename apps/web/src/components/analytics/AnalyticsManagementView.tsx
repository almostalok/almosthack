'use client';

import React from 'react';
import { useQuery } from '@tanstack/react-query';
import { apiClient } from '../../lib/api-client';
import { BarChart3, Users, Users2, FileCode2, Scale, Layers } from 'lucide-react';
import { useAnalytics } from './use-analytics';
import { AnalyticsHeader } from './AnalyticsHeader';
import { EventHealthGrid } from './EventHealthGrid';
import { OperationalInsightsPanel } from './OperationalInsightsPanel';
import { RegistrationGrowthChart } from './RegistrationGrowthChart';
import { RegistrationFunnelChart } from './RegistrationFunnelChart';
import { TeamFormationAnalytics } from './TeamFormationAnalytics';
import { SubmissionVelocityChart } from './SubmissionVelocityChart';
import { TrackComparisonTable } from './TrackComparisonTable';
import { JudgingPerformanceAnalytics } from './JudgingPerformanceAnalytics';

export interface AnalyticsManagementViewProps {
  hackathonId: string;
}

export const AnalyticsManagementView: React.FC<AnalyticsManagementViewProps> = ({
  hackathonId,
}) => {
  // Fetch hackathon identity
  const { data: hackathon } = useQuery({
    queryKey: ['hackathon', hackathonId],
    queryFn: () => apiClient.getHackathon(hackathonId),
  });
  const {
    filters,
    isLoading,
    error,
    unassignedCount,
    totalApproved,
    updateFilters,
    tracks,
    registrationGrowth,
    registrationFunnel,
    teamSizeDistribution,
    submissionVelocity,
    trackAnalytics,
    judgeWorkload,
    eventHealth,
    operationalInsights,
    exportCsv,
  } = useAnalytics({ hackathonId });

  if (error) return <p role="alert">{error.message}</p>;
  if (isLoading) return <p>Loading event metrics…</p>;
  const showAll = filters.activeSection === 'ALL';

  return (
    <div
      className="space-y-6 max-w-7xl mx-auto text-left"
      role="region"
      aria-label="Hackathon Operational Analytics Workspace"
    >
      {/* Top Header */}
      <AnalyticsHeader
        hackathonId={hackathonId}
        hackathonName={hackathon?.name}
        filters={filters}
        onUpdateFilters={updateFilters}
        tracks={tracks}
        onExportCsv={exportCsv}
      />

      {showAll && <EventHealthGrid healthItems={eventHealth} />}
      {/* Section Filters */}
      <div className="analyticsNav flex flex-wrap items-center gap-1.5 pb-1 border-b border-[#DCDDD3] select-none text-xs font-mono font-bold">
        {[
          { id: 'ALL', label: 'All', icon: BarChart3 },
          { id: 'PARTICIPATION', label: 'Participation', icon: Users },
          { id: 'TEAMS', label: 'Teams', icon: Users2 },
          { id: 'SUBMISSIONS', label: 'Submissions', icon: FileCode2 },
          { id: 'JUDGING', label: 'Judging', icon: Scale },
        ].map((tab) => {
          const Icon = tab.icon;
          const isActive = filters.activeSection === tab.id;

          return (
            <button
              key={tab.id}
              aria-pressed={isActive}
              type="button"
              onClick={() => updateFilters({ activeSection: tab.id as any })}
              className={`px-3 py-1.5 rounded-[6px] transition-all flex items-center gap-1.5 shrink-0 cursor-pointer ${
                isActive
                  ? 'bg-[#E2EBDD] text-[#028051] border border-[#B8CEB0]'
                  : 'text-[#6D7068] hover:text-[#171914] hover:bg-[#F7F4EA]'
              }`}
            >
              <Icon className="w-3.5 h-3.5" />
              <span>{tab.label}</span>
            </button>
          );
        })}
      </div>

      {showAll && operationalInsights.length > 0 && (
        <details className="reportDetails">
          <summary>Recommendations ({operationalInsights.length})</summary>
          <OperationalInsightsPanel insights={operationalInsights} />
        </details>
      )}
      {/* Section 3: Participation & Funnel */}
      {(showAll || filters.activeSection === 'PARTICIPATION') && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          <RegistrationGrowthChart data={registrationGrowth} viewMode={filters.viewMode} />
          <RegistrationFunnelChart stages={registrationFunnel} viewMode={filters.viewMode} />
        </div>
      )}

      {/* Section 4: Team Formation */}
      {(showAll || filters.activeSection === 'TEAMS') && (
        <TeamFormationAnalytics
          distributions={teamSizeDistribution}
          unassignedCount={unassignedCount}
          totalApproved={totalApproved}
        />
      )}

      {/* Section 5: Submissions & Track Performance */}
      {(showAll || filters.activeSection === 'SUBMISSIONS') && (
        <div className="space-y-4">
          <SubmissionVelocityChart velocityPoints={submissionVelocity} />
          <TrackComparisonTable tracks={trackAnalytics} />
        </div>
      )}

      {/* Section 6: Judging & Reviewer Workload */}
      {(showAll || filters.activeSection === 'JUDGING') && (
        <JudgingPerformanceAnalytics workload={judgeWorkload} />
      )}
    </div>
  );
};
