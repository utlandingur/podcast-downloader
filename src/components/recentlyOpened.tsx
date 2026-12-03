'use client';
import { useEffect, useState } from 'react';
import {
  clearRecentPodcasts,
  readRecentPodcasts,
  rememberRecentPodcast,
  type RecentPodcast,
} from '@/lib/recentPodcasts';
import { PodcastTile } from './podcastTile';
import { Container } from './container';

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
    <section aria-labelledby="recent-heading" className="w-full">
      <Container className="mx-auto flex max-w-6xl flex-col gap-4 text-left md:px-6">
        <div className="flex items-baseline justify-between gap-4">
          <h2 id="recent-heading" className="text-xl font-semibold">
            Recently opened
          </h2>
          <button
            type="button"
            className="min-h-11 px-2 text-sm text-muted-foreground underline-offset-4 hover:underline"
            onClick={() => {
              clearRecentPodcasts();
              setRecent([]);
            }}
          >
            Clear
          </button>
        </div>
        <ul className="grid grid-cols-2 gap-3 sm:grid-cols-4 lg:grid-cols-8">
          {recent.map((podcast) => (
            <li key={podcast.id}>
              <PodcastTile
                id={podcast.id}
                title={podcast.title}
                image={podcast.image}
              />
            </li>
          ))}
        </ul>
      </Container>
    </section>
  );
};
