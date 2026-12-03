import type { Metadata } from 'next';
import { redirect } from 'next/navigation';
import { geistSans, geistMono } from '../fonts';
import { Library } from '@/components/library/library';
import { fetchUser } from '@/lib/fetchUser';
import { getPodcastV2 } from '@/lib/api/podcasts';
import { PodcastSearchBar } from '@/components/podcastSearchBar';
import { cn } from '@/lib/utils';
import { getOptionalSession } from '@/lib/optionalSession';

export async function generateMetadata(): Promise<Metadata> {
  return {
    title: `Your library | Podcast To Mp3`,
    description: `Your followed podcasts, new episodes and recent downloads.`,
  };
}

export default async function PodcastPage() {
  const session = await getOptionalSession();
  const user = session?.user;

  if (!user?.email) {
    redirect('/');
  }

  const dbUser = await fetchUser(user.email);
  if (dbUser.error) {
    console.error('Error fetching user:', dbUser.error);
    setTimeout(() => {
      redirect('/');
    }, 5000);
    return (
      <main
        className={`flex flex-col gap-8 ${geistSans.variable} ${geistMono.variable} antialiased w-dvw h-full items-center justify-center sm:justify-center p-8 sm:px-4 text-center`}
      >
        <h1>Hi, {user?.name} </h1>
        <p>Sorry, there was an error fetching your profile!</p>
        <p>You will be redirected to the home page in 5 seconds.</p>
      </main>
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

  return (
    <main
      className={`flex flex-col gap-8 ${geistSans.variable} ${geistMono.variable} antialiased w-dvw h-full items-center justify-center sm:justify-center p-8 sm:px-4 text-center`}
    >
      <h1 className="text-2xl font-semibold">Your library</h1>
      <Library
        favouritePodcasts={successfulPodcasts}
        initialInfo={dbUser.user?.info ?? []}
      />
      <div className={cn('flex flex-col items-center gap-4 p-4')}>
        <h2 className={cn('text-lg')}>Find another podcast</h2>
        <PodcastSearchBar />
      </div>
    </main>
  );
}
