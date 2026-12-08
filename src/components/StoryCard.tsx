'use client';

import Link from 'next/link';
import { ArrowRight } from 'lucide-react';
import { useState } from 'react';
import { getSectionLabel } from '@/lib/sources';
import type { StorySummary } from '@/lib/types';
import { LikeStoryButton } from './LikeStoryButton';

interface StoryCardProps {
  story: StorySummary;
  variant?: 'lead' | 'featured' | 'standard' | 'brief';
  showImage?: boolean;
}

interface EditorialPhotoProps {
  src?: string;
  alt: string;
  credit?: string;
  priority?: boolean;
  className?: string;
}

function EditorialPhoto({
  src,
  alt,
  credit,
  priority = false,
  className = '',
}: EditorialPhotoProps) {
  const [failedSrc, setFailedSrc] = useState<string | null>(null);
  if (!src || failedSrc === src) return null;

  return (
    <figure className={className}>
      <div className="aspect-[16/9] w-full overflow-hidden border border-[#D4CCC0] bg-[#EFEAE0]">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={src}
          alt={alt}
          loading={priority ? 'eager' : 'lazy'}
          decoding="async"
          referrerPolicy="no-referrer"
          onError={() => setFailedSrc(src)}
          className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-[1.015]"
        />
      </div>
      {credit && (
        <figcaption className="mt-1.5 font-ui text-[10px] uppercase tracking-[0.08em] text-[#5C574F]">
          Photo: {credit}
        </figcaption>
      )}
    </figure>
  );
}

export function formatStoryTime(iso: string): string {
  const ms = Date.parse(iso);
  if (Number.isNaN(ms)) return '';
  return (
    new Intl.DateTimeFormat('en-GB', {
      day: 'numeric',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
      timeZone: 'UTC',
      hour12: false,
    }).format(new Date(ms)) + ' GMT'
  );
}

export function persistStoryForDeepDive(story: StorySummary): void {
  try {
    window.localStorage.setItem(
      `meridian_story_${story.id}`,
      JSON.stringify(story)
    );
  } catch {
    // Ignore storage quota errors
  }
}

