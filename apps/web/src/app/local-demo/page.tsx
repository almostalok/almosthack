import { headers } from 'next/headers';
import { notFound } from 'next/navigation';
import LocalAccounts from './LocalAccounts';

export const dynamic = 'force-dynamic';
export default function LocalDemo({ searchParams }: { searchParams: { repo?: string } }) {
  if (process.env.ALMOSTHACK_LOCAL_DEMO !== '1' || headers().get('host') !== 'localhost:3000')
    notFound();
  return <LocalAccounts repo={searchParams.repo} owner={process.env.ALMOSTHACK_GH_OWNER} />;
}
