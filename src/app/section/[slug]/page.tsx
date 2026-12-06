import type { Metadata } from 'next';
import { connection } from 'next/server';
import { Suspense } from 'react';
import { SectionPageClient } from '@/components/SectionPageClient';
import { DEFAULT_EDITION_SECTIONS, getSectionLabel } from '@/lib/sources';
import {
  loadEdition,
  loadInterestProfile,
  loadSectionStories,
} from '@/lib/storage';

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const decoded = decodeURIComponent(slug).trim().toLowerCase();
  const label = getSectionLabel(decoded);
  return {
    title: `${label} — The Meridian`,
    description: `Dedicated multi-source ${label} reporting across verified UK and international news wires.`,
  };
}

async function SectionLoader({ params }: { params: Promise<{ slug: string }> }) {
  await connection();
  const { slug } = await params;
  const decodedSlug = decodeURIComponent(slug).trim().toLowerCase();

  const [stories, edition, profile] = await Promise.all([
    loadSectionStories(decodedSlug, 60),
    loadEdition(),
    loadInterestProfile(),
  ]);

  const baseSections =
    edition?.sections && edition.sections.length > 0
      ? edition.sections.filter((s) => s.id !== 'environment')
      : DEFAULT_EDITION_SECTIONS;

  const matchedTopic = profile.topics.find((t) => t.slug === decodedSlug);
  const customLabel =
    matchedTopic?.label ??
    baseSections.find((s) => s.id === decodedSlug)?.label ??
    stories.find((s) => s.sectionLabel)?.sectionLabel;
  const label = getSectionLabel(decodedSlug, customLabel);

  const allSections = baseSections.some((s) => s.id === decodedSlug)
    ? baseSections
    : [
        ...baseSections,
        { id: decodedSlug, label, isCustom: Boolean(matchedTopic) },
      ];

  return (
    <SectionPageClient
      slug={decodedSlug}
      sectionLabel={label}
      initialStories={stories}
      allSections={allSections}
      initialUpdatedAt={edition?.updatedAt}
      initialInterests={profile}
    />
  );
}

export default function SectionPage({
  params,
}: {
  params: Promise<{ slug: string }>;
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
              Loading section desk…
            </p>
          </div>
        </div>
      }
    >
      <SectionLoader params={params} />
    </Suspense>
  );
}
