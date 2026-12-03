import type { PlainPodcastStateType } from '@/models/user';
import type { PodcastV2 } from '@/types/podcasts';

export type LibrarySubscription = {
  podcast: PodcastV2;
  hasNew: boolean;
};

export type LibraryDownload = {
  podcastId: string;
  podcastTitle?: string;
  episodeId: string;
  title?: string;
  downloadedAt: Date;
};

const toTime = (value: unknown): number | null => {
  if (value === null || value === undefined) return null;
  const time = new Date(value as string | Date).getTime();
  return Number.isFinite(time) ? time : null;
};

/**
 * A podcast has new episodes when its newest episode came out after the user
 * last opened it. A podcast never opened since subscribing counts as seen, so
 * the badge doesn't light up for everything the first time.
 */
export const hasNewEpisodes = (
  podcast: Pick<PodcastV2, 'newestItemPubdate'>,
  state?: Pick<PlainPodcastStateType, 'last_seen_at'>,
): boolean => {
  const newest = toTime(podcast.newestItemPubdate);
  const seen = toTime(state?.last_seen_at);
  if (newest === null || seen === null) return false;
  return newest > seen;
};

/** Subscriptions with new episodes first, otherwise in the order given. */
export const getSubscriptions = (
  podcasts: PodcastV2[],
  info: PlainPodcastStateType[],
): LibrarySubscription[] => {
  const byId = new Map(info.map((state) => [state.podcast_id, state]));
  return podcasts
    .map((podcast) => ({
      podcast,
      hasNew: hasNewEpisodes(podcast, byId.get(podcast.id.toString())),
    }))
    .sort((a, b) => Number(b.hasNew) - Number(a.hasNew));
};

/** Most recent downloads across every podcast, newest first. */
export const getRecentDownloads = (
  info: PlainPodcastStateType[],
  podcasts: PodcastV2[],
  limit = 20,
): LibraryDownload[] => {
  const titles = new Map(podcasts.map((p) => [p.id.toString(), p.title]));
  return info
    .flatMap((state) =>
      (state.history ?? []).map((record) => ({
        podcastId: state.podcast_id,
        podcastTitle: titles.get(state.podcast_id),
        episodeId: record.episode_id,
        title: record.title ?? undefined,
        downloadedAt: new Date(record.downloaded_at),
      })),
    )
    .filter((item) => Number.isFinite(item.downloadedAt.getTime()))
    .sort((a, b) => b.downloadedAt.getTime() - a.downloadedAt.getTime())
    .slice(0, limit);
};
