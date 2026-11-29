import { connection } from 'next/server';
import { Suspense } from 'react';
import { StoryDeepDiveClient } from '@/components/StoryDeepDiveClient';
import {
  loadDeepDive,
  loadInterestProfile,
  loadRelatedStories,
  loadStoryById,
} from '@/lib/storage';

async function StoryDeepDiveLoader({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  await connection();
  const { id } = await params;
  const decodedId = decodeURIComponent(id);
  const [initialStory, initialArticle, initialInterests] = await Promise.all([
    loadStoryById(decodedId),
    loadDeepDive(decodedId),
    loadInterestProfile(),
  ]);

  const section = initialArticle?.section ?? initialStory?.section ?? 'world';
  const relatedStories = await loadRelatedStories(section, decodedId, 3);

  return (
    <StoryDeepDiveClient
      storyId={decodedId}
      initialStory={initialStory}
      initialArticle={initialArticle}
      relatedStories={relatedStories}
      initialInterests={initialInterests}
    />
  );
}

export default function StoryPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-[#F7F4EE] px-4 sm:px-6 lg:px-8 py-12">
          <div className="mx-auto max-w-[1160px]">
            <p className="font-display text-2xl font-bold text-[#141413]">
              THE MERIDIAN
            </p>
            <p className="mt-3 font-editorial italic text-[#5C574F]">
              Loading multi-source dispatch…
            </p>
          </div>
        </div>
      }
    >
      <StoryDeepDiveLoader params={params} />
    </Suspense>
  );
}
