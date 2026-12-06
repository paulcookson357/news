import type { Metadata } from 'next';
import { connection } from 'next/server';
import { notFound } from 'next/navigation';
import { Suspense } from 'react';
import { SourcesDirectoryClient } from '@/components/SourcesDirectoryClient';
import { REPUTABLE_DOMAINS } from '@/lib/sources';
import { loadInterestProfile, loadStoriesByDomain } from '@/lib/storage';

export async function generateMetadata({
  params,
}: {
  params: Promise<{ domain: string }>;
}): Promise<Metadata> {
  const { domain } = await params;
  const decoded = decodeURIComponent(domain).trim().toLowerCase().replace(/^www\./, '');
  const meta = REPUTABLE_DOMAINS[decoded];
  const titleName = meta?.name ?? decoded;
  return {
    title: `${titleName} Dispatches — The Meridian`,
    description: `Recent verified dispatches from ${titleName} (${decoded}).`,
  };
}

async function SourceDetailLoader({
  params,
}: {
  params: Promise<{ domain: string }>;
}) {
  await connection();
  const { domain } = await params;
  const decodedDomain = decodeURIComponent(domain)
    .trim()
    .toLowerCase()
    .replace(/^www\./, '');
  const meta = REPUTABLE_DOMAINS[decodedDomain];
  if (!meta) {
    notFound();
  }

  const [stories, profile] = await Promise.all([
    loadStoriesByDomain(decodedDomain, 60),
    loadInterestProfile(),
  ]);

  return (
    <SourcesDirectoryClient
      entries={[]}
      selectedSource={{ domain: decodedDomain, meta }}
      sourceStories={stories}
      initialInterests={profile}
    />
  );
}

export default function SourceDetailPage({
  params,
}: {
  params: Promise<{ domain: string }>;
}) {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-[#F7F4EE] px-4 sm:px-6 lg:px-8 py-12">
          <div className="mx-auto max-w-[1440px]">
            <p className="font-display text-2xl font-bold text-[#141413]">
              THE MERIDIAN
            </p>
            <p className="mt-3 font-editorial italic text-[#5C574F]">
              Loading publisher dispatches…
            </p>
          </div>
        </div>
      }
    >
      <SourceDetailLoader params={params} />
    </Suspense>
  );
}
