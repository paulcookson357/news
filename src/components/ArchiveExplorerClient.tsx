'use client';

import Link from 'next/link';
import { Calendar, Search, X } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { DEFAULT_EDITION_SECTIONS, getSectionLabel } from '@/lib/sources';
import type {
  EditionArchiveItem,
  EditionSection,
  EditionSlot,
  InterestProfile,
  StorySummary,
} from '@/lib/types';
import { Footer } from './Footer';
import { InterestsProvider } from './InterestsContext';
import { StoryCard } from './StoryCard';
import { SubPageHeader } from './SubPageHeader';

interface ArchiveExplorerClientProps {
  archive: EditionArchiveItem[];
  sections: EditionSection[];
  initialInterests?: InterestProfile;
}

const SLOT_ORDER: EditionSlot[] = ['morning', 'midday', 'evening'];
const SLOT_LABELS: Record<EditionSlot, string> = {
  morning: 'Morning',
  midday: 'Midday',
  evening: 'Evening',
};

function formatDayLabel(dayStr: string): string {
  const ms = Date.parse(`${dayStr}T12:00:00Z`);
  if (Number.isNaN(ms)) return dayStr;
  return new Intl.DateTimeFormat('en-GB', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
    timeZone: 'UTC',
  }).format(new Date(ms));
}

function formatShortTime(iso: string): string {
  const ms = Date.parse(iso);
  if (Number.isNaN(ms)) return '';
  return (
    new Intl.DateTimeFormat('en-GB', {
      hour: '2-digit',
      minute: '2-digit',
      timeZone: 'UTC',
      hour12: false,
    }).format(new Date(ms)) + ' GMT'
  );
}

