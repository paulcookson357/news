'use client';

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import type { InterestProfile, InterestTopic, StorySummary } from '@/lib/types';

interface InterestsContextValue {
  likedStoryIds: Set<string>;
  togglingIds: Set<string>;
  topics: InterestTopic[];
  isLiked: (storyId: string) => boolean;
  isToggling: (storyId: string) => boolean;
  toggleStoryLike: (
    story: Pick<StorySummary, 'id' | 'title' | 'summary' | 'section'>
  ) => Promise<void>;
  deleteTopic: (slug: string) => Promise<void>;
  lastTopicToast: string | null;
}

const LIKED_IDS_STORAGE_KEY = 'meridian_liked_ids_v1';

const InterestsContext = createContext<InterestsContextValue>({
  likedStoryIds: new Set<string>(),
  togglingIds: new Set<string>(),
  topics: [],
  isLiked: () => false,
  isToggling: () => false,
  toggleStoryLike: async () => {},
  deleteTopic: async () => {},
  lastTopicToast: null,
});

export function InterestsProvider({
  initialProfile,
  children,
}: {
  initialProfile?: InterestProfile;
  children: ReactNode;
}) {
  const [likedIdsList, setLikedIdsList] = useState<string[]>(
    initialProfile?.likedStoryIds ?? []
  );
  const [topics, setTopics] = useState<InterestTopic[]>(
    initialProfile?.topics ?? []
  );
  const [togglingList, setTogglingList] = useState<string[]>([]);
  const [lastTopicToast, setLastTopicToast] = useState<string | null>(null);

  // Hydrate from API asynchronously only if server did not supply initialProfile
  useEffect(() => {
    if (initialProfile) return;
    let cancelled = false;
    void fetch('/api/news/interests', { cache: 'no-store' })
      .then((res) => (res.ok ? (res.json() as Promise<InterestProfile>) : null))
      .then((profile) => {
        if (!cancelled && profile) {
          setLikedIdsList(profile.likedStoryIds ?? []);
          setTopics(profile.topics ?? []);
        }
      })
      .catch(() => {
        // Ignore transient network errors
      });
    return () => {
      cancelled = true;
    };
  }, [initialProfile]);

  useEffect(() => {
    try {
      window.localStorage.setItem(
        LIKED_IDS_STORAGE_KEY,
        JSON.stringify(likedIdsList)
      );
    } catch {
      // Ignore storage errors
    }
  }, [likedIdsList]);

  useEffect(() => {
    if (!lastTopicToast) return;
    const timer = window.setTimeout(() => setLastTopicToast(null), 3500);
    return () => window.clearTimeout(timer);
  }, [lastTopicToast]);

  const likedStoryIds = useMemo(() => new Set(likedIdsList), [likedIdsList]);
  const togglingIds = useMemo(() => new Set(togglingList), [togglingList]);

  const isLiked = useCallback(
    (storyId: string) => likedStoryIds.has(storyId),
    [likedStoryIds]
  );

  const isToggling = useCallback(
    (storyId: string) => togglingIds.has(storyId),
    [togglingIds]
  );

  const toggleStoryLike = useCallback(
    async (
      story: Pick<StorySummary, 'id' | 'title' | 'summary' | 'section'>
    ) => {
      if (togglingIds.has(story.id)) return;
      const currentlyLiked = likedStoryIds.has(story.id);
      const nextLiked = !currentlyLiked;

      // Instant optimistic color update
      setLikedIdsList((prev) =>
        nextLiked
          ? Array.from(new Set([story.id, ...prev]))
          : prev.filter((id) => id !== story.id)
      );
      setTogglingList((prev) => [...prev, story.id]);

      try {
        const res = await fetch('/api/news/interests', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            action: 'toggle',
            liked: nextLiked,
            story: {
              id: story.id,
              title: story.title,
              summary: story.summary,
              section: story.section,
            },
          }),
          cache: 'no-store',
        });

        if (!res.ok) {
          throw new Error('Failed to save preference');
        }

        const data = (await res.json()) as {
          liked?: boolean;
          matchedTopic?: { slug: string; label: string };
          profile?: InterestProfile;
        };

        if (data.profile) {
          setLikedIdsList(data.profile.likedStoryIds);
          setTopics(data.profile.topics);
        }

        if (nextLiked && data.matchedTopic?.label) {
          setLastTopicToast(
            `Saved interest: ${data.matchedTopic.label} — future editions will source more like this`
          );
        }
      } catch {
        // Revert optimistic update on failure
        setLikedIdsList((prev) =>
          currentlyLiked
            ? Array.from(new Set([story.id, ...prev]))
            : prev.filter((id) => id !== story.id)
        );
      } finally {
        setTogglingList((prev) => prev.filter((id) => id !== story.id));
      }
    },
    [likedStoryIds, togglingIds]
  );

  const deleteTopic = useCallback(async (slug: string) => {
    setTopics((prev) => prev.filter((t) => t.slug !== slug));
    try {
      const res = await fetch('/api/news/interests', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'delete_topic', slug }),
        cache: 'no-store',
      });
      if (!res.ok) return;
      const data = (await res.json()) as { profile?: InterestProfile };
      if (data.profile) {
        setLikedIdsList(data.profile.likedStoryIds);
        setTopics(data.profile.topics);
      }
    } catch {
      // Ignore transient errors
    }
  }, []);

  return (
    <InterestsContext.Provider
      value={{
        likedStoryIds,
        togglingIds,
        topics,
        isLiked,
        isToggling,
        toggleStoryLike,
        deleteTopic,
        lastTopicToast,
      }}
    >
      {children}
    </InterestsContext.Provider>
  );
}

export function useInterests() {
  return useContext(InterestsContext);
}
