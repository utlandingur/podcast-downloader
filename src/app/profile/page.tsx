import type { Metadata } from 'next';
import { Library } from '@/components/library/library';
import {
  LibraryEmpty,
  LibraryError,
  LibrarySignedOut,
} from '@/components/library/libraryStates';
import { fetchUser } from '@/lib/fetchUser';
import { getPodcastV2 } from '@/lib/api/podcasts';
import { getOptionalSession } from '@/lib/optionalSession';
import { lookupTrendingPodcasts } from '@/serverActions/lookupTrendingPodcasts';

export async function generateMetadata(): Promise<Metadata> {
  return {
    title: `Your library | Podcast To Mp3`,
    description: `Your followed podcasts, new episodes and recent downloads.`,
  };
}

const PageShell = ({ children }: { children: React.ReactNode }) => (
  <main className="mx-auto flex w-full max-w-page flex-col gap-6 px-6 pb-20 pt-10 text-left">
    {children}
  </main>
);

export default async function PodcastPage() {
  const session = await getOptionalSession();
  const user = session?.user;

  if (!user?.email) {
    return (
      <PageShell>
        <LibrarySignedOut />
      </PageShell>
    );
  }

  const dbUser = await fetchUser(user.email);
  if (dbUser.error) {
    console.error('Error fetching user:', dbUser.error);
    return (
      <PageShell>
        <LibraryError name={user?.name} />
      </PageShell>
    );
  }

  const favouritePodcastIds = (dbUser.user?.info ?? [])
    .filter((info) => info.favourited)
    .map((info) => info.podcast_id);

  const favouritePodcasts = await Promise.allSettled(
    favouritePodcastIds.map((id) => getPodcastV2(id)),
  );

  const successfulPodcasts = favouritePodcasts
    .filter((result) => result.status === 'fulfilled')
    .map((result) => result.value);

  const trending =
    successfulPodcasts.length === 0 ? await lookupTrendingPodcasts(4) : [];

  return (
    <PageShell>
      <Library
        favouritePodcasts={successfulPodcasts}
        initialInfo={dbUser.user?.info ?? []}
        emptyState={<LibraryEmpty trending={trending} />}
      />
    </PageShell>
  );
}
