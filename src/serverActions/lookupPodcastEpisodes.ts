'use server';
import type {
  PodcastEpisode,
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

export const lookupPodcastEpisodesV2 = async (
  id: string,
  start?: number,
): Promise<PodcastEpisodeV2[]> => {
  try {
    const url = new URL(
      'https://api.podcastindex.org/api/1.0/episodes/byfeedid',
    );
    url.searchParams.append('id', id);
    url.searchParams.append('start', start ? start.toString() : '0'); // Min 0
    url.searchParams.append('max', '1000'); // Podcast Index caps this at 1000
    // url.searchParams.append('fulltext', 'true'); // If present, return the full text value of any text fields (ex: description). If not provided, field value is truncated to 100 words.

    const response = await fetch(url, {
      next: { revalidate: 7200 },
      headers: await getPodcastIndexHeaders(),
      method: 'GET',
    });

    if (!response.ok) {
      return [];
    }

    const data = await response.json();

    if (!data.items || data.items.length === 0) {
      return [];
    }

    return data.items.map(toPodcastEpisodeV2);
  } catch (error) {
    console.error('Error fetching episodes', error);
  }
  return [];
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
