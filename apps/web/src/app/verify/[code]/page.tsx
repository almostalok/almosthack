'use client';
import React from 'react';
import { useQuery } from '@tanstack/react-query';
import { apiClient } from '../../../lib/api-client';
import type { CertificateItem } from '../../../components/certificates/certificates-types';
import { Brand, Status } from '../../../demo/dashboard';
export default function Verify({ params: { code } }: { params: { code: string } }) {
  const { data: c, error } = useQuery({
    queryKey: ['certificate', code],
    retry: false,
    queryFn: () => apiClient.get<CertificateItem>('/verify/' + encodeURIComponent(code)),
  });
  return (
    <div className="ah auth">
      <section className="panel certificate">
        <Brand />
        {error ? (
          <p role="alert">Unable to verify this ID. {error.message}</p>
        ) : !c ? (
          <p>Checking registry…</p>
        ) : (
          <>
            <Status value={c.status === 'ISSUED' ? 'Active' : 'Revoked'} />
            <h3>{c.hackathonName}</h3>
            <h1>{c.title}</h1>
            <h2>{c.participantName}</h2>
            <p>
              {c.teamName} · Issued {new Date(c.issuedAt!).toLocaleDateString()}
            </p>
            <small>{code}</small>
            {c.status === 'ISSUED' && (
              <button className="btn primary" onClick={() => window.print()}>
                Print or save PDF
              </button>
            )}
          </>
        )}
      </section>
      <style>
        {'@media print{.ah.auth button{display:none}.ah.auth .certificate{width:100%}}'}
      </style>
    </div>
  );
}
