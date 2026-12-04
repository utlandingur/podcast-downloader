import type { PodcastEpisodeV2 } from '@/types/podcasts';
import { matchesEpisodeSearch } from '@/lib/episodeSearch';

/** Podcast Index returns at most this many episodes for one feed. */
export const PODCAST_INDEX_MAX = 1000;
export const DEFAULT_PER_PAGE = 50;
export const MAX_PER_PAGE = 100;

export type EpisodeSort = 'newest' | 'oldest';

export type EpisodePageQuery = {
  page: number;
  perPage: number;
  /** Words to find in titles and descriptions. */
  q?: string;
  sort?: EpisodeSort;
  /** Episode ids to leave out (e.g. ones already downloaded). */
  exclude?: string[];
  season?: number;
  /** Only episodes published after this time (ms since epoch). */
  since?: number;
};

export type EpisodePage = {
  items: PodcastEpisodeV2[];
  /** Episodes matching the query, across every page. */
  total: number;
  page: number;
  perPage: number;
  /** The show has more episodes than Podcast Index will list. */
  capped: boolean;
  /** A later page has (or may have) more episodes. */
  hasMore: boolean;
};

const clampInt = (value: string | null, min: number, max: number) => {
  const parsed = Number.parseInt(value ?? '', 10);
  if (!Number.isFinite(parsed)) return null;
  return Math.min(Math.max(parsed, min), max);
};

/** Reads a paged query from a URL. No `page` means the old "everything" call. */
export const parseEpisodePageQuery = (
  params: URLSearchParams,
): EpisodePageQuery | null => {
  const page = clampInt(params.get('page'), 1, PODCAST_INDEX_MAX);
  if (page === null) return null;
  const q = params.get('q')?.trim().slice(0, 200) || undefined;
  const exclude = (params.get('exclude') ?? '')
    .split(',')
    .map((id) => id.trim())
    .filter(Boolean);
  const season = clampInt(params.get('season'), 0, 100_000) ?? undefined;
  const since = Number(params.get('since'));
  return {
    page,
    perPage: clampInt(params.get('perPage'), 1, MAX_PER_PAGE) ?? DEFAULT_PER_PAGE,
    q,
    sort: params.get('sort') === 'oldest' ? 'oldest' : 'newest',
    exclude: exclude.length ? exclude : undefined,
    season,
    since: Number.isFinite(since) && since > 0 ? since : undefined,
  };
};

export const toEpisodePageParams = (query: EpisodePageQuery) => {
  const params = new URLSearchParams({
    page: String(query.page),
    perPage: String(query.perPage),
  });
  if (query.q?.trim()) params.set('q', query.q.trim());
  if (query.sort === 'oldest') params.set('sort', 'oldest');
  if (query.exclude?.length) params.set('exclude', query.exclude.join(','));
  if (query.season !== undefined) params.set('season', String(query.season));
  if (query.since !== undefined) params.set('since', String(query.since));
  return params;
};

/**
 * Whether answering needs the show's whole list. Newest-first pages with no
 * filters only need the newest `page × perPage` episodes.
 */
export const needsFullList = (query: EpisodePageQuery) =>
  query.sort === 'oldest' ||
  Boolean(query.q?.trim()) ||
  Boolean(query.exclude?.length) ||
  query.season !== undefined;

/** Filters, sorts and slices a newest-first list of episodes. */
export const pageEpisodes = (
  newestFirst: PodcastEpisodeV2[],
  query: EpisodePageQuery,
): { items: PodcastEpisodeV2[]; total: number } => {
  const exclude = new Set(query.exclude ?? []);
  const q = query.q?.trim() ?? '';
  const matching = newestFirst.filter((episode) => {
    if (exclude.has(String(episode.id))) return false;
    if (query.season !== undefined && episode.seasonNumber !== query.season) {
      return false;
    }
    if (
      query.since !== undefined &&
      !(new Date(episode.datePublished).getTime() > query.since)
    ) {
      return false;
    }
    return q ? matchesEpisodeSearch(episode, q) : true;
  });
  const sorted = query.sort === 'oldest' ? matching.toReversed() : matching;
  const start = (query.page - 1) * query.perPage;
  return {
    items: sorted.slice(start, start + query.perPage),
    total: sorted.length,
  };
};

/**
 * Builds the page response. `fetched` is what Podcast Index returned when
 * asked for `requested` episodes; `countHint` is the show's own episode count.
 */
export const buildEpisodePage = ({
  fetched,
  requested,
  query,
  countHint,
}: {
  fetched: PodcastEpisodeV2[];
  requested: number;
  query: EpisodePageQuery;
  countHint: number;
}): EpisodePage => {
  const { items, total } = pageEpisodes(fetched, query);
  const reachedEnd = fetched.length < requested;
  const partial = !needsFullList(query) && query.since === undefined;
  // A newest-first page only fetched the newest few: the rest of the count
  // comes from the show's own episode count, until we reach the end.
  // The count can lag the feed (or be missing), so whether there's more
  // comes from what Podcast Index returned, not from the count.
  const unknownEnd = partial && !reachedEnd;
  const resolvedTotal = unknownEnd
    ? Math.min(Math.max(countHint, fetched.length), PODCAST_INDEX_MAX)
    : total;
  const shownSoFar = query.page * query.perPage;
  const hasMore = unknownEnd
    ? shownSoFar < PODCAST_INDEX_MAX
    : shownSoFar < total;
  return {
    items,
    total: resolvedTotal,
    page: query.page,
    perPage: query.perPage,
    capped: countHint > PODCAST_INDEX_MAX,
    hasMore,
  };
};

/** How many episodes to ask Podcast Index for. */
export const episodesToRequest = (query: EpisodePageQuery) =>
  needsFullList(query) || query.since !== undefined
    ? PODCAST_INDEX_MAX
    : Math.min(query.page * query.perPage, PODCAST_INDEX_MAX);
