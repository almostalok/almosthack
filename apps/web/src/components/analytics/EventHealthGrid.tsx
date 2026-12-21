'use client';

import React from 'react';
import Link from 'next/link';
import { ArrowRight } from 'lucide-react';
import { EventHealthItem } from './analytics-types';

export interface EventHealthGridProps {
  healthItems: EventHealthItem[];
}

export const EventHealthGrid: React.FC<EventHealthGridProps> = ({ healthItems }) => {
  if (!healthItems.length) return null;
  return (
    <section className="eventHealth">
      <h2>Event status</h2>
      {healthItems.map((item, index) => (
        <div key={item.category + index}>
          <strong>{item.category}</strong>
          <span>
            <b>{item.metric}</b> {item.message}
          </span>
          <small data-status={item.status}>{item.status.replaceAll('_', ' ').toLowerCase()}</small>
          {item.actionUrl && item.actionLabel && (
            <Link href={item.actionUrl}>
              {item.actionLabel} <ArrowRight size={14} />
            </Link>
          )}
        </div>
      ))}
    </section>
  );
};