export function ArchiveExplorerClient({
  archive,
  sections,
  initialInterests,
}: ArchiveExplorerClientProps) {
  const [query, setQuery] = useState('');
  const [activeSection, setActiveSection] = useState('all');
  const [results, setResults] = useState<StorySummary[]>([]);
  const [isSearching, setIsSearching] = useState(false);

  const trimmed = query.trim();
  const filterSections = sections.length > 0 ? sections : DEFAULT_EDITION_SECTIONS;

  useEffect(() => {
    if (trimmed.length < 2) {
      return;
    }
    let active = true;
    const controller = new AbortController();
    const timer = window.setTimeout(async () => {
      setIsSearching(true);
      try {
        const res = await fetch(
          `/api/news/search?q=${encodeURIComponent(trimmed)}`,
          { signal: controller.signal, cache: 'no-store' }
        );
        if (!res.ok) return;
        const data = (await res.json()) as { stories?: StorySummary[] };
        if (active && Array.isArray(data.stories)) {
          setResults(data.stories);
        }
      } catch {
        // Ignore transient or aborted searches
      } finally {
        if (active) setIsSearching(false);
      }
    }, 280);

    return () => {
      active = false;
      window.clearTimeout(timer);
      controller.abort();
    };
  }, [trimmed]);

  const filteredResults = useMemo(() => {
    if (trimmed.length < 2) return [];
    if (activeSection === 'all') return results;
    return results.filter((r) => r.section === activeSection);
  }, [results, activeSection, trimmed]);

  const groupedDays = useMemo(() => {
    const map = new Map<
      string,
      { day: string; slots: Partial<Record<EditionSlot, EditionArchiveItem>> }
    >();
    for (const item of archive) {
      let group = map.get(item.editionDay);
      if (!group) {
        group = { day: item.editionDay, slots: {} };
        map.set(item.editionDay, group);
      }
      if (!group.slots[item.editionSlot]) {
        group.slots[item.editionSlot] = item;
      }
    }
    return Array.from(map.values()).sort((a, b) => b.day.localeCompare(a.day));
  }, [archive]);

  return (
    <InterestsProvider initialProfile={initialInterests}>
      <div className="min-h-screen flex flex-col bg-[#F7F4EE]">
        <SubPageHeader activePath="/archive" />

        <main className="mx-auto w-full max-w-[1160px] flex-1 px-4 sm:px-6 lg:px-8 py-6">
          <div className="border-b-[3px] border-double border-[#2C2925] pb-5">
            <p className="font-ui text-[11px] font-bold uppercase tracking-[0.14em] text-[#8B1E24]">
              Morgue &amp; Back-Issues · 14-Day Retention
            </p>
            <h1 className="mt-1 font-display text-3xl sm:text-4xl lg:text-[2.75rem] font-bold tracking-tight text-[#141413]">
              Edition Archive &amp; Search
            </h1>
            <p className="mt-2 font-editorial italic text-base text-[#5C574F]">
              Revisit any Morning, Midday, or Evening edition from the past 14
              days, or search across every stored dispatch.
            </p>
          </div>

          {/* Archive Search Bar */}
          <section aria-label="Search 14-day archive" className="mt-6">
            <div className="flex flex-col sm:flex-row sm:items-center gap-3">
              <div className="relative flex-1 min-w-0">
                <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#5C574F]" />
                <input
                  id="archive-search-input"
                  type="text"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="Search 14 days of headlines, summaries, and outlets…"
                  aria-label="Search 14-day archive"
                  className="w-full border border-[#141413] bg-[#F7F4EE] py-2 pl-9 pr-8 font-ui text-sm text-[#141413] placeholder:text-[#5C574F]/75 focus:outline-none"
                />
                {query && (
                  <button
                    type="button"
                    onClick={() => {
                      setQuery('');
                      setResults([]);
                    }}
                    aria-label="Clear archive search"
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[#5C574F] hover:text-[#141413]"
                  >
                    <X className="h-4 w-4" />
                  </button>
                )}
              </div>
            </div>

            {trimmed.length >= 2 && (
              <div className="mt-4">
                <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-[#D4CCC0]">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => setActiveSection('all')}
                      className={`cursor-pointer px-2.5 py-1 font-ui text-[10px] uppercase tracking-[0.1em] ${
                        activeSection === 'all'
                          ? 'bg-[#141413] text-[#F7F4EE] font-semibold'
                          : 'bg-[#EFEAE0] text-[#5C574F] hover:text-[#141413]'
                      }`}
                    >
                      All Sections
                    </button>
                    {filterSections
                      .filter((s) => s.id !== 'environment')
                      .map((sec) => (
                        <button
                          key={sec.id}
                          type="button"
                          onClick={() => setActiveSection(sec.id)}
                          className={`cursor-pointer px-2.5 py-1 font-ui text-[10px] uppercase tracking-[0.1em] ${
                            activeSection === sec.id
                              ? 'bg-[#141413] text-[#F7F4EE] font-semibold'
                              : 'bg-[#EFEAE0] text-[#5C574F] hover:text-[#141413]'
                          }`}
                        >
                          {getSectionLabel(sec.id, sec.label)}
                        </button>
                      ))}
                  </div>
                  <span className="font-ui text-xs uppercase tracking-[0.1em] text-[#5C574F]">
                    {isSearching
                      ? 'Searching…'
                      : `${filteredResults.length} results`}
                  </span>
                </div>

                {!isSearching && filteredResults.length === 0 ? (
                  <p className="mt-4 font-editorial text-base text-[#5C574F]">
                    No stored dispatches matched &ldquo;{trimmed}&rdquo;.
                  </p>
                ) : (
                  <div className="mt-5 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                    {filteredResults.map((story) => (
                      <div
                        key={story.id}
                        className="border-t border-[#D4CCC0] pt-4 flex"
                      >
                        <StoryCard story={story} variant="standard" />
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}
          </section>

          {/* Back Issues Calendar List */}
          <section aria-label="Back issues by date" className="mt-10 pt-6 double-rule-top">
            <div className="flex items-center gap-2 border-b border-[#D4CCC0] pb-2.5 mb-5">
              <Calendar className="h-4 w-4 text-[#8B1E24]" />
              <h2 className="font-display text-2xl font-bold text-[#141413]">
                Published Editions ({archive.length})
              </h2>
            </div>

            {groupedDays.length === 0 ? (
              <p className="font-editorial text-base text-[#5C574F]">
                No archived editions available yet.
              </p>
            ) : (
              <div className="divide-y divide-[#D4CCC0]">
                {groupedDays.map((group, idx) => (
                  <div
                    key={group.day}
                    className="py-4 flex flex-col md:flex-row md:items-center md:justify-between gap-3"
                  >
                    <div>
                      <p className="font-display text-xl font-bold text-[#141413]">
                        {formatDayLabel(group.day)}
                      </p>
                      {idx === 0 && (
                        <span className="inline-block mt-1 font-ui text-[10px] font-semibold uppercase tracking-[0.12em] text-[#8B1E24]">
                          Latest Day
                        </span>
                      )}
                    </div>

                    <div className="grid grid-cols-3 gap-2 sm:gap-3 w-full md:w-auto">
                      {SLOT_ORDER.map((slotKey) => {
                        const item = group.slots[slotKey];
                        if (!item) {
                          return (
                            <span
                              key={slotKey}
                              className="border border-[#D4CCC0]/60 bg-[#EFEAE0]/30 px-3 py-2 text-center font-ui text-[10px] uppercase tracking-[0.08em] text-[#5C574F]/50"
                            >
                              {SLOT_LABELS[slotKey]} · —
                            </span>
                          );
                        }

                        const isLatest = idx === 0 && archive[0]?.id === item.id;
                        return (
                          <Link
                            key={slotKey}
                            href={
                              isLatest
                                ? '/'
                                : `/?edition=${encodeURIComponent(item.id)}`
                            }
                            className="border border-[#D4CCC0] bg-[#EFEAE0]/70 px-3 py-2 text-center font-ui transition-colors hover:border-[#141413] hover:bg-[#141413] hover:text-[#F7F4EE] group"
                          >
                            <span className="block text-[10px] font-bold uppercase tracking-[0.1em]">
                              {SLOT_LABELS[slotKey]}
                            </span>
                            <span className="mt-0.5 block text-[10px] text-[#5C574F] group-hover:text-[#F7F4EE]/85">
                              {formatShortTime(item.updatedAt)} ·{' '}
                              {item.storyCount} stories
                            </span>
                          </Link>
                        );
                      })}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>
        </main>

        <Footer />
      </div>
    </InterestsProvider>
  );
}
