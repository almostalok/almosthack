'use client';

import { useState, useMemo, useCallback } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { apiClient } from '../../lib/api-client';
import {
  TeamItem,
  TeamMemberItem,
  UnassignedParticipantItem,
  TeamMetrics,
  TeamFilterState,
  TeamStatus,
} from './teams-types';

export interface UseTeamsOptions {
  hackathonId: string;
  initialFilters?: Partial<TeamFilterState>;
}

export function useTeams({ hackathonId, initialFilters }: UseTeamsOptions) {
  const queryClient = useQueryClient();

  // Filters State
  const [filters, setFilters] = useState<TeamFilterState>({
    search: initialFilters?.search || '',
    status: initialFilters?.status || 'ALL',
    sizeFilter: initialFilters?.sizeFilter || 'ALL',
    trackId: initialFilters?.trackId || 'ALL',
    tab: initialFilters?.tab || 'TEAMS',
    page: initialFilters?.page || 1,
    pageSize: initialFilters?.pageSize || 10,
  });

  // Selected team for drawer
  const [selectedTeamId, setSelectedTeamId] = useState<string | null>(null);

  // Modals state
  const [isCreateTeamOpen, setIsCreateTeamOpen] = useState(false);
  const [addingMemberTeam, setAddingMemberTeam] = useState<TeamItem | null>(null);
  const [removingMemberData, setRemovingMemberData] = useState<{
    team: TeamItem;
    member: TeamMemberItem;
  } | null>(null);
  const [disbandingTeam, setDisbandingTeam] = useState<TeamItem | null>(null);
  const [assigningParticipant, setAssigningParticipant] =
    useState<UnassignedParticipantItem | null>(null);

  const { data: tracks = [] } = useQuery({
    queryKey: ['hackathon-tracks', hackathonId],
    queryFn: () => apiClient.getHackathonTracks<{ id: string; name: string }[]>(hackathonId),
  });
  const base = '/hackathons/' + hackathonId + '/operations';
  const {
    data: roster,
    isLoading,
    isError,
    error,
    refetch,
  } = useQuery({
    queryKey: ['roster', hackathonId],
    queryFn: () =>
      apiClient.get<{
        teams: TeamItem[];
        unassigned: UnassignedParticipantItem[];
        minTeamSize: number;
        maxTeamSize: number;
      }>(base),
  });
  const allTeams = useMemo(() => roster?.teams || [], [roster?.teams]),
    localUnassigned = useMemo(() => roster?.unassigned || [], [roster?.unassigned]),
    minTeamSize = roster?.minTeamSize || 1,
    maxTeamSize = roster?.maxTeamSize || 4;
  // Filtered Teams
  const filteredTeams = useMemo(() => {
    return allTeams.filter((t) => {
      // Search
      if (filters.search.trim()) {
        const q = filters.search.toLowerCase().trim();
        const matchesName = t.name.toLowerCase().includes(q);
        const matchesTrack = t.trackName?.toLowerCase().includes(q) || false;
        const matchesCaptain = t.captain.name.toLowerCase().includes(q);
        const matchesMembers = t.members.some(
          (m) => m.name.toLowerCase().includes(q) || m.college?.toLowerCase().includes(q)
        );
        if (!matchesName && !matchesTrack && !matchesCaptain && !matchesMembers) {
          return false;
        }
      }

      // Status
      if (filters.status !== 'ALL' && t.status !== filters.status) {
        return false;
      }

      // Track
      if (filters.trackId !== 'ALL' && t.trackId !== filters.trackId) {
        return false;
      }

      // Size Filter
      if (filters.sizeFilter === 'FULL' && t.memberCount < t.maxTeamSize) {
        return false;
      }
      if (filters.sizeFilter === 'HAS_SLOTS' && t.memberCount >= t.maxTeamSize) {
        return false;
      }
      if (filters.sizeFilter === 'BELOW_MIN' && t.memberCount >= t.minTeamSize) {
        return false;
      }

      return true;
    });
  }, [allTeams, filters]);

  // Paginated Teams
  const paginatedTeams = useMemo(() => {
    const start = (filters.page - 1) * filters.pageSize;
    return filteredTeams.slice(start, start + filters.pageSize);
  }, [filteredTeams, filters.page, filters.pageSize]);

  const totalPages = Math.ceil(filteredTeams.length / filters.pageSize) || 1;

  // Filtered Unassigned Participants
  const filteredUnassigned = useMemo(() => {
    if (!filters.search.trim()) return localUnassigned;
    const q = filters.search.toLowerCase().trim();
    return localUnassigned.filter(
      (p) =>
        p.name.toLowerCase().includes(q) ||
        p.email.toLowerCase().includes(q) ||
        p.college.toLowerCase().includes(q)
    );
  }, [localUnassigned, filters.search]);

  // Compute Metrics
  const metrics: TeamMetrics = useMemo(() => {
    let complete = 0;
    let incomplete = 0;
    let solo = 0;
    let belowMin = 0;

    allTeams.forEach((t) => {
      if (t.status === 'ACTIVE' || t.status === 'LOCKED') {
        if (t.memberCount === 1) solo++;
        if (t.memberCount < t.minTeamSize) belowMin++;
        if (t.memberCount >= t.minTeamSize) complete++;
        else incomplete++;
      }
    });

    return {
      totalTeams: allTeams.filter((t) => t.status !== 'DISSOLVED').length,
      completeTeams: complete,
      incompleteTeams: incomplete,
      soloTeams: solo,
      unassignedParticipants: localUnassigned.length,
      belowMinTeams: belowMin,
    };
  }, [allTeams, localUnassigned]);

  // Selected Team for Drawer
  const selectedTeam = useMemo(() => {
    if (!selectedTeamId) return null;
    return allTeams.find((t) => t.id === selectedTeamId) || null;
  }, [allTeams, selectedTeamId]);

  // Filter handlers
  const updateFilters = useCallback((updates: Partial<TeamFilterState>) => {
    setFilters((prev) => ({
      ...prev,
      ...updates,
      page: updates.page !== undefined ? updates.page : 1,
    }));
  }, []);

  const resetFilters = useCallback(() => {
    setFilters({
      search: '',
      status: 'ALL',
      sizeFilter: 'ALL',
      trackId: 'ALL',
      tab: 'TEAMS',
      page: 1,
      pageSize: 10,
    });
  }, []);

  // Mutation: Create Team
  const createTeamMutation = useMutation({
    mutationFn: (data: { name: string; trackId?: string; captainName: string }) =>
      apiClient.post<{ id: string }>(base + '/create', data),
    onSuccess: (newTeam) => {
      setIsCreateTeamOpen(false);
      setSelectedTeamId(newTeam.id);
      queryClient.invalidateQueries({ queryKey: ['roster', hackathonId] });
    },
  });

  // Mutation: Add Member to Team
  const addMemberMutation = useMutation({
    mutationFn: (data: { teamId: string; unassignedId: string }) =>
      apiClient.post(base + '/add', data),
    onSuccess: () => {
      setAddingMemberTeam(null);
      setAssigningParticipant(null);
      queryClient.invalidateQueries({ queryKey: ['roster', hackathonId] });
    },
  });

  // Mutation: Remove Member from Team
  const removeMemberMutation = useMutation({
    mutationFn: (data: { teamId: string; memberId: string }) =>
      apiClient.post(base + '/remove', data),
    onSuccess: () => {
      setRemovingMemberData(null);
      queryClient.invalidateQueries({ queryKey: ['roster', hackathonId] });
    },
  });

  // Mutation: Toggle Team Lock
  const toggleLockMutation = useMutation({
    mutationFn: (teamId: string) => apiClient.post(base + '/lock', { teamId }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['roster', hackathonId] });
    },
  });

  // Mutation: Dissolve / Disband Team
  const dissolveTeamMutation = useMutation({
    mutationFn: (teamId: string) => apiClient.post(base + '/dissolve', { teamId }),
    onSuccess: () => {
      setDisbandingTeam(null);
      setSelectedTeamId(null);
      queryClient.invalidateQueries({ queryKey: ['roster', hackathonId] });
    },
  });

  return {
    teams: paginatedTeams,
    allFilteredCount: filteredTeams.length,
    unassignedParticipants: filteredUnassigned,
    unassignedCount: localUnassigned.length,
    metrics,
    tracks,
    filters,
    updateFilters,
    resetFilters,
    selectedTeam,
    selectedTeamId,
    setSelectedTeamId,
    // Sizing rules
    minTeamSize,
    maxTeamSize,
    // Modals
    isCreateTeamOpen,
    setIsCreateTeamOpen,
    addingMemberTeam,
    setAddingMemberTeam,
    removingMemberData,
    setRemovingMemberData,
    disbandingTeam,
    setDisbandingTeam,
    assigningParticipant,
    setAssigningParticipant,
    // Mutations
    createTeam: (name: string, trackId?: string, captainName = 'Lead') =>
      createTeamMutation.mutate({ name, trackId, captainName }),
    isCreatingTeam: createTeamMutation.isPending,
    addMemberToTeam: (teamId: string, unassignedId: string) =>
      addMemberMutation.mutate({ teamId, unassignedId }),
    isAddingMember: addMemberMutation.isPending,
    removeMemberFromTeam: (teamId: string, memberId: string) =>
      removeMemberMutation.mutate({ teamId, memberId }),
    isRemovingMember: removeMemberMutation.isPending,
    toggleTeamLock: (teamId: string) => toggleLockMutation.mutate(teamId),
    isTogglingLock: toggleLockMutation.isPending,
    dissolveTeam: (teamId: string) => dissolveTeamMutation.mutate(teamId),
    isDissolvingTeam: dissolveTeamMutation.isPending,
    // Query State
    isLoading,
    isError,
    error:
      error ||
      createTeamMutation.error ||
      addMemberMutation.error ||
      removeMemberMutation.error ||
      toggleLockMutation.error ||
      dissolveTeamMutation.error,
    refetch,
    totalPages,
  };
}
