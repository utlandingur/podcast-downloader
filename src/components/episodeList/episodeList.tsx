'use client';
import {
  Episode,
  EpisodeListItem,
  EpisodeSkeleton,
  type ToggleSelected,
} from '@/components/episodeList/episode';
import { cn } from '@/lib/utils';

type EpisodeListProps = {
  episodes: EpisodeListItem[];
  podcastId: string;
  podcastName: string;
  podcastImage?: string;
  selectedIds: ReadonlySet<number>;
  newIds?: ReadonlySet<number>;
  onToggleSelected: ToggleSelected;
  /** A new page is loading: dim the current one. */
  isFetching?: boolean;
};

/** One page of episodes (the view pages, so every row is rendered). */
export const EpisodeList = ({
  episodes,
  podcastId,
  podcastName,
  podcastImage,
  selectedIds,
  newIds,
  onToggleSelected,
  isFetching = false,
}: EpisodeListProps) => (
  <div
    aria-busy={isFetching}
    className={cn(
      '-mx-4 overflow-hidden border-y border-line bg-surface transition-opacity sm:mx-0 sm:rounded-ds-lg sm:border',
      isFetching && 'opacity-60',
    )}
  >
    {episodes.map(({ episode }, index) => (
      <Episode
        key={episode.id}
        podcastId={podcastId}
        podcastName={podcastName}
        podcastImage={podcastImage}
        episode={episode}
        showBorder={index !== episodes.length - 1}
        selected={selectedIds.has(episode.id)}
        isNew={newIds?.has(episode.id) ?? false}
        onToggleSelected={onToggleSelected}
      />
    ))}
  </div>
);

export const EpisodeListSkeleton = () => (
  <div
    className="-mx-4 overflow-hidden border-y border-line bg-surface sm:mx-0 sm:rounded-ds-lg sm:border"
    aria-busy="true"
    aria-label="Loading episodes"
  >
    {Array.from({ length: 6 }).map((_, i) => (
      <EpisodeSkeleton key={i} />
    ))}
  </div>
);
