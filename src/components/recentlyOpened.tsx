'use client';
/* eslint-disable @next/next/no-img-element */
import { useEffect, useState } from 'react';
import Link from 'next/link';
import {
  clearRecentPodcasts,
  readRecentPodcasts,
  rememberRecentPodcast,
  type RecentPodcast,
} from '@/lib/recentPodcasts';

/** Renders nothing; records the podcast page the visitor opened. */
export const RememberRecentPodcast = ({ id, title, image }: RecentPodcast) => {
  useEffect(() => {
    if (!id || !title) return;
    rememberRecentPodcast({ id, title, image });
  }, [id, title, image]);
  return null;
};

/**
 * Homepage row for returning visitors. Stored only in this browser, and hidden
 * entirely for first-time visitors.
 */
export const RecentlyOpened = () => {
  const [recent, setRecent] = useState<RecentPodcast[]>([]);

  useEffect(() => {
    setRecent(readRecentPodcasts());
  }, []);

  if (recent.length === 0) return null;

  return (
    <section
      aria-labelledby="recent-heading"
      className="mx-auto w-full max-w-page px-6 pb-2 pt-14 text-left"
    >
      <div className="mb-[18px] flex items-baseline justify-between gap-3">
        <h2 id="recent-heading" className="text-xl font-semibold text-ink">
          Recently opened
        </h2>
        <button
          type="button"
          className="min-h-11 px-1 text-sm text-ink-muted hover:text-ink focus-visible:outline focus-visible:outline-2 focus-visible:outline-brand"
          onClick={() => {
            clearRecentPodcasts();
            setRecent([]);
          }}
        >
          Clear
        </button>
      </div>
      <ul className="scroll-row -mx-6 flex gap-4 overflow-x-auto px-6 pb-1.5">
        {recent.map((podcast) => (
          <li key={podcast.id} className="w-[260px] shrink-0 sm:w-[300px]">
            <Link
              href={`/podcasts/v2/${encodeURIComponent(podcast.id)}`}
              className="flex items-center gap-3.5 rounded-ds-lg border border-line bg-surface p-3 text-ink no-underline hover:border-line-strong focus-visible:outline focus-visible:outline-2 focus-visible:outline-brand"
            >
              {podcast.image ? (
                <img
                  src={podcast.image}
                  alt=""
                  width={56}
                  height={56}
                  loading="lazy"
                  className="h-14 w-14 shrink-0 rounded-ds-md bg-surface-muted object-cover"
                />
              ) : (
                <span
                  aria-hidden="true"
                  className="h-14 w-14 shrink-0 rounded-ds-md bg-inverse"
                />
              )}
              <span className="min-w-0 truncate text-[15px] font-semibold">
                {podcast.title}
              </span>
            </Link>
          </li>
        ))}
      </ul>
      <p className="mt-2.5 text-[13px] text-ink-subtle">
        Stored on this device only. No account needed.
      </p>
    </section>
  );
};
