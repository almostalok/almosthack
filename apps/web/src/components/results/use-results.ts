'use client';

import { useState, useMemo, useCallback } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { apiClient } from '../../lib/api-client';
import {
  AwardItem,
  ResultRankingItem,
  ResultsReadinessSummary,
  ResultsFilterState,
  ResultsLifecycleStatus,
} from './results-types';
import type { HackathonTrackEntity, ResultSetEntity } from '@almosthack/types';
import { ApiClientError } from '@almosthack/api-client';
export interface UseResultsOptions {
  hackathonId: string;
  initialFilters?: Partial<ResultsFilterState>;
}

export function useResults({ hackathonId, initialFilters }: UseResultsOptions) {
  const queryClient = useQueryClient();

  // Filters State
  const [filters, setFilters] = useState<ResultsFilterState>({
    tab: initialFilters?.tab || 'LEADERBOARD',
    trackId: initialFilters?.trackId || 'ALL',
    search: initialFilters?.search || '',
    statusFilter: initialFilters?.statusFilter || 'ALL',
    page: initialFilters?.page || 1,
    pageSize: initialFilters?.pageSize || 10,
  });

  // Modal Dialog States
  const [isCalculateOpen, setIsCalculateOpen] = useState(false);
  const [isApproveOpen, setIsApproveOpen] = useState(false);
  const [isPublishOpen, setIsPublishOpen] = useState(false);
  const [selectedAwardForAssignment, setSelectedAwardForAssignment] = useState<AwardItem | null>(
    null
  );

  const { data: tracks = [] } = useQuery<HackathonTrackEntity[]>({
    queryKey: ['hackathon-tracks', hackathonId],
    queryFn: () => apiClient.getHackathonTracks(hackathonId),
  });
  const {
    data: resultsData,
    isLoading: isLoadingResults,
    error: readError,
  } = useQuery({
    queryKey: ['hackathon-results', hackathonId],
    queryFn: async () => {
      try {
        return await apiClient.getResults<ResultSetEntity>(hackathonId);
      } catch (e) {
        if (e instanceof ApiClientError && e.code === 'NO_RESULTS_CALCULATED') return null;
        throw e;
      }
    },
    enabled: !!hackathonId,
  });
  const lifecycleStatus: ResultsLifecycleStatus =
    resultsData?.status === 'PUBLISHED'
      ? 'PUBLISHED'
      : resultsData?.status === 'APPROVED'
        ? 'APPROVED'
        : resultsData
          ? 'READY_FOR_APPROVAL'
          : 'DRAFT';
  const localRankings = useMemo<ResultRankingItem[]>(
    () =>
      (resultsData?.entries || []).map((e) => ({
        id: e.id,
        submissionId: e.submissionId,
        rank: e.rank,
        projectTitle: e.submissionTitle || 'Untitled',
        teamName: e.teamName || 'Unknown team',
        teamSlug: e.teamSlug || '',
        trackId: e.trackId || undefined,
        trackName: e.trackName || 'Open',
        finalScore: e.score,
        maxScore: 100,
        isTie: false,
        isDisqualified: e.eligibilityStatus !== 'ELIGIBLE',
        disqualificationReason: e.eligibilityReason || undefined,
        isFinalist: e.eligibilityStatus === 'ELIGIBLE',
        evaluationsCount: e.judgeCount,
        certificateEligible: e.eligibilityStatus === 'ELIGIBLE',
        awards: e.awardTitle
          ? [
              {
                id: e.id,
                name: e.awardTitle,
                description: e.teamName || '',
                category: 'OVERALL',
                winnerSubmissionId: e.submissionId,
                winnerProjectTitle: e.submissionTitle || '',
                winnerTeamName: e.teamName || '',
              },
            ]
          : [],
      })),
    [resultsData]
  );
  const localAwards = localRankings.flatMap((r) => r.awards);
  // Filtered Rankings
  const filteredRankings = useMemo(() => {
    return localRankings.filter((item) => {
      // Search filter
      if (filters.search.trim()) {
        const q = filters.search.toLowerCase().trim();
        const matchesTitle = item.projectTitle.toLowerCase().includes(q);
        const matchesTeam = item.teamName.toLowerCase().includes(q);
        const matchesTrack = item.trackName.toLowerCase().includes(q);
        if (!matchesTitle && !matchesTeam && !matchesTrack) return false;
      }

      // Track filter
      if (filters.trackId !== 'ALL' && item.trackId !== filters.trackId) {
        return false;
      }

      // Status filter
      if (filters.statusFilter === 'WINNER' && item.awards.length === 0) return false;
      if (filters.statusFilter === 'FINALIST' && !item.isFinalist) return false;
      if (filters.statusFilter === 'DISQUALIFIED' && !item.isDisqualified) return false;

      return true;
    });
  }, [localRankings, filters]);

  // Top 3 Podium Winners
  const topWinners = useMemo(() => {
    return localRankings.filter((r) => r.rank <= 3 && !r.isDisqualified);
  }, [localRankings]);

  // Readiness Summary
  const evaluations = localRankings.reduce((n, r) => n + r.evaluationsCount, 0);
  const readiness: ResultsReadinessSummary = {
    isJudgingComplete: !!resultsData,
    completedEvaluations: evaluations,
    requiredEvaluations: evaluations,
    unresolvedTiesCount: 0,
    awardsAssignedCount: localAwards.length,
    totalAwardsCount: localAwards.length,
    isReadyForFinalization: lifecycleStatus === 'READY_FOR_APPROVAL',
    isReadyForPublication: lifecycleStatus === 'APPROVED',
  };
  // Update Filters
  const updateFilters = useCallback((updates: Partial<ResultsFilterState>) => {
    setFilters((prev) => ({
      ...prev,
      ...updates,
      page: updates.page !== undefined ? updates.page : 1,
    }));
  }, []);

  const resetFilters = useCallback(() => {
    setFilters({
      tab: 'LEADERBOARD',
      trackId: 'ALL',
      search: '',
      statusFilter: 'ALL',
      page: 1,
      pageSize: 10,
    });
  }, []);

  // Mutation: Calculate Results
  const calculateMutation = useMutation({
    mutationFn: () => apiClient.calculateResults(hackathonId),
    onSuccess: () => {
      setIsCalculateOpen(false);
      queryClient.invalidateQueries({ queryKey: ['hackathon-results', hackathonId] });
    },
  });

  // Mutation: Approve Results
  const approveMutation = useMutation({
    mutationFn: (notes?: string) => apiClient.approveResults(hackathonId, { notes }),
    onSuccess: () => {
      setIsApproveOpen(false);
      queryClient.invalidateQueries({ queryKey: ['hackathon-results', hackathonId] });
    },
  });

  // Mutation: Publish Results
  const publishMutation = useMutation({
    mutationFn: () => apiClient.publishResults(hackathonId),
    onSuccess: () => {
      setIsPublishOpen(false);
      queryClient.invalidateQueries({ queryKey: ['hackathon-results', hackathonId] });
    },
  });

  const awardMutation = useMutation({
    mutationFn: ({ title, submissionId }: { title: string; submissionId: string }) =>
      apiClient.post('/hackathons/' + hackathonId + '/results/award', {
        title,
        submissionId,
        resultSetId: resultsData?.id,
      }),
    onSuccess: () => {
      setSelectedAwardForAssignment(null);
      queryClient.invalidateQueries({ queryKey: ['hackathon-results', hackathonId] });
    },
  });
  const assignAwardWinner = (title: string, submissionId: string) =>
    awardMutation.mutate({ title, submissionId });
  // CSV Export
  const exportCsv = useCallback(() => {
    const headers = ['Rank', 'Project Title', 'Team', 'Track', 'Score', 'Awards', 'Status'];
    const rows = filteredRankings.map((r) => [
      `#${r.rank}`,
      `"${r.projectTitle.replace(/"/g, '""')}"`,
      `"${r.teamName.replace(/"/g, '""')}"`,
      `"${r.trackName}"`,
      `${r.finalScore.toFixed(1)} / ${r.maxScore}`,
      `"${r.awards.map((a) => a.name).join(', ')}"`,
      r.isDisqualified ? 'Disqualified' : r.awards.length > 0 ? 'Winner' : 'Finalist',
    ]);

    const csvContent = [headers.join(','), ...rows.map((row) => row.join(','))].join('\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.setAttribute('href', url);
    link.setAttribute('download', `hackathon-${hackathonId}-official-results.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  }, [filteredRankings, hackathonId]);

  return {
    lifecycleStatus,
    error:
      readError ||
      calculateMutation.error ||
      approveMutation.error ||
      publishMutation.error ||
      awardMutation.error,
    rankings: filteredRankings,
    allRankings: localRankings,
    topWinners,
    awards: localAwards,
    readiness,
    tracks,
    filters,
    updateFilters,
    resetFilters,
    // Modals
    isCalculateOpen,
    setIsCalculateOpen,
    isApproveOpen,
    setIsApproveOpen,
    isPublishOpen,
    setIsPublishOpen,
    selectedAwardForAssignment,
    setSelectedAwardForAssignment,
    // Actions
    calculateResults: () => calculateMutation.mutate(),
    isCalculating: calculateMutation.isPending,
    approveResults: (notes?: string) => approveMutation.mutate(notes),
    isApproving: approveMutation.isPending,
    publishResults: () => publishMutation.mutate(),
    isPublishing: publishMutation.isPending,
    assignAwardWinner,
    exportCsv,
    isLoading: isLoadingResults,
  };
}
