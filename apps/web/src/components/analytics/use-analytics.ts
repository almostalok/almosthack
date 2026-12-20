'use client';

import { useState, useMemo, useCallback } from 'react';
import { useQuery } from '@tanstack/react-query';
import { apiClient } from '../../lib/api-client';
import {
  AnalyticsFilterState,
  AnalyticsTimeframe,
  RegistrationTrendPoint,
  RegistrationFunnelStage,
  TeamFormationDistribution,
  SubmissionVelocityPoint,
  TrackAnalyticsItem,
  JudgingWorkloadItem,
  EventHealthItem,
  OperationalInsightItem,
} from './analytics-types';
import { exportRows } from '../../demo/workflows';
type Report = {
  registrationGrowth: RegistrationTrendPoint[];
  registrationFunnel: RegistrationFunnelStage[];
  teamSizeDistribution: TeamFormationDistribution[];
  submissionVelocity: SubmissionVelocityPoint[];
  trackAnalytics: TrackAnalyticsItem[];
  judgeWorkload: JudgingWorkloadItem[];
  eventHealth: EventHealthItem[];
  operationalInsights: OperationalInsightItem[];
  unassignedCount: number;
  totalApproved: number;
};
import { HackathonTrackEntity } from '@almosthack/types';

export interface UseAnalyticsOptions {
  hackathonId: string;
  initialFilters?: Partial<AnalyticsFilterState>;
}

export function useAnalytics({ hackathonId, initialFilters }: UseAnalyticsOptions) {
  const [filters, setFilters] = useState<AnalyticsFilterState>({
    timeframe: initialFilters?.timeframe || 'EVENT',
    trackId: initialFilters?.trackId || 'ALL',
    activeSection: initialFilters?.activeSection || 'ALL',
    viewMode: initialFilters?.viewMode || 'CHARTS',
  });

  const { data: tracks = [] } = useQuery({
    queryKey: ['hackathon-tracks', hackathonId],
    queryFn: () => apiClient.getHackathonTracks<HackathonTrackEntity[]>(hackathonId),
  });
  const {
    data: report,
    isLoading,
    error,
  } = useQuery({
    queryKey: ['analytics', hackathonId],
    queryFn: () => apiClient.get<Report>('/hackathons/' + hackathonId + '/analytics'),
    refetchInterval: 60000,
  });
  const cutoff =
    filters.timeframe === 'EVENT' || filters.timeframe === 'CUSTOM'
      ? ''
      : new Date(Date.now() - 86400000 * (filters.timeframe === '7D' ? 6 : 29))
          .toISOString()
          .slice(0, 10);
  const registrationGrowth = (report?.registrationGrowth || []).filter((row) => row.date >= cutoff);
  const trackAnalytics = (report?.trackAnalytics || []).filter(
    (row) => filters.trackId === 'ALL' || row.trackId === filters.trackId
  );
  const updateFilters = useCallback((updates: Partial<AnalyticsFilterState>) => {
    setFilters((prev) => ({ ...prev, ...updates }));
  }, []);

  const resetFilters = useCallback(() => {
    setFilters({
      timeframe: 'EVENT',
      trackId: 'ALL',
      activeSection: 'ALL',
      viewMode: 'CHARTS',
    });
  }, []);

  const exportCsv = () =>
    exportRows('analytics', [
      ['Stage', 'Count'],
      ...(report?.registrationFunnel || []).map((r) => [r.stage, r.count]),
      ['Track', 'Teams', 'Submissions', 'Average score'],
      ...trackAnalytics.map((t) => [t.trackName, t.teamsCount, t.submissionsCount, t.averageScore]),
      ['Judge', 'Assigned', 'Completed'],
      ...(report?.judgeWorkload || []).map((j) => [j.judgeName, j.assignedCount, j.completedCount]),
    ]);
  return {
    isLoading,
    error,
    filters,
    updateFilters,
    resetFilters,
    tracks,
    registrationGrowth,
    trackAnalytics,
    exportCsv,
    registrationFunnel: report?.registrationFunnel || [],
    teamSizeDistribution: report?.teamSizeDistribution || [],
    submissionVelocity: report?.submissionVelocity || [],
    judgeWorkload: report?.judgeWorkload || [],
    eventHealth: report?.eventHealth || [],
    operationalInsights: report?.operationalInsights || [],
    unassignedCount: report?.unassignedCount || 0,
    totalApproved: report?.totalApproved || 0,
  };
}
