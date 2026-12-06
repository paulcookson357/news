'use client';

import Link from 'next/link';
import { RefreshCw, Search, ThumbsUp, X } from 'lucide-react';
import { useMemo, useState } from 'react';
import { getSectionLabel } from '@/lib/sources';
import type {
  EditionSection,
  InterestProfile,
  StorySummary,
} from '@/lib/types';
import { Footer } from './Footer';
import { InterestsProvider } from './InterestsContext';
import { StoryCard } from './StoryCard';
import { SubPageHeader } from './SubPageHeader';

interface SectionPageClientProps {
  slug: string;
  sectionLabel: string;
  initialStories: StorySummary[];
  allSections: EditionSection[];
  initialUpdatedAt?: string;
  initialInterests?: InterestProfile;
}

function chunkIntoThree<T>(items: T[]): T[][] {
  const rows: T[][] = [];
  for (let i = 0; i < items.length; i += 3) {
    rows.push(items.slice(i, i + 3));
  }
  return rows;
}

export function SectionPageClient({
  slug,
  sectionLabel,
  initialStories,
  allSections,
  initialInterests,
}: SectionPageClientProps) {
  const [stories, setStories] = useState<StorySummary[]>(initialStories);
  const [selectedSource, setSelectedSource] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [visibleCount, setVisibleCount] = useState(24);
  const [isUpdating, setIsUpdating] = useState(false);

  const sourcesList = useMemo(() => {
    const names = new Set<string>();
    for (const st of stories) {
      if (st.primarySource) names.add(st.primarySource);
      st.sources.forEach((s) => names.add(s.name));
    }
    return Array.from(names).sort();
  }, [stories]);

  const filteredStories = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return stories.filter((s) => {
      if (
        selectedSource !== 'all' &&
        s.primarySource !== selectedSource &&
        !s.sources.some((src) => src.name === selectedSource)
      ) {
        return false;
      }
      if (!q) return true;
      return (
        s.title.toLowerCase().includes(q) ||
        s.summary.toLowerCase().includes(q) ||
        s.sources.some((src) => src.name.toLowerCase().includes(q))
      );
    });
  }, [stories, selectedSource, searchQuery]);

  const isUnfiltered = selectedSource === 'all' && searchQuery.trim().length === 0;
  const shownStories = filteredStories.slice(0, visibleCount);
  const hasMore = shownStories.length < filteredStories.length;

  const handleRefresh = async () => {
    setIsUpdating(true);
    try {
      const res = await fetch('/api/news/update', {
        method: 'POST',
        cache: 'no-store',
      });
      if (res.ok) {
        const data = (await res.json()) as {
          edition?: { stories?: StorySummary[] };
        };
        const updated = (data.edition?.stories ?? []).filter(
          (s) => s.section === slug || s.matchedTopic?.slug === slug
        );
        if (updated.length > 0) {
          setStories(updated);
        }
      }
    } finally {
      setIsUpdating(false);
    }
  };

  return (
    <InterestsProvider initialProfile={initialInterests}>
      <div className="min-h-screen flex flex-col bg-[#F7F4EE]">
        <SubPageHeader
          activePath={`/section/${slug}`}
          rightAction={
            <button
              type="button"
              onClick={() => void handleRefresh()}
              disabled={isUpdating}
              className="inline-flex cursor-pointer items-center gap-1.5 border border-[#141413] bg-[#141413] px-3 py-1.5 font-ui text-[11px] font-semibold uppercase tracking-[0.1em] text-[#F7F4EE] hover:bg-[#8B1E24] hover:border-[#8B1E24] transition-colors disabled:opacity-60"
            >
              <RefreshCw
                className={`h-3.5 w-3.5 ${isUpdating ? 'animate-spin' : ''}`}
              />
              <span>{isUpdating ? 'Polling…' : 'Update News'}</span>
            </button>
          }
        />

        <main className="mx-auto w-full max-w-[1440px] flex-1 px-4 sm:px-6 lg:px-8 py-6">
          {/* Desk Navigation Strip */}
          <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-2.5 lg:gap-3 pb-3 border-b border-[#141413]">
            <nav
              aria-label="Broadsheet desks"
              className="flex items-center gap-1 sm:gap-1.5 overflow-x-auto min-w-0 lg:flex-1 pb-1 lg:pb-0"
            >
              <Link
                href="/"
                className="shrink-0 px-2.5 py-1 font-ui text-[11px] sm:text-xs uppercase tracking-[0.1em] text-[#5C574F] hover:text-[#141413] hover:bg-[#EFEAE0]"
              >
                Front Page
              </Link>
              {allSections.map((sec) => {
                const isActive = sec.id === slug;
                return (
                  <Link
                    key={sec.id}
                    href={`/section/${encodeURIComponent(sec.id)}`}
                    className={`shrink-0 inline-flex items-center gap-1.5 px-2.5 py-1 font-ui text-[11px] sm:text-xs uppercase tracking-[0.1em] transition-colors ${
                      isActive
                        ? 'bg-[#141413] text-[#F7F4EE] font-semibold'
                        : sec.isCustom
                          ? 'text-[#8B1E24] font-semibold hover:bg-[#EFEAE0]'
                          : 'text-[#5C574F] hover:text-[#141413] hover:bg-[#EFEAE0]'
                    }`}
                  >
                    {sec.isCustom && (
                      <ThumbsUp
                        className={`h-3 w-3 shrink-0 ${
                          isActive ? 'text-[#F7F4EE]' : 'text-[#8B1E24]'
                        }`}
                        fill="currentColor"
                      />
                    )}
                    <span>{getSectionLabel(sec.id, sec.label)}</span>
                  </Link>
                );
              })}
            </nav>

            <div className="flex items-center gap-2 w-full lg:w-auto lg:shrink-0 min-w-0">
              <select
                aria-label="Filter section by source"
                value={selectedSource}
                onChange={(e) => {
                  setSelectedSource(e.target.value);
                  setVisibleCount(24);
                }}
                className="border border-[#D4CCC0] bg-[#EFEAE0]/70 py-1 px-2 font-ui text-xs text-[#141413] focus:border-[#141413] focus:outline-none max-w-[160px]"
              >
                <option value="all">All Sources</option>
                {sourcesList.map((name) => (
                  <option key={name} value={name}>
                    {name}
                  </option>
                ))}
              </select>

              <div className="relative flex-1 min-w-0 lg:flex-none lg:w-56">
                <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#5C574F]" />
                <input
                  id="section-filter"
                  name="sectionFilter"
                  type="text"
                  value={searchQuery}
                  onChange={(e) => {
                    setSearchQuery(e.target.value);
                    setVisibleCount(24);
                  }}
                  placeholder={`Search ${sectionLabel}…`}
                  aria-label={`Search ${sectionLabel} stories`}
                  className="w-full border border-[#D4CCC0] bg-[#EFEAE0]/60 py-1 pl-8 pr-7 font-ui text-xs text-[#141413] placeholder:text-[#5C574F]/80 focus:border-[#141413] focus:bg-[#F7F4EE] focus:outline-none"
                />
                {searchQuery && (
                  <button
                    type="button"
                    onClick={() => setSearchQuery('')}
                    aria-label="Clear filter"
                    className="absolute right-2 top-1/2 -translate-y-1/2 text-[#5C574F] hover:text-[#141413]"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                )}
              </div>
            </div>
          </div>

          {/* Section Title Header */}
          <div className="mt-5 border-b-[3px] border-double border-[#2C2925] pb-4 mb-6 flex flex-wrap items-baseline justify-between gap-2">
            <div>
              <p className="font-ui text-[11px] font-bold uppercase tracking-[0.14em] text-[#8B1E24]">
                Dedicated Desk · Multi-Source Reporting
              </p>
              <h1 className="mt-1 font-display text-3xl sm:text-4xl lg:text-[2.75rem] font-bold tracking-tight text-[#141413]">
                {sectionLabel}
              </h1>
            </div>
            <span className="font-ui text-xs uppercase tracking-[0.12em] text-[#5C574F]">
              {filteredStories.length}{' '}
              {filteredStories.length === 1 ? 'dispatch' : 'dispatches'}
            </span>
          </div>

          {shownStories.length === 0 ? (
            <div className="my-8 border border-[#D4CCC0] bg-[#EFEAE0]/50 p-8 text-center">
              <h2 className="font-display text-2xl font-bold text-[#141413]">
                No matching dispatches in {sectionLabel}
              </h2>
              <p className="mt-2 font-editorial text-base text-[#5C574F]">
                Try clearing your filters or click Update News to poll the
                latest wires.
              </p>
            </div>
          ) : (
            <>
              {isUnfiltered && shownStories.length > 0 && (
                <div className="mb-6 pb-6 border-b border-[#D4CCC0]">
                  {shownStories.length >= 2 ? (
                    <div className="grid grid-cols-1 lg:grid-cols-12 divide-y lg:divide-y-0 lg:divide-x divide-[#D4CCC0]">
                      <div className="lg:col-span-8 lg:pr-6 pb-6 lg:pb-0">
                        <StoryCard
                          story={shownStories[0]}
                          variant="lead"
                          showImage
                        />
                      </div>
                      <div className="lg:col-span-4 lg:pl-6 pt-6 lg:pt-0 flex flex-col divide-y divide-[#D4CCC0]">
                        {shownStories.slice(1, 4).map((story, idx) => (
                          <div
                            key={story.id}
                            className="py-4 first:pt-0 last:pb-0"
                          >
                            <StoryCard
                              story={story}
                              variant={idx === 0 ? 'featured' : 'standard'}
                            />
                          </div>
                        ))}
                      </div>
                    </div>
                  ) : (
                    <StoryCard
                      story={shownStories[0]}
                      variant="lead"
                      showImage
                    />
                  )}
                </div>
              )}

              <div className="divide-y divide-[#D4CCC0]">
                {chunkIntoThree(
                  isUnfiltered
                    ? shownStories.slice(Math.min(shownStories.length, 4))
                    : shownStories
                ).map((row, rowIdx) => (
                  <div
                    key={rowIdx}
                    className={`py-5 first:pt-0 last:pb-0 grid grid-cols-1 ${
                      row.length === 1
                        ? ''
                        : row.length === 2
                          ? 'md:grid-cols-2 divide-y md:divide-y-0 md:divide-x divide-[#D4CCC0]'
                          : 'md:grid-cols-3 divide-y md:divide-y-0 md:divide-x divide-[#D4CCC0]'
                    }`}
                  >
                    {row.map((story, colIdx) => (
                      <div
                        key={story.id}
                        className={`flex py-4 first:pt-0 last:pb-0 md:py-0 ${
                          row.length === 1
                            ? ''
                            : row.length === 2
                              ? colIdx === 0
                                ? 'md:pr-6'
                                : 'md:pl-6'
                              : colIdx === 0
                                ? 'md:pr-6'
                                : colIdx === 1
                                  ? 'md:px-6'
                                  : 'md:pl-6'
                        }`}
                      >
                        <StoryCard story={story} variant="standard" />
                      </div>
                    ))}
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
                    Load More {sectionLabel} Dispatches (
                    {filteredStories.length - shownStories.length} remaining)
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
