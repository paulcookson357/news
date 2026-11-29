'use client';

import { ThumbsUp } from 'lucide-react';
import type { StorySummary } from '@/lib/types';
import { useInterests } from './InterestsContext';

interface LikeStoryButtonProps {
  story: Pick<StorySummary, 'id' | 'title' | 'summary' | 'section'>;
  size?: 'sm' | 'md';
}

export function LikeStoryButton({
  story,
  size = 'sm',
}: LikeStoryButtonProps) {
  const { isLiked, isToggling, toggleStoryLike } = useInterests();
  const liked = isLiked(story.id);
  const toggling = isToggling(story.id);

  return (
    <button
      type="button"
      onClick={(e) => {
        e.preventDefault();
        e.stopPropagation();
        void toggleStoryLike(story);
      }}
      aria-pressed={liked}
      aria-label={
        liked
          ? `Remove "${story.title}" from saved interests`
          : `Show more stories like "${story.title}" in future editions`
      }
      title={
        liked
          ? 'Saved to your interests (click to remove)'
          : 'Thumbs up: source more stories on this topic in future editions'
      }
      className={`inline-flex shrink-0 cursor-pointer items-center justify-center align-middle rounded-sm border transition-all duration-150 ${
        size === 'md' ? 'ml-2.5 p-1.5 -translate-y-0.5' : 'ml-1.5 p-1 -translate-y-0.5'
      } ${
        liked
          ? 'border-[#8B1E24] bg-[#8B1E24] text-[#F7F4EE] shadow-xs hover:bg-[#6E161B] hover:border-[#6E161B]'
          : 'border-transparent text-[#8C857B] hover:border-[#D4CCC0] hover:bg-[#EFEAE0] hover:text-[#8B1E24]'
      } ${toggling ? 'opacity-80' : ''}`}
    >
      <ThumbsUp
        className={size === 'md' ? 'h-4 w-4' : 'h-3.5 w-3.5'}
        fill={liked ? 'currentColor' : 'none'}
        strokeWidth={2}
      />
    </button>
  );
}
