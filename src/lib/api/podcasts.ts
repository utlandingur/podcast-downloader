import type {
  Podcast,
  PodcastEpisode,
  PodcastV2,
} from '@/types/podcasts';
import { apiGet, apiPost } from '@/lib/api/request';
import {
  toEpisodePageParams,
  type EpisodePage,
  type EpisodePageQuery,
} from '@/lib/episodePaging';

export const searchPodcastsV2 = async (
  term: string,
  limit = 6,
): Promise<PodcastV2[]> => {
  const res = await apiGet<PodcastV2[]>(
    `/api/search?term=${encodeURIComponent(term)}&limit=${limit}&source=v2`,
  );
  if (!res.ok || !res.data) {
    throw new Error('Failed to fetch podcast search results');
  }
  return res.data;
};

export type ResolvedLinkResponse = {
  kind: 'apple' | 'rss' | 'spotify' | 'other-url' | 'not-a-link';
  podcasts: PodcastV2[];
};

export const resolvePodcastLinkApi = async (
  url: string,
): Promise<ResolvedLinkResponse> => {
  const res = await apiGet<ResolvedLinkResponse>(
    `/api/resolve?url=${encodeURIComponent(url)}`,
  );
  if (!res.ok || !res.data) {
    throw new Error('Failed to resolve podcast link');
  }
  return res.data;
};

export const searchPodcastsV1 = async (
  term: string,
  limit = 6,
): Promise<Podcast[]> => {
  const res = await apiGet<Podcast[]>(
    `/api/search?term=${encodeURIComponent(term)}&limit=${limit}&source=v1`,
  );
  if (!res.ok || !res.data) {
    throw new Error('Failed to fetch podcast search results');
  }
  return res.data;
};

export const getPodcastV2 = async (id: string): Promise<PodcastV2> => {
  const res = await apiGet<PodcastV2>(
    `/api/podcast?id=${encodeURIComponent(id)}`,
  );
  if (!res.ok || !res.data) {
    throw new Error('Failed to fetch podcast information');
  }
  return res.data;
};

/** One page of a show's episodes, filtered and sorted on the server. */
export const getEpisodePage = async (
  id: string,
  query: EpisodePageQuery,
  /** The show's episode count, used as the total until the end is reached. */
  countHint?: number,
): Promise<EpisodePage> => {
  // Hidden episodes go in a POST body: hundreds of ids won't fit in an address.
  let res;
  if (query.exclude?.length) {
    res = await apiPost<EpisodePage>('/api/episodes', {
      id,
      count: countHint || undefined,
      query,
    });
  } else {
    const params = toEpisodePageParams(query);
    params.set('id', id);
    if (countHint) params.set('count', String(countHint));
    res = await apiGet<EpisodePage>(`/api/episodes?${params.toString()}`);
  }
  if (!res.ok || !res.data) {
    throw new Error('Failed to fetch episodes');
  }
  return res.data;
};

export const getPodcastEpisodesV1 = async (
  id: string,
): Promise<PodcastEpisode[]> => {
  const res = await apiGet<PodcastEpisode[]>(
    `/api/episodes?id=${encodeURIComponent(id)}&source=v1`,
  );
  if (!res.ok || !res.data) {
    return [];
  }
  return res.data.length > 1 ? res.data.slice(1) : [];
};
