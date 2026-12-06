'use client';

import Link from 'next/link';
import { RefreshCw, ThumbsUp, Trash2 } from 'lucide-react';
import { useState } from 'react';
import type { InterestProfile, StorySummary } from '@/lib/types';
import { Footer } from './Footer';
import { InterestsProvider, useInterests } from './InterestsContext';
import { StoryCard } from './StoryCard';
import { SubPageHeader } from './SubPageHeader';

interface InterestsPageClientProps {
  initialProfile: InterestProfile;
  initialMatchedStories: StorySummary[];
}

function formatAge(iso: string): string {
  const ms = Date.parse(iso);
  if (Number.isNaN(ms)) return 'Recent';
  const days = Math.max(0, Math.floor((Date.now() - ms) / 86_400_000));
  if (days === 0) return 'Today';
  if (days === 1) return 'Yesterday';
  if (days < 30) return `${days}d ago`;
  const months = Math.floor(days / 30);
  return months < 12 ? `${months}mo ago` : `${Math.floor(days / 365)}y ago`;
}

function InterestsPageBody({
  initialMatchedStories,
}: {
  initialMatchedStories: StorySummary[];
}) {
  const { topics, deleteTopic } = useInterests();
  const [matchedStories, setMatchedStories] = useState<StorySummary[]>(
    initialMatchedStories
  );
  const [isUpdating, setIsUpdating] = useState(false);

  const handleRefreshWithInterests = async () => {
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
        const activeSlugs = new Set(topics.map((t) => t.slug));
        const filtered = (data.edition?.stories ?? []).filter(
          (s) => s.matchedTopic && activeSlugs.has(s.matchedTopic.slug)
        );
        setMatchedStories(filtered);
      }
    } finally {
      setIsUpdating(false);
    }
  };

  const activeSlugs = new Set(topics.map((t) => t.slug));
  const visibleStories = matchedStories.filter(
    (s) => !s.matchedTopic || activeSlugs.has(s.matchedTopic.slug)
  );

  return (
    <div className="min-h-screen flex flex-col bg-[#F7F4EE]">
      <SubPageHeader
        activePath="/interests"
        rightAction={
          <button
            type="button"
            onClick={() => void handleRefreshWithInterests()}
            disabled={isUpdating}
            className="inline-flex cursor-pointer items-center gap-1.5 border border-[#141413] bg-[#141413] px-3 py-1.5 font-ui text-[11px] font-semibold uppercase tracking-[0.1em] text-[#F7F4EE] hover:bg-[#8B1E24] hover:border-[#8B1E24] transition-colors disabled:opacity-60"
          >
            <RefreshCw
              className={`h-3.5 w-3.5 ${isUpdating ? 'animate-spin' : ''}`}
            />
            <span>{isUpdating ? 'Polling Wires…' : 'Refresh My Desk'}</span>
          </button>
        }
      />

      <main className="mx-auto w-full max-w-[1440px] flex-1 px-4 sm:px-6 lg:px-8 py-6">
        <div className="border-b-[3px] border-double border-[#2C2925] pb-5">
          <p className="font-ui text-[11px] font-bold uppercase tracking-[0.14em] text-[#8B1E24]">
            Personal Curation Engine · Recency-Weighted
          </p>
          <h1 className="mt-1 font-display text-3xl sm:text-4xl lg:text-[2.75rem] font-bold tracking-tight text-[#141413]">
            My Curated Desk
          </h1>
          <p className="mt-2 font-editorial italic text-base text-[#5C574F]">
            Topics and keywords learned from your thumbs-ups, automatically
            weighted toward your most recent selections across years of reading.
          </p>
        </div>

        {/* Learned Topics Strip */}
        <section aria-label="Saved Topics" className="mt-6">
          <div className="flex items-center justify-between border-b border-[#D4CCC0] pb-2 mb-4">
            <h2 className="font-display text-2xl font-bold text-[#141413]">
              Active Topics ({topics.length})
            </h2>
            <span className="font-ui text-[11px] uppercase tracking-[0.1em] text-[#5C574F]">
              45-Day Recency Half-Life
            </span>
          </div>

          {topics.length === 0 ? (
            <div className="border border-[#D4CCC0] bg-[#EFEAE0]/50 p-6">
              <p className="font-editorial text-base text-[#5C574F]">
                No topics saved yet. Click the{' '}
                <ThumbsUp className="inline h-3.5 w-3.5 text-[#8B1E24]" /> icon
                after any headline to begin building your personalised news desk.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {topics.map((topic, idx) => (
                <div
                  key={topic.slug}
                  className="border border-[#D4CCC0] bg-[#EFEAE0]/50 p-4 flex flex-col justify-between"
                >
                  <div>
                    <div className="flex items-start justify-between gap-2">
                      <Link
                        href={`/section/${encodeURIComponent(topic.slug)}`}
                        className="font-display text-xl font-bold text-[#141413] hover:text-[#8B1E24] transition-colors"
                      >
                        {idx + 1}. {topic.label}
                      </Link>
                      <button
                        type="button"
                        onClick={() => void deleteTopic(topic.slug)}
                        aria-label={`Remove ${topic.label} from interests`}
                        className="cursor-pointer p-1 text-[#5C574F] hover:text-[#8B1E24]"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>

                    <div className="mt-1 flex flex-wrap items-center gap-2 font-ui text-[10px] uppercase tracking-[0.08em] text-[#5C574F]">
                      <span className="font-semibold text-[#8B1E24]">
                        {formatAge(topic.lastLikedAt)}
                      </span>
                      <span>·</span>
                      <span>
                        {topic.likeCount}{' '}
                        {topic.likeCount === 1 ? 'like' : 'likes'}
                      </span>
                      <span>·</span>
                      <span>Weight {topic.effectiveWeight.toFixed(2)}</span>
                    </div>

                    {topic.keywords.length > 0 && (
                      <div className="mt-3 flex flex-wrap gap-1.5">
                        {topic.keywords.slice(0, 6).map((kw) => (
                          <span
                            key={kw}
                            className="border border-[#D4CCC0] bg-[#F7F4EE] px-2 py-0.5 font-ui text-[10px] text-[#141413]"
                          >
                            {kw}
                          </span>
                        ))}
                      </div>
                    )}
                  </div>

                  <div className="mt-4 pt-2.5 border-t border-[#D4CCC0]">
                    <Link
                      href={`/section/${encodeURIComponent(topic.slug)}`}
                      className="font-ui text-[11px] font-semibold uppercase tracking-[0.1em] text-[#8B1E24] hover:underline"
                    >
                      Open {topic.label} Section →
                    </Link>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>

        {/* Matched Stories */}
        {visibleStories.length > 0 && (
          <section
            aria-label="Stories Matching Your Interests"
            className="mt-10 pt-6 double-rule-top"
          >
            <div className="flex flex-wrap items-baseline justify-between gap-2 border-b border-[#D4CCC0] pb-2.5 mb-5">
              <h2 className="font-display text-2xl font-bold text-[#141413]">
                Dispatches Matching Your Interests ({visibleStories.length})
              </h2>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {visibleStories.map((story) => (
                <div
                  key={story.id}
                  className="border-t border-[#D4CCC0] pt-4 flex"
                >
                  <StoryCard story={story} variant="standard" />
                </div>
              ))}
            </div>
          </section>
        )}
      </main>

      <Footer />
    </div>
  );
}

export function InterestsPageClient({
  initialProfile,
  initialMatchedStories,
}: InterestsPageClientProps) {
  return (
    <InterestsProvider initialProfile={initialProfile}>
      <InterestsPageBody initialMatchedStories={initialMatchedStories} />
    </InterestsProvider>
  );
}
