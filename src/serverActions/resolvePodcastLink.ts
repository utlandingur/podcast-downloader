'use server';
import type { PodcastV2 } from '@/types/podcasts';
import { getPodcastIndexHeaders } from '@/serverActions/getPodcastIndexHeaders';
import { parseLink } from '@/lib/podcastLinks';

export type ResolvedPodcastLink = {
  kind: 'apple' | 'rss' | 'spotify' | 'other-url' | 'not-a-link';
  podcasts: PodcastV2[];
};

const PODCAST_INDEX_BASE = 'https://api.podcastindex.org/api/1.0';

// The link the user typed is never fetched: it is only passed to Podcast Index
// as a query parameter, or (Spotify) reduced to a validated show id that we
// build Spotify's public oEmbed URL from ourselves (no SSRF).
const callPodcastIndex = async (
  path: string,
  params: Record<string, string>,
): Promise<Record<string, unknown> | null> => {
  const url = new URL(`${PODCAST_INDEX_BASE}${path}`);
  Object.entries(params).forEach(([key, value]) =>
    url.searchParams.append(key, value),
  );
  const response = await fetch(url, {
    headers: await getPodcastIndexHeaders(),
    method: 'GET',
    next: { revalidate: 3600 },
  });
  if (!response.ok) return null;
  return response.json().catch(() => null);
};

const fetchFeed = async (
  path: string,
  params: Record<string, string>,
): Promise<PodcastV2[]> => {
  const data = await callPodcastIndex(path, params);
  const feed = data?.feed as PodcastV2 | undefined;
  // Podcast Index answers "not found" with an empty array or an empty object.
  if (!feed || Array.isArray(feed) || !feed.id) return [];
  return [feed];
};

/** Spotify's public oEmbed gives the show's name; we then match it by title. */
export const fetchSpotifyShowTitle = async (
  showId: string,
): Promise<string | null> => {
  if (!/^[A-Za-z0-9]{22}$/.test(showId)) return null;
  const url = new URL('https://open.spotify.com/oembed');
  url.searchParams.set('url', `https://open.spotify.com/show/${showId}`);
  const response = await fetch(url, { next: { revalidate: 86400 } });
  if (!response.ok) return null;
  const data = await response.json().catch(() => null);
  const title = typeof data?.title === 'string' ? data.title.trim() : '';
  return title ? title.slice(0, 200) : null;
};

const findSpotifyShow = async (showId: string): Promise<PodcastV2[]> => {
  const title = await fetchSpotifyShowTitle(showId);
  if (!title) return [];
  const data = await callPodcastIndex('/search/bytitle', {
    q: title,
    max: '5',
  });
  const feeds = Array.isArray(data?.feeds) ? (data.feeds as PodcastV2[]) : [];
  return feeds.filter((feed) => feed?.id && !feed.dead);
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
    case 'spotify':
      return {
        kind: 'spotify',
        podcasts: link.showId ? await findSpotifyShow(link.showId) : [],
      };
    default:
      return { kind: link.kind, podcasts: [] };
  }
};
