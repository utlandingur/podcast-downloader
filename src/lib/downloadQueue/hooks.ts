'use client';
import { useShallow } from 'zustand/react/shallow';
import { queueKey, useDownloadQueue, type QueueItem } from './store';

/** Episode ids of this podcast that finished downloading via the queue. */
export const useQueueDoneEpisodeIds = (podcastId: string): string[] =>
  useDownloadQueue(
    useShallow((state) =>
      state.items
        .filter((item) => item.podcastId === podcastId && item.status === 'done')
        .map((item) => item.episodeId),
    ),
  );

/** The queue entry for one episode, if it's in Downloads. */
export const useQueueItem = (
  podcastId: string,
  episodeId: string,
): QueueItem | undefined => {
  const key = queueKey(podcastId, episodeId);
  return useDownloadQueue((state) =>
    state.items.find((item) => item.key === key),
  );
};
