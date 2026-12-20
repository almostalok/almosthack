'use client';

import React from 'react';
import { Users, Clock, CheckCircle2, XCircle, AlertCircle } from 'lucide-react';
import { RegistrationMetrics } from './registrations-types';

export interface RegistrationSummaryMetricsProps {
  metrics: RegistrationMetrics;
  activeStatus: string;
  onSelectStatus: (status: string) => void;
}

export const RegistrationSummaryMetrics: React.FC<RegistrationSummaryMetricsProps> = ({
  metrics,
  activeStatus,
  onSelectStatus,
}) => {
  const cards = [
    {
      id: 'ALL',
      label: 'Total Registered',
      value: metrics.total,
      icon: Users,
      badgeColor: 'text-[#171914] bg-[#EAE7DC]',
      activeBorder: 'border-[#028051] bg-[#E2EBDD]/40',
      activeText: 'text-[#028051]',
    },
    {
      id: 'PENDING',
      label: 'Pending Review',
      value: metrics.pending,
      icon: Clock,
      badgeColor: 'text-[#785A12] bg-[#FFF4DC]',
      activeBorder: 'border-[#D97706] bg-[#FFF4DC]/50',
      activeText: 'text-[#785A12]',
    },
    {
      id: 'APPROVED',
      label: 'Approved',
      value: metrics.approved,
      icon: CheckCircle2,
      badgeColor: 'text-[#274535] bg-[#E2EBDD]',
      activeBorder: 'border-[#028051] bg-[#E2EBDD]/50',
      activeText: 'text-[#028051]',
    },
    {
      id: 'REJECTED',
      label: 'Rejected',
      value: metrics.rejected,
      icon: XCircle,
      badgeColor: 'text-[#8B2C24] bg-[#FBE6E3]',
      activeBorder: 'border-[#DC2626] bg-[#FBE6E3]/50',
      activeText: 'text-[#8B2C24]',
    },
    {
      id: 'WAITLISTED',
      label: 'Waitlisted',
      value: metrics.waitlisted,
      icon: AlertCircle,
      badgeColor: 'text-[#475569] bg-[#F1F5F9]',
      activeBorder: 'border-[#64748B] bg-[#F1F5F9]',
      activeText: 'text-[#334155]',
    },
  ];

  return (
    <div className="filterStrip" role="region" aria-label="Registration Summary Metrics">
      {cards.map((card) => {
        const isActive = activeStatus === card.id;

        return (
          <button
            key={card.id}
            type="button"
            onClick={() => onSelectStatus(card.id)}
            aria-pressed={isActive}
          >
            {card.label}
            <span>{card.value.toLocaleString()}</span>
          </button>
        );
      })}
    </div>
  );
};
