import type { Metadata } from 'next';
import { connection } from 'next/server';
import { Suspense } from 'react';
import { LatestDispatchesClient } from '@/components/LatestDispatchesClient';
import { fetchLatestEdition } from '@/lib/aggregator';
import { DEFAULT_EDITION_SECTIONS } from '@/lib/sources';
import {
  loadEdition,
  loadInterestProfile,
  loadLatestDispatches,
} from '@/lib/storage';

export const metadata: Metadata = {
  title: 'Latest Dispatches — The Meridian',
  description:
    'Chronological headline feed across verified UK and international news wires, ordered from latest to oldest.',
};

async function LatestDispatchesLoader() {
  await connection();
  const [loadedStories, edition, initialInterests] = await Promise.all([
    loadLatestDispatches(100),
    loadEdition(),
    loadInterestProfile(),
  ]);

  let stories = loadedStories;
  let activeEdition = edition;

  if (stories.length === 0) {
    const result = await fetchLatestEdition();
    activeEdition = result.edition;
    stories = await loadLatestDispatches(100);
  }

  return (
    <LatestDispatchesClient
      initialStories={stories}
      initialSections={activeEdition?.sections ?? DEFAULT_EDITION_SECTIONS}
      initialUpdatedAt={activeEdition?.updatedAt}
      initialInterests={initialInterests}
    />
  );
}

export default function DispatchesPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-[#F7F4EE] px-4 sm:px-6 lg:px-8 py-12">
          <div className="mx-auto max-w-[1160px]">
            <p className="font-display text-2xl font-bold text-[#141413]">
              THE MERIDIAN
            </p>
            <p className="mt-3 font-editorial italic text-[#5C574F]">
              Loading latest dispatches…
            </p>
          </div>
        </div>
      }
    >
      <LatestDispatchesLoader />
    </Suspense>
  );
}
