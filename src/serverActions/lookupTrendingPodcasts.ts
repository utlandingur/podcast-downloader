'use server';
import { getPodcastIndexHeaders } from './getPodcastIndexHeaders';

export type TrendingPodcast = {
  id: number;
  title: string;
  author?: string;
  image?: string;
};

type TrendingFeed = {
  id: number;
  title: string;
  author?: string;
  image?: string;
  artwork?: string;
};

/**
 * Podcast Index's trending list. Never throws: on any failure the homepage
 * simply leaves the Trending row out.
 */
export const lookupTrendingPodcasts = async (
  max = 12,
): Promise<TrendingPodcast[]> => {
  if (process.env.E2E_MOCKS === '1') return [];
  try {
    const url = new URL('https://api.podcastindex.org/api/1.0/podcasts/trending');
    url.searchParams.append('max', String(max));
    url.searchParams.append('lang', 'en');

    const response = await fetch(url, {
      next: { revalidate: 3600 },
      headers: await getPodcastIndexHeaders(),
      method: 'GET',
    });
    if (!response.ok) return [];

    const data = await response.json();
    if (!Array.isArray(data?.feeds)) return [];

    return data.feeds
      .filter((feed: TrendingFeed) => feed?.id && feed?.title)
      .map((feed: TrendingFeed) => ({
        id: feed.id,
        title: feed.title,
        author: feed.author || undefined,
        image: feed.artwork || feed.image || undefined,
      }));
  } catch (error) {
    console.error('Error fetching trending podcasts', error);
    return [];
  }
};
