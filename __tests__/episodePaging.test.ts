import {
  buildEpisodePage,
  episodesToRequest,
  pageEpisodes,
  parseEpisodePageQuery,
  toEpisodePageParams,
  type EpisodePageQuery,
} from '../src/lib/episodePaging';
import type { PodcastEpisodeV2 } from '../src/types/podcasts';

// Newest first, as Podcast Index returns them.
const episodes: PodcastEpisodeV2[] = Array.from({ length: 7 }, (_, i) => ({
  id: 7 - i,
  title: `Episode ${7 - i}${i === 2 ? ' about octopuses' : ''}`,
  description: '',
  datePublished: new Date(Date.UTC(2026, 0, 7 - i)),
  episodeNumber: 7 - i,
  seasonNumber: 7 - i > 4 ? 2 : 1,
  episodeUrl: `https://x/${7 - i}.mp3`,
}));
const ids = (list: PodcastEpisodeV2[]) => list.map((e) => e.id);
const q = (overrides: Partial<EpisodePageQuery>): EpisodePageQuery => ({
  page: 1,
  perPage: 3,
  ...overrides,
});

describe('pageEpisodes', () => {
  test('slices pages, newest first', () => {
    expect(ids(pageEpisodes(episodes, q({ page: 1 })).items)).toEqual([7, 6, 5]);
    expect(ids(pageEpisodes(episodes, q({ page: 3 })).items)).toEqual([1]);
    expect(pageEpisodes(episodes, q({})).total).toBe(7);
  });

  test('oldest first reverses before slicing', () => {
    expect(ids(pageEpisodes(episodes, q({ sort: 'oldest' })).items)).toEqual([1, 2, 3]);
  });

  test('search, exclude, season and since filter before counting', () => {
    expect(pageEpisodes(episodes, q({ q: 'OCTOPUS' }))).toMatchObject({ total: 1 });
    expect(ids(pageEpisodes(episodes, q({ exclude: ['7', '6'] })).items)).toEqual([5, 4, 3]);
    expect(pageEpisodes(episodes, q({ season: 2 })).total).toBe(3);
    const since = Date.UTC(2026, 0, 5);
    expect(ids(pageEpisodes(episodes, q({ since })).items)).toEqual([7, 6]);
  });
});

describe('buildEpisodePage', () => {
  test('a newest-first page uses the show count until the end is reached', () => {
    const query = q({ page: 1 });
    const fetched = episodes.slice(0, episodesToRequest(query));
    expect(episodesToRequest(query)).toBe(3);
    expect(
      buildEpisodePage({ fetched, requested: 3, query, countHint: 40 }),
    ).toMatchObject({ total: 40, capped: false });
    // Asked for 9, got 7: that's every episode.
    expect(
      buildEpisodePage({ fetched: episodes, requested: 9, query: q({ page: 3 }), countHint: 40 }).total,
    ).toBe(7);
  });

  test('more pages are offered even when the show count is behind the feed', () => {
    // Count says 3 (or is missing), but Podcast Index filled the batch.
    const fetched = episodes.slice(0, 6);
    for (const countHint of [3, 0]) {
      expect(
        buildEpisodePage({ fetched, requested: 6, query: q({ page: 2 }), countHint }),
      ).toMatchObject({ hasMore: true, total: 6 });
    }
    // Fewer than asked for: the end, whatever the count says.
    expect(
      buildEpisodePage({ fetched: episodes, requested: 9, query: q({ page: 3 }), countHint: 40 }),
    ).toMatchObject({ hasMore: false, total: 7 });
    // Full lists know exactly.
    expect(
      buildEpisodePage({ fetched: episodes, requested: 1000, query: q({ sort: 'oldest', page: 2 }), countHint: 0 }).hasMore,
    ).toBe(true);
    expect(
      buildEpisodePage({ fetched: episodes, requested: 1000, query: q({ sort: 'oldest', page: 3 }), countHint: 0 }).hasMore,
    ).toBe(false);
  });

  test('filtered queries need the whole list and count exactly', () => {
    const query = q({ q: 'episode' });
    expect(episodesToRequest(query)).toBe(1000);
    expect(
      buildEpisodePage({ fetched: episodes, requested: 1000, query, countHint: 40 }).total,
    ).toBe(7);
  });

  test('shows with more than 1000 episodes are marked capped', () => {
    expect(
      buildEpisodePage({ fetched: episodes, requested: 3, query: q({}), countHint: 2400 }),
    ).toMatchObject({ total: 1000, capped: true });
  });
});

describe('query params', () => {
  test('round-trip through the URL', () => {
    const query: EpisodePageQuery = {
      page: 2,
      perPage: 50,
      q: 'money',
      sort: 'oldest',
      exclude: ['1', '2'],
      season: 3,
      since: 1700000000000,
    };
    expect(parseEpisodePageQuery(toEpisodePageParams(query))).toEqual(query);
  });

  test('no page means the legacy full list, and limits are clamped', () => {
    expect(parseEpisodePageQuery(new URLSearchParams('id=1'))).toBeNull();
    expect(
      parseEpisodePageQuery(new URLSearchParams('page=0&perPage=5000')),
    ).toMatchObject({ page: 1, perPage: 100 });
  });
});
