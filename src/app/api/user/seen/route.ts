import { NextRequest, NextResponse } from 'next/server';
import { findOrCreateUser, markPodcastSeen } from '@/serverActions/userActions';
import { getOptionalSession } from '@/lib/optionalSession';

export async function POST(req: NextRequest) {
  const session = await getOptionalSession();
  const email = session?.user?.email;

  const body = await req.json().catch(() => null);
  const podcastId = body?.podcastId;

  if (!podcastId || typeof podcastId !== 'string') {
    return NextResponse.json({ error: 'Missing podcastId' }, { status: 400 });
  }

  if (!email) {
    return NextResponse.json({ user: null }, { status: 200 });
  }

  try {
    const user = await findOrCreateUser(email);
    const updated = await markPodcastSeen(user, podcastId);
    return NextResponse.json({ user: updated });
  } catch (error) {
    console.error('Error marking podcast seen', error);
    return NextResponse.json(
      { error: 'Failed to mark podcast seen' },
      { status: 500 },
    );
  }
}
