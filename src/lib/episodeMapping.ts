import type {
  PodcastEpisodeResponseV2,
  PodcastEpisodeV2,
} from '@/types/podcasts';

const positiveNumber = (value: unknown): number | null => {
  const n = Number(value);
  return Number.isFinite(n) && n > 0 ? n : null;
};

export const toPodcastEpisodeV2 = (
  item: PodcastEpisodeResponseV2,
): PodcastEpisodeV2 => ({
  id: item.id,
  title: item.title,
  description: item.description,
  datePublished: new Date(Number(item.datePublished) * 1000), // unix timestamp
  episodeNumber: item.episode,
  seasonNumber: positiveNumber(item.season),
  durationSeconds: positiveNumber(item.duration),
  sizeBytes: positiveNumber(item.enclosureLength),
  fileType: item.enclosureType || null,
  episodeUrl: item.enclosureUrl,
});
