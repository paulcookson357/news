'use client';

import Link from 'next/link';
import { RefreshCw, Search, X } from 'lucide-react';
import { useMemo, useState } from 'react';
import { DEFAULT_EDITION_SECTIONS, getSectionLabel } from '@/lib/sources';
import type {
  EditionSection,
  InterestProfile,
  StorySummary,
} from '@/lib/types';
import { Footer } from './Footer';
import { InterestsProvider } from './InterestsContext';
import { LikeStoryButton } from './LikeStoryButton';
import { formatStoryTime, persistStoryForDeepDive } from './StoryCard';
import { SubPageHeader } from './SubPageHeader';

interface LatestDispatchesClientProps {
  initialStories: StorySummary[];
  initialSections: EditionSection[];
  initialUpdatedAt?: string;
  initialInterests?: InterestProfile;
}

export function LatestDispatchesClient({
  initialStories,
  initialSections,
  initialUpdatedAt,
  initialInterests,
}: LatestDispatchesClientProps) {
  const [stories, setStories] = useState<StorySummary[]>(initialStories);
  const [sections, setSections] = useState<EditionSection[]>(
    initialSections.length > 0 ? initialSections : DEFAULT_EDITION_SECTIONS
  );
  const [updatedAt, setUpdatedAt] = useState<string | undefined>(initialUpdatedAt);
  const [activeSection, setActiveSection] = useState<string>('all');
  const [selectedSource, setSelectedSource] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [visibleCount, setVisibleCount] = useState(40);
  const [isUpdating, setIsUpdating] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const visibleSections = useMemo(
    () => sections.filter((s) => s.id !== 'environment'),
    [sections]
  );

  const sourcesList = useMemo(() => {
    const names = new Set<string>();
    for (const st of stories) {
      if (st.primarySource) names.add(st.primarySource);
      st.sources.forEach((s) => names.add(s.name));
    }
    return Array.from(names).sort();
  }, [stories]);

  const effectiveSection =
    activeSection === 'all' ||
    visibleSections.some((sec) => sec.id === activeSection)
      ? activeSection
      : 'all';

  const filteredStories = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return stories.filter((story) => {
      if (story.section === 'environment') return false;
      if (effectiveSection !== 'all' && story.section !== effectiveSection) {
        return false;
      }
      if (
        selectedSource !== 'all' &&
        story.primarySource !== selectedSource &&
        !story.sources.some((src) => src.name === selectedSource)
      ) {
        return false;
      }
      if (!q) return true;
      return (
        story.title.toLowerCase().includes(q) ||
        story.primarySource.toLowerCase().includes(q) ||
        story.sources.some((src) => src.name.toLowerCase().includes(q))
      );
    });
  }, [stories, effectiveSection, selectedSource, searchQuery]);

  const shownStories = filteredStories.slice(0, visibleCount);
  const hasMore = shownStories.length < filteredStories.length;

  const handleRefresh = async () => {
    setIsUpdating(true);
    setError(null);
    try {
      const updateRes = await fetch('/api/news/update', {
        method: 'POST',
        cache: 'no-store',
      });
      if (!updateRes.ok) {
        throw new Error('Unable to poll live news sources right now.');
      }

      const dispatchesRes = await fetch('/api/news/dispatches', {
        cache: 'no-store',
      });
      if (!dispatchesRes.ok) {
        throw new Error('Updated edition, but failed to reload dispatches list.');
      }
      const data = (await dispatchesRes.json()) as {
        stories?: StorySummary[];
        sections?: EditionSection[];
        updatedAt?: string;
      };
      if (Array.isArray(data.stories)) {
        setStories(data.stories);
      }
      if (Array.isArray(data.sections) && data.sections.length > 0) {
        setSections(data.sections);
      }
      if (data.updatedAt) {
        setUpdatedAt(data.updatedAt);
      }
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Network error while updating dispatches.'
      );
    } finally {
      setIsUpdating(false);
    }
  };

  return (
    <InterestsProvider initialProfile={initialInterests}>
      <div className="min-h-screen flex flex-col bg-[#F7F4EE]">
        <SubPageHeader
          activePath="/dispatches"
          rightAction={
            <button
              type="button"
              onClick={() => void handleRefresh()}
              disabled={isUpdating}
              className="inline-flex cursor-pointer items-center gap-1.5 border border-[#141413] bg-[#141413] px-3 py-1.5 font-ui text-[11px] font-semibold uppercase tracking-[0.1em] text-[#F7F4EE] hover:bg-[#8B1E24] hover:border-[#8B1E24] transition-colors disabled:cursor-wait disabled:opacity-60"
            >
              <RefreshCw
                className={`h-3.5 w-3.5 ${isUpdating ? 'animate-spin' : ''}`}
              />
              <span>{isUpdating ? 'Polling Wires…' : 'Update News'}</span>
            </button>
          }
        />

        <main className="mx-auto w-full max-w-[1160px] flex-1 px-4 sm:px-6 lg:px-8 py-6">
          {/* Double-Rule Page Header */}
          <div className="border-b-[3px] border-double border-[#2C2925] pb-5">
            <p className="font-ui text-[11px] font-bold uppercase tracking-[0.14em] text-[#8B1E24]">
              Wire Desk · Chronological Headline Feed
            </p>
            <h1 className="mt-2 font-display text-3xl sm:text-4xl lg:text-[2.75rem] font-bold leading-[1.1] tracking-[-0.015em] text-[#141413]">
              Latest Dispatches
            </h1>
            <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2 font-editorial italic text-base text-[#5C574F]">
              <p>
                Ordered strictly from latest to oldest across verified UK &amp;
                international wires
              </p>
              <div className="font-ui not-italic text-[11px] uppercase tracking-[0.08em] text-[#5C574F] flex items-center gap-2">
                <span>
                  {filteredStories.length}{' '}
                  {filteredStories.length === 1 ? 'headline' : 'headlines'}
                </span>
                {updatedAt && (
                  <>
                    <span className="text-[#D4CCC0]">|</span>
                    <span>Updated {formatStoryTime(updatedAt)}</span>
                  </>
                )}
              </div>
            </div>
          </div>

          {/* Section Filters, Source Select & Inline Search */}
          <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-2.5 lg:gap-3 py-2.5 border-b border-[#141413]">
            <nav
              aria-label="Filter dispatches by section"
              className="flex items-center gap-1 sm:gap-1.5 overflow-x-auto min-w-0 lg:flex-1 pb-1 lg:pb-0"
            >
              <button
                type="button"
                onClick={() => {
                  setActiveSection('all');
                  setVisibleCount(40);
                }}
                className={`shrink-0 cursor-pointer px-2.5 py-1 font-ui text-[11px] sm:text-xs uppercase tracking-[0.1em] transition-colors ${
                  effectiveSection === 'all'
                    ? 'bg-[#141413] text-[#F7F4EE] font-semibold'
                    : 'text-[#5C574F] hover:text-[#141413] hover:bg-[#EFEAE0]'
                }`}
              >
                All Wires
              </button>

              {visibleSections.map((sec) => {
                const isActive = effectiveSection === sec.id;
                return (
                  <button
                    key={sec.id}
                    type="button"
                    onClick={() => {
                      setActiveSection(sec.id);
                      setVisibleCount(40);
                    }}
                    className={`shrink-0 cursor-pointer px-2.5 py-1 font-ui text-[11px] sm:text-xs uppercase tracking-[0.1em] transition-colors ${
                      isActive
                        ? 'bg-[#141413] text-[#F7F4EE] font-semibold'
                        : 'text-[#5C574F] hover:text-[#141413] hover:bg-[#EFEAE0]'
                    }`}
                  >
                    {getSectionLabel(sec.id, sec.label)}
                  </button>
                );
              })}
            </nav>

            <div className="flex items-center gap-2 w-full lg:w-auto lg:shrink-0 min-w-0">
              <select
                aria-label="Filter dispatches by publisher"
                value={selectedSource}
                onChange={(e) => {
                  setSelectedSource(e.target.value);
                  setVisibleCount(40);
                }}
                className="border border-[#D4CCC0] bg-[#EFEAE0]/70 py-1 px-2 font-ui text-xs text-[#141413] focus:border-[#141413] focus:outline-none max-w-[150px]"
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
                  id="dispatches-filter"
                  name="dispatchesFilter"
                  type="text"
                  value={searchQuery}
                  onChange={(e) => {
                    setSearchQuery(e.target.value);
                    setVisibleCount(40);
                  }}
                  placeholder="Search dispatches…"
                  aria-label="Filter latest dispatches"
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

          {error && (
            <div
              role="status"
              className="mt-3 px-3 py-2 border border-[#8B1E24]/40 bg-[#8B1E24]/5 font-ui text-xs text-[#8B1E24]"
            >
              {error}
            </div>
          )}

          {/* Chronological Headlines List */}
          {shownStories.length === 0 ? (
            <div className="my-8 border border-[#D4CCC0] bg-[#EFEAE0]/50 p-8 text-center">
              <h2 className="font-display text-2xl font-bold text-[#141413]">
                No matching dispatches
              </h2>
              <p className="mt-2 font-editorial text-base text-[#5C574F]">
                Try clearing the section filter, publisher filter, or search
                query to inspect all latest headlines.
              </p>
            </div>
          ) : (
            <section aria-label="Latest Dispatches Headlines">
              <div className="divide-y divide-[#D4CCC0]">
                {shownStories.map((story) => {
                  const sourceNames =
                    story.sources.length > 0
                      ? story.sources.map((s) => s.name)
                      : [story.primarySource];

                  return (
                    <article
                      key={story.id}
                      className="py-3.5 sm:py-4 flex flex-col sm:flex-row sm:items-baseline gap-1 sm:gap-5"
                    >
                      <div className="sm:w-48 shrink-0">
                        <time
                          dateTime={story.publishedAt}
                          className="font-ui text-[11px] font-medium uppercase tracking-[0.06em] text-[#5C574F]"
                        >
                          {formatStoryTime(story.publishedAt)}
                        </time>
                      </div>

                      <div className="min-w-0 flex-1">
                        <div className="font-ui text-[10px] uppercase tracking-[0.12em] flex flex-wrap items-center gap-x-2 gap-y-0.5">
                          <Link
                            href={`/section/${encodeURIComponent(story.section)}`}
                            className="font-bold text-[#8B1E24] hover:underline"
                          >
                            {getSectionLabel(story.section, story.sectionLabel)}
                          </Link>
                          <span className="text-[#D4CCC0]">·</span>
                          <span className="font-medium text-[#1D3557]">
                            {sourceNames.join(' · ')}
                          </span>
                        </div>

                        <h2 className="mt-1 font-display text-lg sm:text-xl font-bold leading-snug text-[#141413]">
                          <Link
                            href={`/story/${encodeURIComponent(story.id)}`}
                            onClick={() => persistStoryForDeepDive(story)}
                            className="hover:text-[#8B1E24] transition-colors"
                          >
                            {story.title}
                          </Link>
                          <LikeStoryButton story={story} size="sm" />
                        </h2>
                      </div>
                    </article>
                  );
                })}
              </div>

              {hasMore && (
                <div className="mt-8 text-center">
                  <button
                    type="button"
                    onClick={() => setVisibleCount((prev) => prev + 40)}
                    className="cursor-pointer border border-[#141413] bg-[#EFEAE0] px-5 py-2.5 font-ui text-xs font-semibold uppercase tracking-[0.12em] text-[#141413] hover:bg-[#141413] hover:text-[#F7F4EE] transition-colors"
                  >
                    Load More Headlines (
                    {filteredStories.length - shownStories.length} remaining)
                  </button>
                </div>
              )}
            </section>
          )}
        </main>

        <Footer />
      </div>
    </InterestsProvider>
  );
}
