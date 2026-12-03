import { NextRequest, NextResponse } from 'next/server';
import { addDownloadedEpisode, findOrCreateUser } from '@/serverActions/userActions';
import { getOptionalSession } from '@/lib/optionalSession';

export async function POST(req: NextRequest) {
  const session = await getOptionalSession();
  const email = session?.user?.email;

  const body = await req.json().catch(() => null);
  const podcastId = body?.podcastId;
  const episodeId = body?.episodeId;
  const title =
    typeof body?.title === 'string' ? body.title.slice(0, 300) : undefined;

  if (!podcastId || !episodeId) {
    return NextResponse.json(
      { error: 'Missing podcastId or episodeId' },
      { status: 400 },
    );
  }

  if (!email) {
    return NextResponse.json({ user: null }, { status: 200 });
  }

  try {
    const user = await findOrCreateUser(email);
    const updated = await addDownloadedEpisode(
      user,
      podcastId,
      episodeId,
      title,
    );
    return NextResponse.json({ user: updated });
  } catch (error) {
    console.error('Error updating downloaded episodes', error);
    return NextResponse.json(
      { error: 'Failed to update downloads' },
      { status: 500 },
    );
  }
}
