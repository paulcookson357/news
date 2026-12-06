import type { Metadata } from 'next';
import { connection } from 'next/server';
import { Suspense } from 'react';
import { InterestsPageClient } from '@/components/InterestsPageClient';
import {
  loadInterestMatchedStories,
  loadInterestProfile,
} from '@/lib/storage';

export const metadata: Metadata = {
  title: 'My Curated Desk — The Meridian',
  description:
    'Your recency-weighted news interests, saved topics, and matching multi-source dispatches.',
};

async function InterestsLoader() {
  await connection();
  const profile = await loadInterestProfile(true);
  const matchedStories = await loadInterestMatchedStories(profile, 60);

  return (
    <InterestsPageClient
      initialProfile={profile}
      initialMatchedStories={matchedStories}
    />
  );
}

export default function InterestsPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-[#F7F4EE] px-4 sm:px-6 lg:px-8 py-12">
          <div className="mx-auto max-w-[1440px]">
            <p className="font-display text-2xl font-bold text-[#141413]">
              THE MERIDIAN
            </p>
            <p className="mt-3 font-editorial italic text-[#5C574F]">
              Loading your curated desk…
            </p>
          </div>
        </div>
      }
    >
      <InterestsLoader />
    </Suspense>
  );
}
