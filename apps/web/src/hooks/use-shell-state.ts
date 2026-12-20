'use client';

import { useState, useEffect, useCallback } from 'react';
import { useQuery } from '@tanstack/react-query';
import { useAuth } from '../providers/auth-provider';
import { apiClient } from '../lib/api-client';
import { usePathname, useRouter } from 'next/navigation';
import { RoleName } from '@almosthack/types';

export interface WorkspaceItem {
  id: string;
  name: string;
  slug: string;
  status: 'PUBLISHED' | 'LIVE' | 'DRAFT' | 'JUDGING' | 'COMPLETED' | 'ARCHIVED';
  role: string;
  participantCount?: number;
}

export function eventHref(event: WorkspaceItem) {
  return '/hackathons/' + event.id + (event.role === 'PARTICIPANT' ? '/workspace' : '');
}
export function useEvents() {
  const { user } = useAuth();
  return useQuery({
    queryKey: ['events', user?.id],
    enabled: !!user,
    queryFn: async () => {
      type Event = Pick<WorkspaceItem, 'id' | 'name' | 'slug' | 'status'>;
      type Membership = { role: string; organization: { id: string } };
      const [orgs, participating] = await Promise.all([
        apiClient.getUserOrganizations<Membership[]>(),
        apiClient.getHackathons<Event[]>(),
      ]);
      const owned = await Promise.all(
        orgs
          .filter((m) => ['OWNER', 'ADMIN'].includes(m.role))
          .map((m) => apiClient.getOrganizationHackathons<Event[]>(m.organization.id))
      );
      return [
        ...owned.flat().map((h) => ({ ...h, role: 'ORGANIZER' })),
        ...participating.map((h) => ({ ...h, role: 'PARTICIPANT' })),
      ];
    },
  });
}

const SIDEBAR_COLLAPSE_STORAGE_KEY = 'almosthack_sidebar_collapsed';

export function useShellState(initialRole: RoleName = RoleName.ORGANIZER) {
  const pathname = usePathname();
  const [isCollapsed, setIsCollapsed] = useState<boolean>(false);
  const [isMobileOpen, setIsMobileOpen] = useState<boolean>(false);
  const [isSearchOpen, setIsSearchOpen] = useState<boolean>(false);
  const [isNotificationsOpen, setIsNotificationsOpen] = useState<boolean>(false);
  const [activeRole, setActiveRole] = useState<RoleName>(initialRole);
  const router = useRouter();
  const { data: workspaces = [] } = useEvents();
  const id = pathname.split('/')[2];
  const activeWorkspace: WorkspaceItem = workspaces.find(
    (w) => w.id === id && w.role === (pathname.endsWith('/workspace') ? 'PARTICIPANT' : 'ORGANIZER')
  ) ||
    workspaces.find((w) => w.role === activeRole) || {
      id: '',
      name: 'Stride',
      slug: '',
      role: activeRole,
      status: 'DRAFT',
    };
  useEffect(() => {
    if (pathname === '/judging' || pathname.endsWith('/judge')) setActiveRole(RoleName.JUDGE);
    else if (
      pathname.endsWith('/workspace') ||
      [
        '/teams',
        '/submissions',
        '/repositories',
        '/results',
        '/judging-status',
        '/certificates',
      ].includes(pathname)
    )
      setActiveRole(RoleName.PARTICIPANT);
    else if (pathname.startsWith('/organizations') || pathname.startsWith('/hackathons/'))
      setActiveRole(RoleName.ORGANIZER);
  }, [pathname]);

  // Load saved sidebar collapse preference from localStorage
  useEffect(() => {
    try {
      const saved = localStorage.getItem(SIDEBAR_COLLAPSE_STORAGE_KEY);
      if (saved !== null) {
        setIsCollapsed(saved === 'true');
      }
    } catch {
      // localStorage may be disabled or restricted in private browsing
    }
  }, []);

  // Sync role if initialRole updates from auth
  useEffect(() => {
    if (initialRole) {
      setActiveRole(initialRole);
    }
  }, [initialRole]);

  // Auto-close mobile drawer on route change
  useEffect(() => {
    setIsMobileOpen(false);
    setIsSearchOpen(false);
  }, [pathname]);

  const toggleCollapsed = useCallback(() => {
    setIsCollapsed((prev) => {
      const next = !prev;
      try {
        localStorage.setItem(SIDEBAR_COLLAPSE_STORAGE_KEY, String(next));
      } catch {
        // Ignored
      }
      return next;
    });
  }, []);

  const selectWorkspace = useCallback(
    (workspace: WorkspaceItem) => {
      router.push(eventHref(workspace));
    },
    [router]
  );

  return {
    isCollapsed,
    setIsCollapsed,
    toggleCollapsed,
    isMobileOpen,
    setIsMobileOpen,
    isSearchOpen,
    setIsSearchOpen,
    isNotificationsOpen,
    setIsNotificationsOpen,
    activeRole,
    setActiveRole,
    workspaces,
    activeWorkspace,
    selectWorkspace,
    currentPath: pathname,
  };
}
