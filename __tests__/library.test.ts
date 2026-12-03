import {
  getRecentDownloads,
  getSubscriptions,
  hasNewEpisodes,
} from '../src/lib/library';
import type { PodcastV2 } from '../src/types/podcasts';

const podcast = (id: number, newest: string): PodcastV2 =>
  ({ id, title: `Show ${id}`, newestItemPubdate: new Date(newest) }) as PodcastV2;

describe('library', () => {
  test('hasNewEpisodes compares newest episode with last visit', () => {
    const p = podcast(1, '2026-12-02T00:00:00Z');
    expect(hasNewEpisodes(p, { last_seen_at: new Date('2026-12-01') })).toBe(true);
    expect(hasNewEpisodes(p, { last_seen_at: new Date('2026-12-03') })).toBe(false);
    // Never visited: no badge rather than a badge on everything.
    expect(hasNewEpisodes(p, undefined)).toBe(false);
    expect(hasNewEpisodes(p, { last_seen_at: null })).toBe(false);
    // Serialised dates from the API are strings.
    expect(
      hasNewEpisodes(p, { last_seen_at: '2026-11-30' as unknown as Date }),
    ).toBe(true);
  });

  test('getSubscriptions puts podcasts with new episodes first', () => {
    const subs = getSubscriptions(
      [podcast(1, '2026-12-01'), podcast(2, '2026-12-05')],
      [
        { podcast_id: '1', last_seen_at: new Date('2026-12-04') },
        { podcast_id: '2', last_seen_at: new Date('2026-12-04') },
      ] as never,
    );
    expect(subs.map((s) => [s.podcast.id, s.hasNew])).toEqual([
      [2, true],
      [1, false],
    ]);
  });

  test('getRecentDownloads merges history newest first with titles', () => {
    const items = getRecentDownloads(
      [
        {
          podcast_id: '1',
          history: [
            { episode_id: 'a', title: 'A', downloaded_at: '2026-12-01' },
            { episode_id: 'b', downloaded_at: 'not a date' },
          ],
        },
        {
          podcast_id: '9',
          history: [{ episode_id: 'c', title: 'C', downloaded_at: '2026-12-02' }],
        },
        { podcast_id: '3' },
      ] as never,
      [podcast(1, '2026-12-01')],
    );
    expect(items.map((i) => [i.episodeId, i.podcastTitle])).toEqual([
      ['c', undefined],
      ['a', 'Show 1'],
    ]);
  });
});
