import type { Metadata } from 'next';
import { connection } from 'next/server';
import { Suspense } from 'react';
import { ArchiveExplorerClient } from '@/components/ArchiveExplorerClient';
import { DEFAULT_EDITION_SECTIONS } from '@/lib/sources';
import {
  listEditionArchive,
  loadEdition,
  loadInterestProfile,
} from '@/lib/storage';

export const metadata: Metadata = {
  title: '14-Day Archive — The Meridian',
  description:
    'Browse 14 days of Morning, Midday, and Evening Meridian editions and search all stored dispatches.',
};

async function ArchiveLoader() {
  await connection();
  const [archive, edition, profile] = await Promise.all([
    listEditionArchive(),
    loadEdition(),
    loadInterestProfile(),
  ]);

  return (
    <ArchiveExplorerClient
      archive={archive}
      sections={edition?.sections ?? DEFAULT_EDITION_SECTIONS}
      initialInterests={profile}
    />
  );
}

export default function ArchivePage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-[#F7F4EE] px-4 sm:px-6 lg:px-8 py-12">
          <div className="mx-auto max-w-[1160px]">
            <p className="font-display text-2xl font-bold text-[#141413]">
              THE MERIDIAN
            </p>
            <p className="mt-3 font-editorial italic text-[#5C574F]">
              Loading 14-day edition archive…
            </p>
          </div>
        </div>
      }
    >
      <ArchiveLoader />
    </Suspense>
  );
}
