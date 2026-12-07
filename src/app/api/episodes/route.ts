import { lookupPodcastEpisodes, lookupPodcastEpisodesV2 } from '@/serverActions/lookupPodcastEpisodes';
import { NextRequest, NextResponse } from 'next/server';
import { getE2EMockEpisodes } from '@/lib/testMocks';
import {
  buildEpisodePage,
  episodesToRequest,
  parseEpisodePageQuery,
  PODCAST_INDEX_MAX,
  toEpisodePageParams,
  type EpisodePageQuery,
} from '@/lib/episodePaging';

const CACHE_HEADERS = {
  'Cache-Control': 'public, s-maxage=3000, stale-while-revalidate=300',
};
// Answers that depend on one visitor's downloads aren't shared.
const PRIVATE_HEADERS = { 'Cache-Control': 'private, no-store' };

const failed = (error: unknown) => {
  console.error('Error fetching episodes', error);
  return NextResponse.json(
    { error: 'Failed to fetch episodes' },
    { status: 502, headers: { 'Cache-Control': 'no-store' } },
  );
};

const episodePage = async (
  podcastId: string,
  query: EpisodePageQuery,
  countHint: number,
  headers: Record<string, string>,
) => {
  if (process.env.E2E_MOCKS === '1') {
    const all = getE2EMockEpisodes(podcastId);
    return NextResponse.json(
      buildEpisodePage({ fetched: all, requested: 1000, query, countHint }),
    );
  }
  try {
    const requested = episodesToRequest(query);
    const fetched = await lookupPodcastEpisodesV2(podcastId, {
      max: requested,
      since: query.since,
    });
    return NextResponse.json(
      buildEpisodePage({ fetched, requested, query, countHint }),
      { headers },
    );
  } catch (error) {
    return failed(error);
  }
};

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const podcastId = searchParams.get('id');
  const source = (searchParams.get('source') || 'v2').toLowerCase();

  if (!podcastId) {
    return NextResponse.json(
      { error: 'Missing podcastId parameter' },
      { status: 400 },
    );
  }

  // With `page`: one page of episodes. Without it: the whole list, as older
  // desktop app builds expect.
  const query = source === 'v1' ? null : parseEpisodePageQuery(searchParams);
  const countHint = Number(searchParams.get('count')) || 0;
  if (query) return episodePage(podcastId, query, countHint, CACHE_HEADERS);

  if (process.env.E2E_MOCKS === '1') {
    if (source === 'v1') return NextResponse.json([]);
    return NextResponse.json(getE2EMockEpisodes(podcastId));
  }

  try {
    if (source === 'v1') {
      return NextResponse.json(await lookupPodcastEpisodes(podcastId), {
        headers: CACHE_HEADERS,
      });
    }
    return NextResponse.json(await lookupPodcastEpisodesV2(podcastId), {
      headers: CACHE_HEADERS,
    });
  } catch (error) {
    return failed(error);
  }
}

/**
 * One page, asked for in the body. Used when hiding downloaded episodes: a
 * long list of ids would make the address too long for a GET.
 */
export async function POST(req: NextRequest) {
  const body = (await req.json().catch(() => null)) as {
    id?: unknown;
    count?: unknown;
    query?: Partial<Record<keyof EpisodePageQuery, unknown>>;
  } | null;
  const podcastId = typeof body?.id === 'string' ? body.id : '';
  const raw = body?.query;
  if (!podcastId || !raw || typeof raw !== 'object') {
    return NextResponse.json({ error: 'Missing id or query' }, { status: 400 });
  }
  // Rebuild the query through the same checks the GET address goes through.
  const params = toEpisodePageParams({
    page: Number(raw.page),
    perPage: Number(raw.perPage),
    q: typeof raw.q === 'string' ? raw.q : undefined,
    sort: raw.sort === 'oldest' ? 'oldest' : 'newest',
    exclude: Array.isArray(raw.exclude)
      ? raw.exclude.map(String).slice(0, PODCAST_INDEX_MAX * 2)
      : undefined,
    season: typeof raw.season === 'number' ? raw.season : undefined,
    since: typeof raw.since === 'number' ? raw.since : undefined,
  });
  const query = parseEpisodePageQuery(params);
  if (!query) {
    return NextResponse.json({ error: 'Missing page' }, { status: 400 });
  }
  return episodePage(podcastId, query, Number(body?.count) || 0, PRIVATE_HEADERS);
}
