'use client';

import Link from 'next/link';
import { ArrowRight, Globe2 } from 'lucide-react';
import { useState } from 'react';
import type { InterestProfile, SourceMeta, StorySummary } from '@/lib/types';
import { Footer } from './Footer';
import { InterestsProvider } from './InterestsContext';
import { StoryCard } from './StoryCard';
import { SubPageHeader } from './SubPageHeader';

export interface SourceDirectoryEntry {
  domain: string;
  meta: SourceMeta;
  recentCount: number;
}

interface SourcesDirectoryClientProps {
  entries: SourceDirectoryEntry[];
  selectedSource?: {
    domain: string;
    meta: SourceMeta;
  };
  sourceStories?: StorySummary[];
  initialInterests?: InterestProfile;
}

export function SourcesDirectoryClient({
  entries,
  selectedSource,
  sourceStories = [],
  initialInterests,
}: SourcesDirectoryClientProps) {
  const [visibleCount, setVisibleCount] = useState(24);
  const [regionFilter, setRegionFilter] = useState('all');

  if (selectedSource) {
    const shownStories = sourceStories.slice(0, visibleCount);
    const hasMore = shownStories.length < sourceStories.length;

    return (
      <InterestsProvider initialProfile={initialInterests}>
        <div className="min-h-screen flex flex-col bg-[#F7F4EE]">
          <SubPageHeader activePath="/sources" />

          <main className="mx-auto w-full max-w-[1440px] flex-1 px-4 sm:px-6 lg:px-8 py-6">
            <div className="mb-4">
              <Link
                href="/sources"
                className="font-ui text-xs font-semibold uppercase tracking-[0.1em] text-[#8B1E24] hover:underline"
              >
                ← All Press Directory Sources
              </Link>
            </div>

            <div className="border-b-[3px] border-double border-[#2C2925] pb-5 mb-6 flex flex-wrap items-end justify-between gap-4">
              <div>
                <p className="font-ui text-[11px] font-bold uppercase tracking-[0.14em] text-[#8B1E24]">
                  {selectedSource.meta.type} · {selectedSource.meta.region}
                </p>
                <h1 className="mt-1 font-display text-3xl sm:text-4xl lg:text-[2.75rem] font-bold tracking-tight text-[#141413]">
                  {selectedSource.meta.name}
                </h1>
                <p className="mt-1.5 font-ui text-xs uppercase tracking-[0.1em] text-[#5C574F]">
                  {selectedSource.domain}
                </p>
              </div>
              <span className="font-ui text-xs uppercase tracking-[0.12em] text-[#5C574F]">
                {sourceStories.length} recent{' '}
                {sourceStories.length === 1 ? 'dispatch' : 'dispatches'}
              </span>
            </div>

            {shownStories.length === 0 ? (
              <div className="my-8 border border-[#D4CCC0] bg-[#EFEAE0]/50 p-8 text-center">
                <h2 className="font-display text-2xl font-bold text-[#141413]">
                  No recent stored dispatches from {selectedSource.meta.name}
                </h2>
                <p className="mt-2 font-editorial text-base text-[#5C574F]">
                  Stories appear here whenever this wire publishes headlines into
                  recent editions.
                </p>
              </div>
            ) : (
              <>
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                  {shownStories.map((story) => (
                    <div
                      key={story.id}
                      className="border-t border-[#D4CCC0] pt-4 flex"
                    >
                      <StoryCard story={story} variant="standard" />
                    </div>
                  ))}
                </div>

                {hasMore && (
                  <div className="mt-8 text-center">
                    <button
                      type="button"
                      onClick={() => setVisibleCount((prev) => prev + 24)}
                      className="cursor-pointer border border-[#141413] bg-[#EFEAE0] px-5 py-2.5 font-ui text-xs font-semibold uppercase tracking-[0.12em] text-[#141413] hover:bg-[#141413] hover:text-[#F7F4EE] transition-colors"
                    >
                      Load More ({sourceStories.length - shownStories.length}{' '}
                      remaining)
                    </button>
                  </div>
                )}
              </>
            )}
          </main>

          <Footer />
        </div>
      </InterestsProvider>
    );
  }

  const regions = ['all', 'United Kingdom', 'Europe', 'United States', 'International', 'Asia-Pacific'];
  const filteredEntries = entries.filter((entry) => {
    if (regionFilter === 'all') return true;
    const reg = entry.meta.region.toLowerCase();
    if (regionFilter === 'Asia-Pacific') {
      return (
        reg.includes('asia') ||
        reg.includes('pacific') ||
        reg.includes('singapore') ||
        reg.includes('australia') ||
        reg.includes('new zealand')
      );
    }
    if (regionFilter === 'Europe') {
      return (
        reg.includes('europe') ||
        reg.includes('ireland') ||
        reg.includes('germany') ||
        reg.includes('france')
      );
    }
    return reg.includes(regionFilter.toLowerCase());
  });

  return (
    <InterestsProvider initialProfile={initialInterests}>
      <div className="min-h-screen flex flex-col bg-[#F7F4EE]">
        <SubPageHeader activePath="/sources" />

        <main className="mx-auto w-full max-w-[1440px] flex-1 px-4 sm:px-6 lg:px-8 py-6">
          <div className="border-b-[3px] border-double border-[#2C2925] pb-5">
            <p className="font-ui text-[11px] font-bold uppercase tracking-[0.14em] text-[#8B1E24]">
              Verified Press Directory · Public Broadcasters &amp; Wires
            </p>
            <h1 className="mt-1 font-display text-3xl sm:text-4xl lg:text-[2.75rem] font-bold tracking-tight text-[#141413]">
              Active Reputable Sources
            </h1>
            <p className="mt-2 font-editorial italic text-base text-[#5C574F]">
              Every dispatch in The Meridian originates from non-paywalled
              public broadcasters, wire agencies, and broadsheets vetted below.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-1.5 py-3 border-b border-[#141413]">
            {regions.map((region) => (
              <button
                key={region}
                type="button"
                onClick={() => setRegionFilter(region)}
                className={`cursor-pointer px-2.5 py-1 font-ui text-[11px] uppercase tracking-[0.1em] transition-colors ${
                  regionFilter === region
                    ? 'bg-[#141413] text-[#F7F4EE] font-semibold'
                    : 'text-[#5C574F] hover:text-[#141413] hover:bg-[#EFEAE0]'
                }`}
              >
                {region === 'all' ? 'All Regions' : region}
              </button>
            ))}
          </div>

          <div className="mt-6 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
            {filteredEntries.map((entry) => (
              <Link
                key={entry.domain}
                href={`/sources/${encodeURIComponent(entry.domain)}`}
                className="group border border-[#D4CCC0] bg-[#EFEAE0]/45 p-5 flex flex-col justify-between transition-colors hover:border-[#141413] hover:bg-[#EFEAE0]"
              >
                <div>
                  <div className="flex items-center justify-between gap-2 font-ui text-[10px] uppercase tracking-[0.1em]">
                    <span className="font-bold text-[#8B1E24]">
                      {entry.meta.type}
                    </span>
                    <span className="text-[#5C574F]">{entry.meta.region}</span>
                  </div>
                  <h2 className="mt-2 font-display text-2xl font-bold text-[#141413] group-hover:text-[#8B1E24] transition-colors">
                    {entry.meta.name}
                  </h2>
                  <p className="mt-1 inline-flex items-center gap-1 font-ui text-xs text-[#5C574F]">
                    <Globe2 className="h-3 w-3" />
                    <span>{entry.domain}</span>
                  </p>
                </div>

                <div className="mt-4 pt-3 border-t border-[#D4CCC0] flex items-center justify-between font-ui text-[11px] uppercase tracking-[0.08em]">
                  <span className="font-semibold text-[#1D3557]">
                    {entry.recentCount} recent{' '}
                    {entry.recentCount === 1 ? 'story' : 'stories'}
                  </span>
                  <span className="inline-flex items-center gap-1 font-semibold text-[#141413] group-hover:text-[#8B1E24]">
                    <span>Browse Wire</span>
                    <ArrowRight className="h-3 w-3" />
                  </span>
                </div>
              </Link>
            ))}
          </div>
        </main>

        <Footer />
      </div>
    </InterestsProvider>
  );
}
