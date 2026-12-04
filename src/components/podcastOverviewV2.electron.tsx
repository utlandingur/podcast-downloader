'use client';
import { EpisodesView } from '@/components/episodesView/episodesView';
import type { PodcastV2 } from '@/types/podcasts';
import { SupportStrip } from './supportStrip';
import { RememberRecentPodcast } from './recentlyOpened';
import { PodcastHeader } from './podcast/podcastHeader';
import { useSession } from '@/lib/authClient';

type PodcastOverviewV2Props = {
  podcast: PodcastV2;
  session?: unknown;
};

export const PodcastOverviewV2 = ({ podcast }: PodcastOverviewV2Props) => {
  const { data: session } = useSession();
  return (
    <>
      <RememberRecentPodcast
        id={podcast.id.toString()}
        title={podcast.title}
        image={podcast.image}
      />
      <EpisodesView
        podcastName={podcast.title}
        podcastId={podcast.id.toString()}
        podcastImage={podcast.image}
        episodeCount={podcast.episodeCount}
        isLoggedIn={!!session}
        renderHeader={({ newCount, selectNew }) => (
          <PodcastHeader
            podcast={podcast}
            isLoggedIn={!!session}
            newCount={newCount}
            onSelectNew={selectNew}
          />
        )}
      />
      <SupportStrip />
    </>
  );
};
