'use client';

import { useQueryClient } from '@tanstack/react-query';
import React, { createContext, useContext, useEffect, useState, useCallback } from 'react';
import { apiClient } from '../lib/api-client';
import { usePathname } from 'next/navigation';
import { LoginPayload, RegisterPayload, UserProfile } from '@almosthack/types';

export interface SafeUser {
  id: string;
  email: string;
  name: string;
  avatarUrl?: string | null;
  bio?: string | null;
  college?: string | null;
  branch?: string | null;
  graduationYear?: number | null;
  skills?: string[];
  githubUsername?: string | null;
  linkedinUrl?: string | null;
  portfolioUrl?: string | null;
  roles: string[];
}

interface AuthContextType {
  user: SafeUser | null;
  isLoading: boolean;
  isAuthenticated: boolean;
  login: (payload: LoginPayload) => Promise<void>;
  register: (payload: RegisterPayload) => Promise<void>;
  logout: () => Promise<void>;
  refreshSession: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const cache = useQueryClient();
  const [user, setUser] = useState<SafeUser | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(true);

  const refreshSession = useCallback(async () => {
    try {
      const safeUser = await apiClient.get<SafeUser>('/auth/me');
      setUser(safeUser);
    } catch {
      cache.clear();
      setUser(null);
    } finally {
      setIsLoading(false);
    }
  }, [cache]);

  const path = usePathname();
  const publicDemo = path === '/' || path === '/demo' || path?.startsWith('/verify/');
  useEffect(() => {
    if (!publicDemo) refreshSession();
  }, [refreshSession, publicDemo]);

  const login = async (payload: LoginPayload) => {
    setIsLoading(true);
    try {
      const safeUser = await apiClient.post<SafeUser>('/auth/login', payload);
      setUser(safeUser);
    } finally {
      setIsLoading(false);
    }
  };

  const register = async (payload: RegisterPayload) => {
    setIsLoading(true);
    try {
      const safeUser = await apiClient.post<SafeUser>('/auth/register', payload);
      setUser(safeUser);
    } finally {
      setIsLoading(false);
    }
  };

  const logout = async () => {
    setIsLoading(true);
    try {
      await apiClient.post('/auth/logout');
    } finally {
      cache.clear();
      setUser(null);
      setIsLoading(false);
    }
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        isLoading,
        isAuthenticated: !!user,
        login,
        register,
        logout,
        refreshSession,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth(): AuthContextType {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}
