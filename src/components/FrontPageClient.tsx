'use client';

import Link from 'next/link';
import { ArrowRight } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { DEFAULT_EDITION_SECTIONS, getSectionLabel } from '@/lib/sources';
import type {
  Edition,
  EditionArchiveItem,
  EditionSection,
  InterestProfile,
  NewsSection,
  StorySummary,
  UpdateStats,
} from '@/lib/types';
import { Footer } from './Footer';
import { InterestsProvider } from './InterestsContext';
import { Masthead } from './Masthead';
import { StoryCard } from './StoryCard';

interface FrontPageClientProps {
  initialEdition: Edition;
  initialArchive?: EditionArchiveItem[];
  initialInterests?: InterestProfile;
}

const EDITION_STORAGE_KEY = 'meridian_edition_v2';

function chunkIntoThree<T>(items: T[]): T[][] {
  const rows: T[][] = [];
  for (let i = 0; i < items.length; i += 3) {
    rows.push(items.slice(i, i + 3));
  }
  return rows;
}

function SectionFolioGrid({ items }: { items: StorySummary[] }) {
  if (items.length >= 5) {
    const extraRow = items.length >= 8 ? items.slice(5, 8) : [];
    return (
      <>
        <div className="grid grid-cols-1 lg:grid-cols-12 lg:divide-x divide-[#D4CCC0]">
          <div className="lg:col-span-5 lg:pr-6 pb-5 lg:pb-0 border-b lg:border-b-0 border-[#D4CCC0] flex">
            <StoryCard story={items[0]} variant="featured" showImage />
          </div>
          <div className="lg:col-span-7 lg:pl-6 pt-5 lg:pt-0 grid grid-cols-1 sm:grid-cols-2 sm:divide-x divide-[#D4CCC0]">
            <div className="sm:pr-5 flex flex-col divide-y divide-[#D4CCC0]">
              {items.slice(1, 3).map((story) => (
                <div
                  key={story.id}
                  className="flex flex-1 py-4 first:pt-0 last:pb-0"
                >
                  <StoryCard story={story} variant="standard" />
                </div>
              ))}
            </div>
            <div className="sm:pl-5 pt-4 sm:pt-0 border-t sm:border-t-0 border-[#D4CCC0] flex flex-col divide-y divide-[#D4CCC0]">
              {items.slice(3, 5).map((story) => (
                <div
                  key={story.id}
                  className="flex flex-1 py-4 first:pt-0 last:pb-0"
                >
                  <StoryCard story={story} variant="standard" />
                </div>
              ))}
            </div>
          </div>
        </div>

        {extraRow.length === 3 && (
          <div className="mt-5 pt-5 border-t border-[#D4CCC0] grid grid-cols-1 md:grid-cols-3 divide-y md:divide-y-0 md:divide-x divide-[#D4CCC0]">
            {extraRow.map((story, colIdx) => (
              <div
                key={story.id}
                className={`flex py-4 first:pt-0 last:pb-0 md:py-0 ${
                  colIdx === 0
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
        )}
      </>
    );
  }

  if (items.length === 3 || items.length === 4) {
    return (
      <div className="grid grid-cols-1 lg:grid-cols-12 lg:divide-x divide-[#D4CCC0]">
        <div className="lg:col-span-6 lg:pr-6 pb-5 lg:pb-0 border-b lg:border-b-0 border-[#D4CCC0] flex">
          <StoryCard story={items[0]} variant="featured" showImage />
        </div>
        <div className="lg:col-span-6 lg:pl-6 pt-5 lg:pt-0 flex flex-col divide-y divide-[#D4CCC0]">
          {items.slice(1).map((story) => (
            <div key={story.id} className="py-3.5 first:pt-0 last:pb-0">
              <StoryCard
                story={story}
                variant={items.length === 4 ? 'brief' : 'standard'}
              />
            </div>
          ))}
        </div>
      </div>
    );
  }

  if (items.length === 2) {
    return (
      <div className="grid grid-cols-1 md:grid-cols-2 divide-y md:divide-y-0 md:divide-x divide-[#D4CCC0]">
        {items.map((story, idx) => (
          <div
            key={story.id}
            className={
              idx === 0
                ? 'flex pb-4 md:pb-0 md:pr-6'
                : 'flex pt-4 md:pt-0 md:pl-6'
            }
          >
            <StoryCard story={story} variant="standard" />
          </div>
        ))}
      </div>
    );
  }

  if (items.length === 1) {
    return <StoryCard story={items[0]} variant="featured" />;
  }

  return null;
}

export function FrontPageClient({
  initialEdition,
  initialArchive = [],
  initialInterests,
}: FrontPageClientProps) {
  const [edition, setEdition] = useState<Edition>(initialEdition);
  const [archive, setArchive] = useState<EditionArchiveItem[]>(initialArchive);
  const [activeSection, setActiveSection] = useState<NewsSection>('front');
  const [searchQuery, setSearchQuery] = useState('');
  const [isUpdating, setIsUpdating] = useState(false);
  const [isLoadingEdition, setIsLoadingEdition] = useState(false);
  const [updateStats, setUpdateStats] = useState<UpdateStats | null>(null);
  const [updateError, setUpdateError] = useState<string | null>(null);
  const [archiveSearchResults, setArchiveSearchResults] = useState<
    StorySummary[]
  >([]);
  const [isSearchingArchive, setIsSearchingArchive] = useState(false);

  const trimmedSearch = searchQuery.trim();

  useEffect(() => {
    if (trimmedSearch.length < 2) return;
    let active = true;
    const controller = new AbortController();
    const timer = window.setTimeout(async () => {
      setIsSearchingArchive(true);
      try {
        const res = await fetch(
          `/api/news/search?q=${encodeURIComponent(trimmedSearch)}`,
          { signal: controller.signal, cache: 'no-store' }
        );
        if (!res.ok) return;
        const data = (await res.json()) as { stories?: StorySummary[] };
        if (active && Array.isArray(data.stories)) {
          setArchiveSearchResults(data.stories);
        }
      } catch {
        // Ignore aborted or transient errors while typing
      } finally {
        if (active) setIsSearchingArchive(false);
      }
    }, 300);

    return () => {
      active = false;
      window.clearTimeout(timer);
      controller.abort();
    };
  }, [trimmedSearch]);

  const latestArchiveId = archive[0]?.id;
  const isViewingArchive =
    Boolean(latestArchiveId) &&
    Boolean(edition.id) &&
    edition.id !== latestArchiveId;

  useEffect(() => {
    try {
      if (!isViewingArchive) {
        window.localStorage.setItem(
          EDITION_STORAGE_KEY,
          JSON.stringify(edition)
        );
      }
    } catch {
      // Ignore storage errors
    }
  }, [edition, isViewingArchive]);

  const handleSelectEdition = async (targetEditionId: string) => {
    setIsLoadingEdition(true);
    setUpdateError(null);
    setUpdateStats(null);
    try {
      const res = await fetch(
        `/api/news/edition?id=${encodeURIComponent(targetEditionId)}`,
        { cache: 'no-store' }
      );
      if (!res.ok) {
        throw new Error('Unable to load the requested edition.');
      }
      const data = (await res.json()) as {
        edition: Edition;
        archive?: EditionArchiveItem[];
      };
      setEdition(data.edition);
      if (Array.isArray(data.archive)) {
        setArchive(data.archive);
      }
      const nextLatest = data.archive?.[0]?.id ?? latestArchiveId;
      const isLatest = !nextLatest || data.edition.id === nextLatest;
      window.history.replaceState(
        null,
        '',
        isLatest
          ? '/'
          : `/?edition=${encodeURIComponent(data.edition.id ?? targetEditionId)}`
      );
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } catch (err) {
      setUpdateError(
        err instanceof Error ? err.message : 'Unable to load archive edition.'
      );
    } finally {
      setIsLoadingEdition(false);
    }
  };

  const handleReturnToLatest = async () => {
    if (latestArchiveId) {
      await handleSelectEdition(latestArchiveId);
      return;
    }
    setIsLoadingEdition(true);
    setUpdateError(null);
    try {
      const res = await fetch('/api/news/edition', { cache: 'no-store' });
      if (!res.ok) throw new Error('Unable to return to the latest edition.');
      const data = (await res.json()) as {
        edition: Edition;
        archive?: EditionArchiveItem[];
      };
      setEdition(data.edition);
      if (Array.isArray(data.archive)) setArchive(data.archive);
      window.history.replaceState(null, '', '/');
    } catch (err) {
      setUpdateError(
        err instanceof Error ? err.message : 'Unable to load latest edition.'
      );
    } finally {
      setIsLoadingEdition(false);
    }
  };

  const handleUpdateNews = async () => {
    setIsUpdating(true);
    setUpdateError(null);
    try {
      const res = await fetch('/api/news/update', {
        method: 'POST',
        cache: 'no-store',
      });
      if (!res.ok) {
        const errPayload = (await res.json().catch(() => ({}))) as {
          error?: string;
        };
        throw new Error(
          errPayload.error || 'Unable to update news from live sources.'
        );
      }
      const data = (await res.json()) as {
        edition: Edition;
        stats: UpdateStats;
        archive?: EditionArchiveItem[];
      };
      setEdition(data.edition);
      if (Array.isArray(data.archive)) {
        setArchive(data.archive);
      }
      setUpdateStats(data.stats);
      window.history.replaceState(null, '', '/');
      try {
        window.localStorage.setItem(
          EDITION_STORAGE_KEY,
          JSON.stringify(data.edition)
        );
      } catch {
        // Ignore storage errors
      }
    } catch (err) {
      setUpdateError(
        err instanceof Error
          ? err.message
          : 'Network error while polling news feeds.'
      );
    } finally {
      setIsUpdating(false);
    }
  };

  const activeSections = useMemo<EditionSection[]>(() => {
    const base =
      edition.sections && edition.sections.length > 0
        ? edition.sections
        : DEFAULT_EDITION_SECTIONS;

    if (!isViewingArchive) {
      return base.filter((sec) => sec.id !== 'environment');
    }

    const ids = new Set(base.map((s) => s.id));
    const extras: EditionSection[] = [];
    for (const story of edition.stories) {
      if (!ids.has(story.section)) {
        ids.add(story.section);
        extras.push({
          id: story.section,
          label: getSectionLabel(story.section, story.sectionLabel),
          isCustom: Boolean(story.matchedTopic),
        });
      }
    }
    return [...base, ...extras];
  }, [edition.sections, edition.stories, isViewingArchive]);

  const effectiveActiveSection =
    activeSection === 'front' ||
    activeSections.some((sec) => sec.id === activeSection)
      ? activeSection
      : 'front';

  const activeSectionMeta = activeSections.find(
    (sec) => sec.id === effectiveActiveSection
  );

  const filteredStories = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const visibleStories = isViewingArchive
      ? edition.stories
      : edition.stories.filter((s) => s.section !== 'environment');

    const base =
      effectiveActiveSection === 'front'
        ? visibleStories
        : visibleStories.filter((s) => s.section === effectiveActiveSection);

    if (!q) return base;
    return base.filter(
      (s) =>
        s.title.toLowerCase().includes(q) ||
        s.summary.toLowerCase().includes(q) ||
        s.sources.some((src) => src.name.toLowerCase().includes(q))
    );
  }, [edition.stories, effectiveActiveSection, searchQuery, isViewingArchive]);

  // Above-the-fold Front Page curation (when not actively searching)
  const isDefaultFrontPage =
    effectiveActiveSection === 'front' && trimmedSearch.length === 0;

  const archiveOnlyResults = useMemo(() => {
    if (trimmedSearch.length < 2) return [];
    const currentIds = new Set(filteredStories.map((s) => s.id));
    return archiveSearchResults.filter(
      (s) =>
        !currentIds.has(s.id) &&
        s.section !== 'environment' &&
        (effectiveActiveSection === 'front' || s.section === effectiveActiveSection)
    );
  }, [archiveSearchResults, filteredStories, trimmedSearch, effectiveActiveSection]);

  const {
    leadStory,
    leftColumn,
    centerSubStories,
    rightColumn,
    sectionFolios,
  } = useMemo(() => {
    if (!isDefaultFrontPage || filteredStories.length === 0) {
      return {
        leadStory: null as StorySummary | null,
        leftColumn: [] as StorySummary[],
        centerSubStories: [] as StorySummary[],
        rightColumn: [] as StorySummary[],
        sectionFolios: {} as Record<string, StorySummary[]>,
      };
    }

    const refMs = Date.parse(edition.updatedAt) || 0;
    const withinHours = (s: StorySummary, maxHours: number): boolean => {
      if (isViewingArchive || !refMs) return true;
      const pubMs = Date.parse(s.publishedAt);
      if (Number.isNaN(pubMs)) return true;
      return refMs - pubMs <= maxHours * 3_600_000;
    };

    const fresh24 = filteredStories.filter((s) => withinHours(s, 24));
    const aboveFoldPool =
      fresh24.length >= 11
        ? fresh24
        : filteredStories.filter((s) => withinHours(s, 36));
    const workingPool =
      aboveFoldPool.length >= 8 ? aboveFoldPool : filteredStories;

    // Prefer a multi-source UK, World, or highlighted interest lead on the front page
    const lead =
      workingPool.find(
        (s) =>
          (s.sources.length >= 2 || Boolean(s.matchedTopic)) &&
          (s.section === 'uk' || s.section === 'world' || Boolean(s.matchedTopic))
      ) ?? workingPool[0];

    const used = new Set<string>([lead.id]);
    const remaining = workingPool.filter((s) => !used.has(s.id));

    const left = remaining.slice(0, 3);
    left.forEach((s) => used.add(s.id));

    const centerSub = remaining.slice(3, 5);
    centerSub.forEach((s) => used.add(s.id));

    const right = [...remaining.slice(5)]
      .sort(
        (a, b) =>
          (Date.parse(b.publishedAt) || 0) - (Date.parse(a.publishedAt) || 0)
      )
      .slice(0, 5);
    right.forEach((s) => used.add(s.id));

    const folios: Record<string, StorySummary[]> = {};

    for (const sec of activeSections) {
      const folioLimit =
        sec.id === 'uk' || sec.id === 'world' || sec.id === 'business' ? 5 : 3;
      const secFresh24 = filteredStories.filter(
        (s) => s.section === sec.id && !used.has(s.id) && withinHours(s, 24)
      );
      const secPool =
        secFresh24.length >= 2
          ? secFresh24
          : filteredStories.filter(
              (s) =>
                s.section === sec.id && !used.has(s.id) && withinHours(s, 36)
            );
      folios[sec.id] = secPool.slice(0, folioLimit);
    }

    return {
      leadStory: lead,
      leftColumn: left,
      centerSubStories: centerSub,
      rightColumn: right,
      sectionFolios: folios,
    };
  }, [
    filteredStories,
    isDefaultFrontPage,
    activeSections,
    edition.updatedAt,
    isViewingArchive,
  ]);

  return (
    <InterestsProvider initialProfile={initialInterests}>
      <div className="min-h-screen flex flex-col bg-[#F7F4EE]">
        <Masthead
          editionId={edition.id}
          editionDate={edition.editionDate}
          editionDay={edition.editionDay}
          editionSlot={edition.editionSlot}
          updatedAt={edition.updatedAt}
          sourcesSucceeded={edition.sourcesSucceeded}
          sourcesChecked={edition.sourcesChecked}
          sections={activeSections}
          archive={archive}
          isViewingArchive={isViewingArchive}
          isLoadingEdition={isLoadingEdition}
          onSelectEdition={handleSelectEdition}
          onReturnToLatest={handleReturnToLatest}
          activeSection={effectiveActiveSection}
          onSelectSection={setActiveSection}
          searchQuery={searchQuery}
          onSearchChange={setSearchQuery}
          isUpdating={isUpdating}
          onUpdateNews={handleUpdateNews}
          updateStats={updateStats}
          updateError={updateError}
        />

      <main className="mx-auto w-full max-w-[1440px] flex-1 px-4 sm:px-6 lg:px-8 pt-5">
        {isViewingArchive && (
          <div className="mb-4 px-3 py-2 border border-[#D4CCC0] bg-[#EFEAE0]/70 font-ui text-xs flex flex-wrap items-center justify-between gap-2 text-[#141413]">
            <span>
              Viewing archived edition:{' '}
              <strong className="font-semibold">
                {edition.editionDate}
                {edition.editionSlot
                  ? ` · ${edition.editionSlot.charAt(0).toUpperCase()}${edition.editionSlot.slice(1)} Edition`
                  : ''}
              </strong>
            </span>
            <button
              type="button"
              onClick={() => void handleReturnToLatest()}
              disabled={isLoadingEdition}
              className="cursor-pointer font-semibold uppercase tracking-[0.1em] text-[11px] text-[#8B1E24] hover:underline disabled:opacity-60"
            >
              Return to Latest Edition →
            </button>
          </div>
        )}
        {filteredStories.length === 0 &&
        (trimmedSearch.length < 2 ||
          (!isSearchingArchive && archiveOnlyResults.length === 0)) ? (
          <div className="border border-[#D4CCC0] bg-[#EFEAE0]/50 p-8 text-center my-8">
            <h2 className="font-display text-2xl font-bold text-[#141413]">
              No matching dispatches found
            </h2>
            <p className="mt-2 font-editorial text-base text-[#5C574F]">
              {searchQuery
                ? `No headlines matched "${searchQuery}" across the current edition or 14-day archive.`
                : 'Click "Update News" above to fetch the latest stories from our free internet sources.'}
            </p>
          </div>
        ) : isDefaultFrontPage && leadStory ? (
          <>
            {/* Above the Fold: Classic 12-Column Broadsheet Grid */}
            <section aria-label="Front Page Lead Stories">
              <div className="grid grid-cols-1 lg:grid-cols-12 lg:divide-x divide-[#D4CCC0]">
                {/* Left Column: Secondary Headlines */}
                <div className="lg:col-span-3 lg:pr-6 flex flex-col divide-y divide-[#D4CCC0] order-2 lg:order-1 pt-5 lg:pt-0 border-t lg:border-t-0 border-[#D4CCC0]">
                  {leftColumn.map((story, idx) => (
                    <div key={story.id} className="py-4 first:pt-0 last:pb-0">
                      <StoryCard
                        story={story}
                        variant={idx === 0 ? 'featured' : 'standard'}
                        showImage={idx === 0}
                      />
                    </div>
                  ))}
                </div>

                {/* Center Column: Primary Lead Story + 2-Column Sub-Lead Grid */}
                <div className="lg:col-span-6 lg:px-6 order-1 lg:order-2 pb-5 lg:pb-0">
                  <StoryCard story={leadStory} variant="lead" showImage />

                  {centerSubStories.length > 0 && (
                    <div className="mt-5 pt-5 border-t border-[#D4CCC0] grid grid-cols-1 sm:grid-cols-2 divide-y sm:divide-y-0 sm:divide-x divide-[#D4CCC0]">
                      {centerSubStories.map((story, idx) => (
                        <div
                          key={story.id}
                          className={`flex ${idx === 0
                            ? 'pb-4 sm:pb-0 sm:pr-5'
                            : 'pt-4 sm:pt-0 sm:pl-5'
                            }`}
                        >
                          <StoryCard story={story} variant="standard" />
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                {/* Right Column: Latest Wire Dispatches */}
                <div className="lg:col-span-3 lg:pl-6 order-3 pt-5 lg:pt-0 border-t lg:border-t-0 border-[#D4CCC0]">
                  <div className="border-b-2 border-[#141413] pb-1.5 mb-3 flex items-center justify-between">
                    <h2 className="font-ui text-[11px] font-bold uppercase tracking-[0.14em] text-[#141413]">
                      <Link
                        href="/dispatches"
                        className="hover:text-[#8B1E24] transition-colors"
                      >
                        Latest Dispatches
                      </Link>
                    </h2>
                    <Link
                      href="/dispatches"
                      className="font-ui text-[10px] uppercase tracking-[0.1em] text-[#8B1E24] font-semibold hover:underline"
                    >
                      All Wire →
                    </Link>
                  </div>
                  <div className="divide-y divide-[#D4CCC0]">
                    {rightColumn.map((story) => (
                      <StoryCard
                        key={story.id}
                        story={story}
                        variant="brief"
                      />
                    ))}
                  </div>
                  <div className="mt-3 pt-2.5 border-t border-[#141413]">
                    <Link
                      href="/dispatches"
                      className="inline-flex items-center gap-1.5 font-ui text-[11px] font-semibold uppercase tracking-[0.12em] text-[#8B1E24] hover:underline"
                    >
                      <span>View All Latest Dispatches</span>
                      <ArrowRight className="h-3.5 w-3.5" />
                    </Link>
                  </div>
                </div>
              </div>
            </section>

            {/* Below the Fold: Sectioned Broadsheet Folios */}
            {activeSections.map((section) => {
              const items = sectionFolios[section.id] ?? [];
              if (items.length === 0) return null;
              const label = getSectionLabel(section.id, section.label);

              return (
                <section
                  key={section.id}
                  aria-label={label}
                  className="mt-8 pt-4 double-rule-top"
                >
                  <div className="flex items-baseline justify-between border-b border-[#D4CCC0] pb-2 mb-4">
                    <h2 className="font-display text-2xl font-bold tracking-tight text-[#141413]">
                      <Link
                        href={`/section/${encodeURIComponent(section.id)}`}
                        className="hover:text-[#8B1E24] transition-colors"
                      >
                        {label}
                      </Link>
                      {section.isCustom && (
                        <span className="ml-2.5 align-middle border border-[#8B1E24]/30 bg-[#8B1E24]/8 px-1.5 py-0.5 font-ui text-[10px] font-semibold uppercase tracking-[0.1em] text-[#8B1E24]">
                          Curated Interest
                        </span>
                      )}
                    </h2>
                    <Link
                      href={`/section/${encodeURIComponent(section.id)}`}
                      className="font-ui text-[11px] font-semibold uppercase tracking-[0.12em] text-[#8B1E24] hover:underline"
                    >
                      View All {label} →
                    </Link>
                  </div>

                  <SectionFolioGrid items={items} />
                </section>
              );
            })}
          </>
        ) : (
          /* Filtered or Section-Specific Broadsheet View */
          <section
            aria-label={getSectionLabel(
              effectiveActiveSection,
              activeSectionMeta?.label
            )}
          >
            <div className="border-b-2 border-[#141413] pb-2 mb-5 flex flex-wrap items-baseline justify-between gap-2">
              <h2 className="font-display text-3xl font-bold text-[#141413]">
                {searchQuery
                  ? `Search Results: "${searchQuery}"`
                  : getSectionLabel(
                      effectiveActiveSection,
                      activeSectionMeta?.label
                    )}
              </h2>
              <span className="font-ui text-xs uppercase tracking-[0.12em] text-[#5C574F]">
                {filteredStories.length}{' '}
                {filteredStories.length === 1 ? 'dispatch' : 'dispatches'}
              </span>
            </div>

            {!searchQuery && filteredStories.length > 0 && (
              <div className="mb-6 pb-6 border-b border-[#D4CCC0]">
                {filteredStories.length >= 2 ? (
                  <div className="grid grid-cols-1 lg:grid-cols-12 divide-y lg:divide-y-0 lg:divide-x divide-[#D4CCC0]">
                    <div className="lg:col-span-8 lg:pr-6 pb-6 lg:pb-0">
                      <StoryCard
                        story={filteredStories[0]}
                        variant="lead"
                        showImage
                      />
                    </div>
                    <div className="lg:col-span-4 lg:pl-6 pt-6 lg:pt-0 flex flex-col divide-y divide-[#D4CCC0]">
                      {filteredStories.slice(1, 4).map((story, idx) => (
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
                    story={filteredStories[0]}
                    variant="lead"
                    showImage
                  />
                )}
              </div>
            )}

            <div className="divide-y divide-[#D4CCC0]">
              {chunkIntoThree(
                searchQuery
                  ? filteredStories
                  : filteredStories.slice(Math.min(filteredStories.length, 4))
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

            {trimmedSearch.length >= 2 &&
              (isSearchingArchive || archiveOnlyResults.length > 0) && (
                <div className="mt-8 pt-5 double-rule-top">
                  <div className="flex flex-wrap items-baseline justify-between gap-2 border-b border-[#D4CCC0] pb-2 mb-5">
                    <h3 className="font-display text-2xl font-bold text-[#141413]">
                      From the 14-Day Archive
                    </h3>
                    <span className="font-ui text-xs uppercase tracking-[0.12em] text-[#5C574F]">
                      {isSearchingArchive
                        ? 'Searching archive…'
                        : `${archiveOnlyResults.length} older ${
                            archiveOnlyResults.length === 1
                              ? 'dispatch'
                              : 'dispatches'
                          }`}
                    </span>
                  </div>

                  {archiveOnlyResults.length > 0 && (
                    <div className="divide-y divide-[#D4CCC0]">
                      {chunkIntoThree(archiveOnlyResults).map(
                        (row, rowIdx) => (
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
                        )
                      )}
                    </div>
                  )}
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
