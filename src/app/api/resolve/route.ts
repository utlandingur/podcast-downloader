import { NextRequest, NextResponse } from 'next/server';
import { resolvePodcastLink } from '@/serverActions/resolvePodcastLink';
import { parseLink } from '@/lib/podcastLinks';
import { getE2EMockPodcast } from '@/lib/testMocks';

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const input = searchParams.get('url')?.trim();

  if (!input || input.length > 2048) {
    return NextResponse.json({ error: 'Missing or invalid url' }, { status: 400 });
  }

  if (process.env.E2E_MOCKS === '1') {
    const link = parseLink(input);
    if (link?.kind === 'apple') {
      const mock = getE2EMockPodcast(link.itunesId);
      return NextResponse.json({ kind: 'apple', podcasts: mock ? [mock] : [] });
    }
    if (link?.kind === 'spotify' && link.showId) {
      const mock = getE2EMockPodcast('123');
      return NextResponse.json({ kind: 'spotify', podcasts: mock ? [mock] : [] });
    }
    return NextResponse.json({ kind: link?.kind ?? 'not-a-link', podcasts: [] });
  }

  try {
    const result = await resolvePodcastLink(input);
    return NextResponse.json(result, {
      headers: { 'Cache-Control': 'public, s-maxage=3600' },
    });
  } catch (error) {
    console.error('Error resolving podcast link', error);
    return NextResponse.json(
      { error: 'Failed to resolve link' },
      { status: 500 },
    );
  }
}
