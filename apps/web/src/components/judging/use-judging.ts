'use client';

import { useState, useMemo, useCallback } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { apiClient } from '../../lib/api-client';
import {
  JudgeItem,
  SubmissionJudgingItem,
  EvaluationItem,
  JudgingMetrics,
  JudgingFilterState,
  JudgingLifecycleState,
} from './judging-types';

import { JudgingCriterionEntity } from '@almosthack/types';

export interface UseJudgingOptions {
  hackathonId: string;
  initialFilters?: Partial<JudgingFilterState>;
}

export function useJudging({ hackathonId, initialFilters }: UseJudgingOptions) {
  const queryClient = useQueryClient();

  const base = '/hackathons/' + hackathonId + '/operations';
  const key = ['judging-panel', hackathonId];
  const {
    data: panel,
    isLoading: loadingPanel,
    error: loadError,
  } = useQuery({
    queryKey: key,
    queryFn: () =>
      apiClient.get<{
        judges: JudgeItem[];
        submissions: SubmissionJudgingItem[];
        evaluations: EvaluationItem[];
        state: JudgingLifecycleState;
      }>(base + '/panel'),
  });
  const lifecycleState = panel?.state || 'NOT_STARTED',
    localJudges = useMemo(() => panel?.judges || [], [panel?.judges]),
    localSubmissions = useMemo(() => panel?.submissions || [], [panel?.submissions]),
    localEvaluations = useMemo(() => panel?.evaluations || [], [panel?.evaluations]);
  // Filters State
  const [filters, setFilters] = useState<JudgingFilterState>({
    tab: initialFilters?.tab || 'OVERVIEW',
    search: initialFilters?.search || '',
    judgeStatus: initialFilters?.judgeStatus || 'ALL',
    submissionStatus: initialFilters?.submissionStatus || 'ALL',
    trackId: initialFilters?.trackId || 'ALL',
    page: initialFilters?.page || 1,
    pageSize: initialFilters?.pageSize || 10,
  });

  // Selected drawers state
  const [selectedJudgeId, setSelectedJudgeId] = useState<string | null>(null);
  const [selectedEvaluationId, setSelectedEvaluationId] = useState<string | null>(null);

  // Dialogs state
  const [isAssignJudgesOpen, setIsAssignJudgesOpen] = useState(false);
  const [lifecycleTargetState, setLifecycleTargetState] = useState<JudgingLifecycleState | null>(
    null
  );

  const { data: criteria = [], isLoading: isLoadingCriteria } = useQuery({
    queryKey: ['judging-criteria', hackathonId],
    queryFn: () => apiClient.getJudgingCriteria<JudgingCriterionEntity[]>(hackathonId),
  });
  // Selected Judge for Drawer
  const selectedJudge = useMemo(() => {
    if (!selectedJudgeId) return null;
    return localJudges.find((j) => j.id === selectedJudgeId) || null;
  }, [localJudges, selectedJudgeId]);

  // Selected Evaluation for Drawer
  const selectedEvaluation = useMemo(() => {
    if (!selectedEvaluationId) return null;
    return localEvaluations.find((e) => e.id === selectedEvaluationId) || null;
  }, [localEvaluations, selectedEvaluationId]);

  // Filtered Judges
  const filteredJudges = useMemo(() => {
    return localJudges.filter((j) => {
      if (filters.search.trim()) {
        const q = filters.search.toLowerCase().trim();
        const matchesName = j.name.toLowerCase().includes(q);
        const matchesEmail = j.email.toLowerCase().includes(q);
        const matchesOrg = j.organization?.toLowerCase().includes(q) || false;
        if (!matchesName && !matchesEmail && !matchesOrg) return false;
      }

      if (filters.judgeStatus !== 'ALL' && j.status !== filters.judgeStatus) {
        return false;
      }

      return true;
    });
  }, [localJudges, filters]);

  // Filtered Submissions
  const filteredSubmissions = useMemo(() => {
    return localSubmissions.filter((s) => {
      if (filters.search.trim()) {
        const q = filters.search.toLowerCase().trim();
        const matchesTitle = s.projectTitle.toLowerCase().includes(q);
        const matchesTeam = s.teamName.toLowerCase().includes(q);
        const matchesTrack = s.trackName?.toLowerCase().includes(q) || false;
        const matchesJudge = s.assignedJudges.some((j) => j.judgeName.toLowerCase().includes(q));
        if (!matchesTitle && !matchesTeam && !matchesTrack && !matchesJudge) return false;
      }

      if (filters.submissionStatus !== 'ALL' && s.status !== filters.submissionStatus) {
        return false;
      }

      return true;
    });
  }, [localSubmissions, filters]);

  // Filtered Evaluations
  const filteredEvaluations = useMemo(() => {
    if (!filters.search.trim()) return localEvaluations;
    const q = filters.search.toLowerCase().trim();
    return localEvaluations.filter(
      (e) =>
        e.projectTitle.toLowerCase().includes(q) ||
        e.teamName.toLowerCase().includes(q) ||
        e.judgeName.toLowerCase().includes(q)
    );
  }, [localEvaluations, filters.search]);

  // Compute Metrics
  const metrics: JudgingMetrics = useMemo(() => {
    const totalSubmissions = localSubmissions.length;
    let completedEvaluations = 0;
    let requiredEvaluations = 0;
    let attentionCount = 0;

    localSubmissions.forEach((s) => {
      requiredEvaluations += s.requiredEvaluations;
      completedEvaluations += s.completedEvaluations;
      if (s.completedEvaluations < s.requiredEvaluations) {
        attentionCount++;
      }
    });

    const remainingEvaluations = Math.max(0, requiredEvaluations - completedEvaluations);
    const completionPercentage =
      requiredEvaluations > 0 ? Math.round((completedEvaluations / requiredEvaluations) * 100) : 0;

    const totalJudges = localJudges.length;
    const calibratedJudges = localJudges.filter((j) => j.isCalibrated).length;
    const activeConflicts = localJudges.reduce((acc, j) => acc + j.conflicts.length, 0);

    return {
      totalSubmissions,
      requiredEvaluations,
      completedEvaluations,
      remainingEvaluations,
      completionPercentage,
      totalJudges,
      calibratedJudges,
      submissionsNeedingAttention: attentionCount,
      activeConflicts,
    };
  }, [localSubmissions, localJudges]);

  // Filter handlers
  const updateFilters = useCallback((updates: Partial<JudgingFilterState>) => {
    setFilters((prev) => ({
      ...prev,
      ...updates,
      page: updates.page !== undefined ? updates.page : 1,
    }));
  }, []);

  const resetFilters = useCallback(() => {
    setFilters({
      tab: 'OVERVIEW',
      search: '',
      judgeStatus: 'ALL',
      submissionStatus: 'ALL',
      trackId: 'ALL',
      page: 1,
      pageSize: 10,
    });
  }, []);

  const refresh = () => {
    queryClient.invalidateQueries({ queryKey: key });
    queryClient.invalidateQueries({ queryKey: ['judge-assignments'] });
  };
  const setJudge = async (submissionId: string, judgeUserId: string) =>
    apiClient.assignJudge(submissionId, { submissionId, judgeUserId });
  const assignJudgeMutation = useMutation({
    mutationFn: ({ submissionId, judgeUserId }: { submissionId: string; judgeUserId: string }) =>
      setJudge(submissionId, judgeUserId),
    onSuccess: () => setIsAssignJudgesOpen(false),
    onSettled: refresh,
  });
  const autoAssignMutation = useMutation({
    mutationFn: async () => {
      if (!localJudges.length) throw new Error('Add an event judge first.');
      const load = new Map(localJudges.map((j) => [j.id, j.assignedCount]));
      for (const p of localSubmissions) {
        const need = p.requiredEvaluations - p.assignedJudges.length;
        if (need < 1) continue;
        const free = localJudges
          .filter(
            (j) =>
              !j.conflicts.some((c) => c.submissionId === p.id) &&
              !p.assignedJudges.some((a) => a.judgeId === j.id)
          )
          .sort((a, b) => load.get(a.id)! - load.get(b.id)!);
        if (free.length < need)
          throw new Error(
            'Add another eligible judge for ' +
              p.projectTitle +
              '. Existing assignments were saved.'
          );
        for (const j of free.slice(0, need)) {
          await setJudge(p.id, j.userId);
          load.set(j.id, load.get(j.id)! + 1);
        }
      }
    },
    onSuccess: () => setIsAssignJudgesOpen(false),
    onSettled: refresh,
  });
  const stateMutation = useMutation({
    mutationFn: (state: JudgingLifecycleState) => apiClient.post(base + '/judging', { state }),
    onSuccess: () => {
      setLifecycleTargetState(null);
      refresh();
    },
  });
  const add = useMutation({
    mutationFn: (email: string) => apiClient.post(base + '/add-judge', { email }),
    onSuccess: refresh,
  });
  const transitionLifecycle = (state: JudgingLifecycleState) => stateMutation.mutate(state);
  return {
    lifecycleState,
    setLifecycleState: transitionLifecycle,
    addJudge: add.mutate,
    error:
      loadError ||
      add.error ||
      assignJudgeMutation.error ||
      autoAssignMutation.error ||
      stateMutation.error,
    criteria,
    judges: filteredJudges,
    allJudges: localJudges,
    submissions: filteredSubmissions,
    allSubmissions: localSubmissions,
    evaluations: filteredEvaluations,
    metrics,
    filters,
    updateFilters,
    resetFilters,
    selectedJudge,
    selectedJudgeId,
    setSelectedJudgeId,
    selectedEvaluation,
    selectedEvaluationId,
    setSelectedEvaluationId,
    // Dialogs
    isAssignJudgesOpen,
    setIsAssignJudgesOpen,
    lifecycleTargetState,
    setLifecycleTargetState,
    transitionLifecycle,
    // Actions
    assignJudge: (submissionId: string, judgeUserId: string) =>
      assignJudgeMutation.mutate({ submissionId, judgeUserId }),
    isAssigning: assignJudgeMutation.isPending,
    autoAssign: () => autoAssignMutation.mutate(),
    isAutoAssigning: autoAssignMutation.isPending,
    isLoading: loadingPanel || isLoadingCriteria,
  };
}
