import type { PodcastEpisodeV2 } from '@/types/podcasts';

const normalise = (value: string) =>
  value
    .replace(/<[^>]*>/g, ' ')
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase();

/**
 * Plain-text episode search over titles and descriptions.
 * Every word typed must appear somewhere; punctuation such as "(" is literal,
 * so user input can never break the filter.
 */
export const matchesEpisodeSearch = (
  episode: Pick<PodcastEpisodeV2, 'title' | 'description'>,
  searchTerm: string,
): boolean => {
  const words = normalise(searchTerm).split(/\s+/).filter(Boolean);
  if (words.length === 0) return true;
  const haystack = normalise(
    `${episode.title ?? ''} ${episode.description ?? ''}`,
  );
  return words.every((word) => haystack.includes(word));
};
