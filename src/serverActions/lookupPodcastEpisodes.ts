'use server';
import type {
  PodcastEpisode,
  PodcastEpisodeResponseV2,
  PodcastEpisodeV2,
} from '@/types/podcasts';
import { getPodcastIndexHeaders } from './getPodcastIndexHeaders';
import { toPodcastEpisodeV2 } from '@/lib/episodeMapping';

export const lookupPodcastEpisodes = async (
  collectionId: string,
): Promise<PodcastEpisode[]> => {
  const url = `https://itunes.apple.com/lookup?id=${collectionId}&entity=podcastEpisode`;
  const response = await fetch(url, { next: { revalidate: 7200 } });

  const data = await response.json();
  const results: PodcastEpisode[] = data.results;

  return results;
};

// Full lists can pass Next's 2 MB fetch-cache limit, so keep recent ones here
// too: searching a show fires one request per (debounced) keystroke.
const FULL_LIST_TTL_MS = 10 * 60 * 1000;
const FULL_LIST_CACHE_SIZE = 30;
const fullLists = new Map<string, { at: number; items: PodcastEpisodeV2[] }>();

const fetchEpisodesOnce = async (id: string, max: number, since?: number) => {
  const url = new URL('https://api.podcastindex.org/api/1.0/episodes/byfeedid');
  url.searchParams.append('id', id);
  url.searchParams.append('max', String(Math.min(Math.max(max, 1), 1000)));
  if (since !== undefined) {
    // Podcast Index takes seconds.
    url.searchParams.append('since', String(Math.floor(since / 1000)));
  }
  const response = await fetch(url, {
    // The auth headers change every second, so Next's fetch cache can't help;
    // the CDN caches the route's answer instead.
    cache: 'no-store',
    headers: await getPodcastIndexHeaders(),
    method: 'GET',
    signal: AbortSignal.timeout(10_000),
  });
  if (!response.ok) {
    throw new Error(`Podcast Index answered ${response.status} for feed ${id}`);
  }
  const data = await response.json();
  return ((data.items ?? []) as PodcastEpisodeResponseV2[]).map(toPodcastEpisodeV2);
};

/**
 * Newest-first episodes of a feed from Podcast Index. It has no offset, so
 * paging asks for the newest `max` (up to 1000) and slices.
 *
 * Throws when Podcast Index can't be reached, so a failure is never mistaken
 * for (and cached as) a show with no episodes. It tries twice first.
 */
export const lookupPodcastEpisodesV2 = async (
  id: string,
  { max = 1000, since }: { max?: number; since?: number } = {},
): Promise<PodcastEpisodeV2[]> => {
  const cacheable = max >= 1000 && since === undefined;
  if (cacheable) {
    const hit = fullLists.get(id);
    if (hit && Date.now() - hit.at < FULL_LIST_TTL_MS) return hit.items;
  }
  let items: PodcastEpisodeV2[];
  try {
    items = await fetchEpisodesOnce(id, max, since);
  } catch (error) {
    console.warn('Retrying episodes after', error);
    items = await fetchEpisodesOnce(id, max, since);
  }
  if (cacheable && items.length > 0) {
    fullLists.delete(id);
    fullLists.set(id, { at: Date.now(), items });
    if (fullLists.size > FULL_LIST_CACHE_SIZE) {
      const oldest = fullLists.keys().next().value;
      if (oldest !== undefined) fullLists.delete(oldest);
    }
  }
  return items;
};

const oneMonthAgo = Math.floor(Date.now() / 1000) - 2592000; // 30 days ago

export const lookupRecentPodcastEpisodes = async (
  id: string,
): Promise<PodcastEpisodeV2[]> => {
  try {
    const url = new URL(
      'https://api.podcastindex.org/api/1.0/episodes/byfeedid',
    );
    url.searchParams.append('id', id);
    url.searchParams.append('max', '1000'); // Fetch up to 100
    url.searchParams.append('since', `${oneMonthAgo}`);

    const response = await fetch(url, {
      next: { revalidate: 7200 },
      headers: await getPodcastIndexHeaders(),
      method: 'GET',
    });

    if (!response.ok) return [];

    const data = await response.json();
    if (!data.items || data.items.length === 0) return [];

    return data.items.map(toPodcastEpisodeV2);
  } catch (error) {
    console.error('Error fetching recent episodes', error);
    return [];
  }
};

export const lookupOlderPodcastEpisodes = async (
  id: string,
  lastTimestamp?: number,
): Promise<PodcastEpisodeV2[]> => {
  try {
    const url = new URL(
      'https://api.podcastindex.org/api/1.0/episodes/byfeedid',
    );
    url.searchParams.append('id', id);
    url.searchParams.append('max', '1000'); // Podcast Index caps this at 1000
    url.searchParams.append('before', `${lastTimestamp ?? oneMonthAgo}`); // Default: Before last month

    const response = await fetch(url, {
      next: { revalidate: 300 },
      headers: await getPodcastIndexHeaders(),
      method: 'GET',
    });

    if (!response.ok) return [];

    const data = await response.json();
    if (!data.items || data.items.length === 0) return [];

    return data.items.map(toPodcastEpisodeV2);
  } catch (error) {
    console.error('Error fetching older episodes', error);
    return [];
  }
};
