'use client';

import { useState, useMemo, useCallback } from 'react';
import { useQuery } from '@tanstack/react-query';
import { apiClient } from '../../lib/api-client';
import {
  TransparentSubmissionData,
  TransparentJudgingFilterState,
} from './transparent-judging-types';

export interface UseTransparentJudgingOptions {
  hackathonId: string;
  initialSubmissionId?: string;
  initialViewMode?: 'PARTICIPANT' | 'ORGANIZER_AUDIT';
}

export function useTransparentJudging({
  hackathonId,
  initialSubmissionId = '',
  initialViewMode = 'PARTICIPANT',
}: UseTransparentJudgingOptions) {
  const [viewMode, setViewMode] = useState<'PARTICIPANT' | 'ORGANIZER_AUDIT'>(initialViewMode);
  const [activeSubmissionId, setActiveSubmissionId] = useState<string>(initialSubmissionId || '');

  const {
    data: allSubmissions = [],
    isLoading,
    error,
  } = useQuery({
    queryKey: ['feedback', hackathonId],
    queryFn: () =>
      apiClient.get<TransparentSubmissionData[]>(
        '/hackathons/' + hackathonId + '/operations/feedback'
      ),
  });
  const submissionData = activeSubmissionId
    ? allSubmissions.find((x) => x.submissionId === activeSubmissionId)
    : allSubmissions[0];
  // Toggle view mode
  const toggleViewMode = useCallback(() => {
    setViewMode((prev) => (prev === 'PARTICIPANT' ? 'ORGANIZER_AUDIT' : 'PARTICIPANT'));
  }, []);

  return {
    viewMode,
    setViewMode,
    toggleViewMode,
    isParticipantPreview: viewMode === 'PARTICIPANT',
    activeSubmissionId,
    setActiveSubmissionId,
    allSubmissions,
    submission: submissionData,
    isLoading,
    error,
  };
}
