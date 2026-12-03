'use server';
import type { PodcastV2 } from '@/types/podcasts';
import { getPodcastIndexHeaders } from '@/serverActions/getPodcastIndexHeaders';
import { parseLink } from '@/lib/podcastLinks';

export type ResolvedPodcastLink = {
  kind: 'apple' | 'rss' | 'spotify' | 'other-url' | 'not-a-link';
  podcasts: PodcastV2[];
};

const PODCAST_INDEX_BASE = 'https://api.podcastindex.org/api/1.0';

// Only Podcast Index is ever called: the link itself is passed to it as a
// query parameter and is never fetched by us (no SSRF).
const fetchFeed = async (
  path: string,
  params: Record<string, string>,
): Promise<PodcastV2[]> => {
  const url = new URL(`${PODCAST_INDEX_BASE}${path}`);
  Object.entries(params).forEach(([key, value]) =>
    url.searchParams.append(key, value),
  );
  const response = await fetch(url, {
    headers: await getPodcastIndexHeaders(),
    method: 'GET',
    next: { revalidate: 3600 },
  });
  if (!response.ok) return [];
  const data = await response.json().catch(() => null);
  const feed = data?.feed;
  // Podcast Index answers "not found" with an empty array or an empty object.
  if (!feed || Array.isArray(feed) || !feed.id) return [];
  return [feed as PodcastV2];
};

export const resolvePodcastLink = async (
  input: string,
): Promise<ResolvedPodcastLink> => {
  const link = parseLink(input);
  if (!link) return { kind: 'not-a-link', podcasts: [] };

  switch (link.kind) {
    case 'apple':
      return {
        kind: 'apple',
        podcasts: await fetchFeed('/podcasts/byitunesid', {
          id: link.itunesId,
        }),
      };
    case 'rss':
      return {
        kind: 'rss',
        podcasts: await fetchFeed('/podcasts/byfeedurl', { url: link.url }),
      };
    default:
      return { kind: link.kind, podcasts: [] };
  }
};
