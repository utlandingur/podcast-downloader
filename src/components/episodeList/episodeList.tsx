'use client';
import { memo, useMemo } from 'react';
import { FixedSizeList, type FixedSizeListProps } from 'react-window';
import {
  Episode,
  EpisodeListItem,
  EpisodeSkeleton,
} from '@/components/episodeList/episode';

type EpisodeListProps = {
  episodes: EpisodeListItem[];
  podcastId: string;
  podcastName: string;
  podcastImage?: string;
  selectedIds: ReadonlySet<number>;
  onToggleSelected: (id: number) => void;
  isLoading?: boolean;
};

type RowData = Omit<EpisodeListProps, 'isLoading'>;

type RowProps = {
  index: number; // The index of the item in the list.
  style: React.CSSProperties; // Positioning from react-window.
  data: RowData; // Passed as `itemData` to the list.
};

// Defined outside the list so react-window keeps rows mounted across renders
// (otherwise ticking a checkbox would remount every row and lose focus).
const Row = memo(({ index, style, data }: RowProps) => {
  const { episode } = data.episodes[index];
  return (
    <Episode
      podcastId={data.podcastId}
      podcastName={data.podcastName}
      podcastImage={data.podcastImage}
      episode={episode}
      style={style}
      showBorder={index !== data.episodes.length - 1}
      selected={data.selectedIds.has(episode.id)}
      onToggleSelected={data.onToggleSelected}
    />
  );
});
Row.displayName = 'EpisodeRow';

const ITEM_SIZE = 176;

const VirtualList = FixedSizeList as unknown as React.ComponentType<
  FixedSizeListProps<RowData>
>;

export const EpisodeList = ({
  episodes,
  podcastId,
  podcastName,
  podcastImage,
  selectedIds,
  onToggleSelected,
}: EpisodeListProps) => {
  const numOfEps = episodes.length;
  const itemData = useMemo<RowData>(
    () => ({
      episodes,
      podcastId,
      podcastName,
      podcastImage,
      selectedIds,
      onToggleSelected,
    }),
    [episodes, podcastId, podcastName, podcastImage, selectedIds, onToggleSelected],
  );

  return (
    <div className="rounded-2xl border border-border/70 bg-muted/30 p-1 sm:p-2 shadow-sm overflow-hidden">
      <VirtualList
        height={Math.min(620, ITEM_SIZE * numOfEps)}
        itemCount={numOfEps}
        itemSize={ITEM_SIZE}
        width={'100%'}
        itemData={itemData}
        style={{
          overflowY: 'scroll',
          scrollbarWidth: 'none', // Firefox: hide scrollbar
          msOverflowStyle: 'none', // Old Edge: hide scrollbar
        }}
        key={numOfEps}
        itemKey={(index, data) => data.episodes[index].episode.id}
      >
        {Row as unknown as FixedSizeListProps<RowData>['children']}
      </VirtualList>
    </div>
  );
};

export const EpisodeListSkeleton = () => {
  const skeletones = Array.from({ length: 5 }).map((_, i) => (
    <EpisodeSkeleton key={i} />
  ));
  return (
    <div className="rounded-2xl border border-border/70 bg-muted/30 p-1 sm:p-2 shadow-sm">
      {skeletones}
    </div>
  );
};
