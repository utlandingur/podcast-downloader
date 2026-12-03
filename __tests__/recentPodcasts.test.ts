/**
 * @jest-environment jsdom
 */
import {
  MAX_RECENT_PODCASTS,
  RECENT_PODCASTS_KEY,
  readRecentPodcasts,
  rememberRecentPodcast,
} from '../src/lib/recentPodcasts';

describe('recent podcasts', () => {
  beforeEach(() => localStorage.clear());

  test('newest first and no duplicates', () => {
    rememberRecentPodcast({ id: '1', title: 'One' });
    rememberRecentPodcast({ id: '2', title: 'Two' });
    rememberRecentPodcast({ id: '1', title: 'One' });
    expect(readRecentPodcasts().map((p) => p.id)).toEqual(['1', '2']);
  });

  test('keeps at most the cap', () => {
    for (let i = 0; i < MAX_RECENT_PODCASTS + 3; i += 1) {
      rememberRecentPodcast({ id: String(i), title: `Show ${i}` });
    }
    const recent = readRecentPodcasts();
    expect(recent).toHaveLength(MAX_RECENT_PODCASTS);
    expect(recent[0].id).toBe(String(MAX_RECENT_PODCASTS + 2));
  });

  test('ignores corrupt storage', () => {
    localStorage.setItem(RECENT_PODCASTS_KEY, '{not json');
    expect(readRecentPodcasts()).toEqual([]);
    localStorage.setItem(RECENT_PODCASTS_KEY, JSON.stringify([{ id: 3 }, { id: '4', title: 'Ok' }]));
    expect(readRecentPodcasts()).toEqual([{ id: '4', title: 'Ok' }]);
  });
});
