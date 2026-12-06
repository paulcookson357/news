import type { Metadata } from 'next';
import { connection } from 'next/server';
import { Suspense } from 'react';
import {
  SourcesDirectoryClient,
  type SourceDirectoryEntry,
} from '@/components/SourcesDirectoryClient';
import { REPUTABLE_DOMAINS } from '@/lib/sources';
import { loadInterestProfile, loadLatestDispatches } from '@/lib/storage';

export const metadata: Metadata = {
  title: 'Press Directory — The Meridian',
  description:
    'Browse all verified public broadcasters, wire agencies, and broadsheets used to assemble The Meridian.',
};

async function SourcesDirectoryLoader() {
  await connection();
  const [recentStories, profile] = await Promise.all([
    loadLatestDispatches(250),
    loadInterestProfile(),
  ]);

  const byPublisherName = new Map<string, SourceDirectoryEntry>();
  for (const [domain, meta] of Object.entries(REPUTABLE_DOMAINS)) {
    const existing = byPublisherName.get(meta.name);
    const matchesCount = recentStories.filter(
      (story) =>
        story.primarySource.toLowerCase() === meta.name.toLowerCase() ||
        story.sources.some(
          (src) =>
            src.domain.toLowerCase().replace(/^www\./, '') === domain ||
            src.name.toLowerCase() === meta.name.toLowerCase()
        )
    ).length;

    if (!existing || domain === 'bbc.co.uk' || domain === 'reuters.com') {
      if (!existing || matchesCount >= existing.recentCount) {
        byPublisherName.set(meta.name, {
          domain,
          meta,
          recentCount: matchesCount,
        });
      }
    }
  }

  const entries = Array.from(byPublisherName.values()).sort(
    (a, b) => b.recentCount - a.recentCount || a.meta.name.localeCompare(b.meta.name)
  );

  return (
    <SourcesDirectoryClient entries={entries} initialInterests={profile} />
  );
}

export default function SourcesPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-[#F7F4EE] px-4 sm:px-6 lg:px-8 py-12">
          <div className="mx-auto max-w-[1440px]">
            <p className="font-display text-2xl font-bold text-[#141413]">
              THE MERIDIAN
            </p>
            <p className="mt-3 font-editorial italic text-[#5C574F]">
              Loading press directory…
            </p>
          </div>
        </div>
      }
    >
      <SourcesDirectoryLoader />
    </Suspense>
  );
}
