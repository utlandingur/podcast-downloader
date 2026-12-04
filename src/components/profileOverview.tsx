import { Session } from 'next-auth';
import { PodcastList } from './podcastList/podcastList';
import type { PodcastV2 } from '@/types/podcasts';

type Props = {
  session: Session | null;
  favouritePodcasts: PodcastV2[];
};

export const ProfileOverview = ({ favouritePodcasts }: Props) => {
  return (
    <section
      aria-labelledby="favourites-heading"
      className="w-full max-w-[720px] text-left"
    >
      <h2
        id="favourites-heading"
        className="mb-3 text-xl font-semibold tracking-[-0.01em]"
      >
        Subscriptions
      </h2>
      <div className="overflow-hidden rounded-ds-lg border border-line">
        <PodcastList podcasts={favouritePodcasts} />
      </div>
    </section>
  );
};
