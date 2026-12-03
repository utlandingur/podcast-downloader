'use client';
import { memo, useEffect, useMemo, useRef } from 'react';
import { VariableSizeList, type VariableSizeListProps } from 'react-window';
import {
  Episode,
  EpisodeListItem,
  EpisodeSkeleton,
} from '@/components/episodeList/episode';
import { usePlayer } from '@/lib/player/store';
import { useMediaQuery } from '@/components/podcast/useMediaQuery';

type EpisodeListProps = {
  episodes: EpisodeListItem[];
  podcastId: string;
  podcastName: string;
  podcastImage?: string;
  selectedIds: ReadonlySet<number>;
  newIds?: ReadonlySet<number>;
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
      isNew={data.newIds?.has(episode.id) ?? false}
      onToggleSelected={data.onToggleSelected}
    />
  );
});
Row.displayName = 'EpisodeRow';

// Row heights: compact rows on wide screens (one meta line), room for a
// wrapped meta line on phones, and extra for the inline "Now playing" line.
const ROW_WIDE = 76;
const ROW_NARROW = 88;
const NOW_PLAYING_EXTRA = 26;
const MAX_LIST_HEIGHT = 640;

const VirtualList = VariableSizeList as unknown as React.ForwardRefExoticComponent<
  VariableSizeListProps<RowData> & React.RefAttributes<VariableSizeList<RowData>>
>;

export const EpisodeList = ({
  episodes,
  podcastId,
  podcastName,
  podcastImage,
  selectedIds,
  newIds,
  onToggleSelected,
}: EpisodeListProps) => {
  const numOfEps = episodes.length;
  const listRef = useRef<VariableSizeList<RowData>>(null);
  const isWide = useMediaQuery('(min-width: 640px)');
  const playingEpisodeId = usePlayer((state) =>
    state.track?.podcastId === podcastId ? state.track.episodeId : null,
  );
  const playingIndex = useMemo(
    () =>
      playingEpisodeId === null
        ? -1
        : episodes.findIndex(
            ({ episode }) => episode.id.toString() === playingEpisodeId,
          ),
    [episodes, playingEpisodeId],
  );

  const itemData = useMemo<RowData>(
    () => ({
      episodes,
      podcastId,
      podcastName,
      podcastImage,
      selectedIds,
      newIds,
      onToggleSelected,
    }),
    [
      episodes,
      podcastId,
      podcastName,
      podcastImage,
      selectedIds,
      newIds,
      onToggleSelected,
    ],
  );

  const getItemSize = (index: number) =>
    isWide
      ? ROW_WIDE + (index === playingIndex ? NOW_PLAYING_EXTRA : 0)
      : ROW_NARROW;

  // Row heights changed: let react-window measure again.
  useEffect(() => {
    listRef.current?.resetAfterIndex(0);
  }, [isWide, playingIndex, episodes]);

  let totalHeight = 0;
  for (let i = 0; i < numOfEps && totalHeight < MAX_LIST_HEIGHT; i += 1) {
    totalHeight += getItemSize(i);
  }

  return (
    <div className="-mx-4 overflow-hidden border-y border-line bg-surface sm:mx-0 sm:rounded-ds-lg sm:border">
      <VirtualList
        ref={listRef}
        height={Math.min(MAX_LIST_HEIGHT, totalHeight)}
        itemCount={numOfEps}
        itemSize={getItemSize}
        estimatedItemSize={isWide ? ROW_WIDE : ROW_NARROW}
        width={'100%'}
        itemData={itemData}
        style={{ overflowY: 'auto' }}
        key={numOfEps}
        itemKey={(index, data) => data.episodes[index].episode.id}
      >
        {Row as unknown as VariableSizeListProps<RowData>['children']}
      </VirtualList>
    </div>
  );
};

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