export function StoryCard({
  story,
  variant = 'standard',
  showImage = false,
}: StoryCardProps) {
  const sourceNames = story.sources.map((s) => s.name);
  const multiSource = story.sources.length > 1;
  const photoCredit = story.imageSource || story.primarySource;

  const handleClick = () => {
    persistStoryForDeepDive(story);
  };

  if (variant === 'lead') {
    return (
      <article className="group flex flex-col justify-between">
        <div>
          <div className="flex flex-wrap items-center gap-2 font-ui text-[11px] uppercase tracking-[0.14em]">
            <span className="font-bold text-[#8B1E24]">
              Lead Dispatch · {getSectionLabel(story.section, story.sectionLabel)}
            </span>
            {multiSource && (
              <span className="shrink-0 whitespace-nowrap border border-[#1D3557]/30 bg-[#1D3557]/8 px-1.5 py-0.5 text-[10px] font-semibold text-[#1D3557]">
                {story.sources.length} Sources Corroborated
              </span>
            )}
          </div>

          <h2 className="mt-2.5 font-display text-3xl sm:text-4xl lg:text-[2.65rem] font-bold leading-[1.1] tracking-[-0.015em] text-[#141413]">
            <Link
              href={`/story/${encodeURIComponent(story.id)}`}
              onClick={handleClick}
              className="hover:text-[#8B1E24] transition-colors"
            >
              {story.title}
            </Link>
            <LikeStoryButton story={story} size="md" />
          </h2>

          {showImage && story.imageUrl && (
            <Link
              href={`/story/${encodeURIComponent(story.id)}`}
              onClick={handleClick}
              className="mt-3.5 block"
            >
              <EditorialPhoto
                src={story.imageUrl}
                alt={story.title}
                credit={photoCredit}
                priority
              />
            </Link>
          )}

          {story.summary && (
            <p className="mt-3.5 font-editorial text-base sm:text-[1.125rem] leading-[1.6] text-[#2C2925]">
              {story.summary}
            </p>
          )}
        </div>

        <div className="mt-4 pt-3 border-t border-[#D4CCC0] flex flex-wrap items-center justify-between gap-2">
          <div className="font-ui text-[11px] text-[#5C574F]">
            <span className="font-semibold text-[#1D3557]">
              {sourceNames.join(' · ')}
            </span>
            <span className="mx-1.5 text-[#D4CCC0]">|</span>
            <time dateTime={story.publishedAt}>
              {formatStoryTime(story.publishedAt)}
            </time>
          </div>

          <Link
            href={`/story/${encodeURIComponent(story.id)}`}
            onClick={handleClick}
            className="inline-flex items-center gap-1.5 font-ui text-[11px] font-semibold uppercase tracking-[0.1em] text-[#141413] hover:text-[#8B1E24] transition-colors"
          >
            <span>Read Multi-Source Report</span>
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>
      </article>
    );
  }

  if (variant === 'brief') {
    return (
      <article className="group py-3 first:pt-0 last:pb-0">
        <div className="flex flex-wrap items-center justify-between gap-x-2 gap-y-0.5 font-ui text-[10px] uppercase tracking-[0.12em] text-[#5C574F]">
          <span className="shrink-0 whitespace-nowrap font-semibold text-[#8B1E24]">
            {getSectionLabel(story.section, story.sectionLabel)}
          </span>
          <time dateTime={story.publishedAt} className="shrink-0 whitespace-nowrap">
            {formatStoryTime(story.publishedAt)}
          </time>
        </div>

        <h3 className="mt-1 font-display text-base sm:text-[1.05rem] font-bold leading-snug text-[#141413]">
          <Link
            href={`/story/${encodeURIComponent(story.id)}`}
            onClick={handleClick}
            className="hover:text-[#8B1E24] transition-colors"
          >
            {story.title}
          </Link>
          <LikeStoryButton story={story} size="sm" />
        </h3>

        <p className="mt-1.5 font-editorial text-sm leading-relaxed text-[#5C574F] line-clamp-2">
          {story.summary}
        </p>

        <p className="mt-1.5 font-ui text-[10px] uppercase tracking-[0.08em] text-[#1D3557] font-medium">
          {sourceNames.join(' · ')}
        </p>
      </article>
    );
  }

  return (
    <article className="group flex h-full w-full flex-col justify-between">
      <div>
        {showImage && story.imageUrl && (
          <Link
            href={`/story/${encodeURIComponent(story.id)}`}
            onClick={handleClick}
            className="mb-3 block"
          >
            <EditorialPhoto
              src={story.imageUrl}
              alt={story.title}
              credit={photoCredit}
            />
          </Link>
        )}

        <div className="flex flex-wrap items-center justify-between gap-x-2 gap-y-0.5 font-ui text-[10px] uppercase tracking-[0.12em]">
          <div className="flex flex-wrap items-center gap-x-1.5 gap-y-0.5">
            <span className="shrink-0 whitespace-nowrap font-semibold text-[#8B1E24]">
              {getSectionLabel(story.section, story.sectionLabel)}
            </span>
            {multiSource && (
              <>
                <span className="text-[#D4CCC0]" aria-hidden="true">·</span>
                <span className="shrink-0 whitespace-nowrap font-semibold text-[#1D3557]">
                  {story.sources.length} Sources
                </span>
              </>
            )}
          </div>
          <time
            dateTime={story.publishedAt}
            className="shrink-0 whitespace-nowrap text-[#5C574F]"
          >
            {formatStoryTime(story.publishedAt)}
          </time>
        </div>

        <h3
          className={`mt-1.5 font-display font-bold leading-[1.2] text-[#141413] ${
            variant === 'featured'
              ? 'text-xl sm:text-[1.3rem]'
              : 'text-lg sm:text-[1.125rem]'
          }`}
        >
          <Link
            href={`/story/${encodeURIComponent(story.id)}`}
            onClick={handleClick}
            className="hover:text-[#8B1E24] transition-colors"
          >
            {story.title}
          </Link>
          <LikeStoryButton story={story} size="sm" />
        </h3>

        {story.summary && (
          <p className="mt-2 font-editorial text-[15px] leading-[1.55] text-[#3B3832] line-clamp-3">
            {story.summary}
          </p>
        )}
      </div>

      <div className="mt-3 pt-2.5 border-t border-[#D4CCC0]/70 flex flex-wrap items-center justify-between gap-2 font-ui text-[10px] text-[#5C574F]">
        <span className="font-medium text-[#1D3557]">
          {sourceNames.join(' · ')}
        </span>
        <Link
          href={`/story/${encodeURIComponent(story.id)}`}
          onClick={handleClick}
          className="inline-flex items-center gap-1 uppercase tracking-[0.08em] font-semibold text-[#141413] hover:text-[#8B1E24]"
        >
          <span>Full Report</span>
          <ArrowRight className="h-3 w-3" />
        </Link>
      </div>
    </article>
  );
}
