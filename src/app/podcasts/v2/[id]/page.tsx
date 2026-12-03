import type { Metadata } from 'next';
import { getPodcastV2 } from '@/lib/api/podcasts';
import { PodcastOverviewV2 } from '@/components/podcastOverviewV2';
import { getOptionalSession } from '@/lib/optionalSession';

type Params = Promise<{
  id: string;
}>;

export async function generateMetadata({
  params,
}: {
  params: Params;
}): Promise<Metadata> {
  const id = (await params).id;

  const podcast = await getPodcastV2(id);

  if (!podcast) {
    return {
      title: 'Podcast not found',
      description: "The podcast you're looking for could not be found.",
    };
  }
  const { title } = podcast;

  return {
    title: `Download ${title} podcast episodes`,
    description: `View and download episodes from ${title}.`,
  };
}

export default async function PodcastPage({ params }: { params: Params }) {
  const id = (await params).id;

  const decodedId = decodeURIComponent(id);

  if (!decodedId) return <div>Page not found</div>;

  const podcast = await getPodcastV2(id);

  const session = await getOptionalSession();

  return (
    <main className="flex w-full flex-1 flex-col bg-surface text-ink">
      <PodcastOverviewV2 podcast={podcast} session={session} />
    </main>
  );
}
