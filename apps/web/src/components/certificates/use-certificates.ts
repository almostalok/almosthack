'use client';

import { useState, useMemo, useCallback } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { apiClient } from '../../lib/api-client';
import {
  CertificateItem,
  CertificateSummaryMetrics,
  CertificateFilterState,
  CertificateType,
} from './certificates-types';
export interface UseCertificatesOptions {
  hackathonId: string;
  initialFilters?: Partial<CertificateFilterState>;
}

export function useCertificates({ hackathonId, initialFilters }: UseCertificatesOptions) {
  const queryClient = useQueryClient();

  const path = '/hackathons/' + hackathonId + '/certificates';
  const queryKey = ['hackathon-certificates', hackathonId];
  const { data: certificates = [], error: readError } = useQuery({
    queryKey,
    queryFn: async () =>
      (await apiClient.get<CertificateItem[]>(path)).map((c) => ({
        ...c,
        verificationUrl: c.verificationId ? location.origin + '/verify/' + c.verificationId : '',
      })),
  });
  const count = (s: string) => certificates.filter((c) => c.status === s).length;
  const summary: CertificateSummaryMetrics = {
    totalEligible: certificates.length,
    totalIssued: count('ISSUED'),
    totalPending: count('PENDING'),
    totalRevoked: count('REVOKED'),
    totalFailed: 0,
    totalGenerating: 0,
  };
  const refresh = () => {
    queryClient.invalidateQueries({ queryKey });
    queryClient.invalidateQueries({ queryKey: ['my-certificates'] });
    setSelectedCertificate(null);
    setIsRevokeOpen(false);
    setIsRegenerateOpen(false);
    setIsBulkIssueOpen(false);
  };
  const [filters, setFilters] = useState<CertificateFilterState>({
    search: initialFilters?.search || '',
    status: initialFilters?.status || 'ALL',
    type: initialFilters?.type || 'ALL',
    trackId: initialFilters?.trackId || 'ALL',
    page: initialFilters?.page || 1,
    pageSize: initialFilters?.pageSize || 10,
  });

  // Modal Dialog States
  const [selectedCertificate, setSelectedCertificate] = useState<CertificateItem | null>(null);
  const [isBulkIssueOpen, setIsBulkIssueOpen] = useState(false);
  const [isRevokeOpen, setIsRevokeOpen] = useState(false);
  const [isRegenerateOpen, setIsRegenerateOpen] = useState(false);
  const [isPreviewOpen, setIsPreviewOpen] = useState(false);

  // Filtered Certificates
  const filteredCertificates = useMemo(() => {
    return certificates.filter((c) => {
      // Search
      if (filters.search.trim()) {
        const q = filters.search.toLowerCase().trim();
        const matchesName = c.participantName.toLowerCase().includes(q);
        const matchesEmail = c.participantEmail.toLowerCase().includes(q);
        const matchesVerId = c.verificationId.toLowerCase().includes(q);
        const matchesTeam = c.teamName ? c.teamName.toLowerCase().includes(q) : false;
        if (!matchesName && !matchesEmail && !matchesVerId && !matchesTeam) return false;
      }

      // Status
      if (filters.status !== 'ALL' && c.status !== filters.status) {
        return false;
      }

      // Type
      if (filters.type !== 'ALL' && c.type !== filters.type) {
        return false;
      }

      return true;
    });
  }, [certificates, filters]);

  // Update Filters
  const updateFilters = useCallback((updates: Partial<CertificateFilterState>) => {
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
      type: 'ALL',
      trackId: 'ALL',
      page: 1,
      pageSize: 10,
    });
  }, []);

  const bulkIssueMutation = useMutation({
    mutationFn: (type: string) => apiClient.post(path + '/issue', { type }),
    onSuccess: refresh,
  });
  const revokeMutation = useMutation({
    mutationFn: ({ id, reason }: { id: string; reason: string }) =>
      apiClient.post(path + '/' + id + '/revoke', { reason }),
    onSuccess: refresh,
  });
  const regenerateMutation = useMutation({
    mutationFn: ({ id, reason }: { id: string; reason?: string }) =>
      apiClient.post(path + '/' + id + '/regenerate', { reason }),
    onSuccess: refresh,
  });
  // Export CSV
  const exportCsv = useCallback(() => {
    const headers = [
      'Participant Name',
      'Email',
      'Team',
      'Certificate Type',
      'Verification ID',
      'Status',
      'Issued Date',
    ];
    const rows = filteredCertificates.map((c) => [
      `"${c.participantName.replace(/"/g, '""')}"`,
      `"${c.participantEmail.replace(/"/g, '""')}"`,
      `"${(c.teamName || '—').replace(/"/g, '""')}"`,
      c.type,
      c.verificationId,
      c.status,
      c.issuedAt ? new Date(c.issuedAt).toLocaleDateString('en-US') : '—',
    ]);

    const csvContent = [headers.join(','), ...rows.map((row) => row.join(','))].join('\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.setAttribute('href', url);
    link.setAttribute('download', `certificates-${hackathonId}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  }, [filteredCertificates, hackathonId]);

  return {
    error: readError || bulkIssueMutation.error || revokeMutation.error || regenerateMutation.error,
    certificates: filteredCertificates,
    allCertificates: certificates,
    summary,
    filters,
    updateFilters,
    resetFilters,
    selectedCertificate,
    setSelectedCertificate,
    // Modals
    isBulkIssueOpen,
    setIsBulkIssueOpen,
    isRevokeOpen,
    setIsRevokeOpen,
    isRegenerateOpen,
    setIsRegenerateOpen,
    isPreviewOpen,
    setIsPreviewOpen,
    // Actions
    bulkIssueCertificates: (type: CertificateType | 'ALL') => bulkIssueMutation.mutate(type),
    isBulkIssuing: bulkIssueMutation.isPending,
    revokeCertificate: (id: string, reason: string) => revokeMutation.mutate({ id, reason }),
    isRevoking: revokeMutation.isPending,
    regenerateCertificate: (id: string, reason?: string) =>
      regenerateMutation.mutate({ id, reason }),
    isRegenerating: regenerateMutation.isPending,
    exportCsv,
  };
}
