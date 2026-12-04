import { lookupPodcastEpisodes, lookupPodcastEpisodesV2 } from '@/serverActions/lookupPodcastEpisodes';
import { NextRequest, NextResponse } from 'next/server';
import { getE2EMockEpisodes } from '@/lib/testMocks';
import {
  buildEpisodePage,
  episodesToRequest,
  parseEpisodePageQuery,
} from '@/lib/episodePaging';

const CACHE_HEADERS = {
  'Cache-Control': 'public, s-maxage=3000, stale-while-revalidate=300',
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

  if (process.env.E2E_MOCKS === '1') {
    if (source === 'v1') return NextResponse.json([]);
    const all = getE2EMockEpisodes(podcastId);
    if (!query) return NextResponse.json(all);
    return NextResponse.json(
      buildEpisodePage({ fetched: all, requested: 1000, query, countHint }),
    );
  }

  try {
    if (source === 'v1') {
      return NextResponse.json(await lookupPodcastEpisodes(podcastId), {
        headers: CACHE_HEADERS,
      });
    }
    if (!query) {
      return NextResponse.json(await lookupPodcastEpisodesV2(podcastId), {
        headers: CACHE_HEADERS,
      });
    }
    const requested = episodesToRequest(query);
    const fetched = await lookupPodcastEpisodesV2(podcastId, {
      max: requested,
      since: query.since,
    });
    return NextResponse.json(
      buildEpisodePage({ fetched, requested, query, countHint }),
      { headers: CACHE_HEADERS },
    );
  } catch (error) {
    console.error('Error fetching episodes', error);
    return NextResponse.json(
      { error: 'Failed to fetch episodes' },
      { status: 502, headers: { 'Cache-Control': 'no-store' } },
    );
  }
}
