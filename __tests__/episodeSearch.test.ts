import { matchesEpisodeSearch } from '../src/lib/episodeSearch';

const episode = {
  title: 'Episode 12 (Part 2): Café stories',
  description: 'We talk to [guests] about coffee + travel',
};

describe('matchesEpisodeSearch', () => {
  test('treats regex characters as plain text instead of throwing', () => {
    for (const term of ['(', '[', '*', '+', '?', '\\', ')(', '(part']) {
      expect(() => matchesEpisodeSearch(episode, term)).not.toThrow();
    }
    expect(matchesEpisodeSearch(episode, '(Part 2)')).toBe(true);
    expect(matchesEpisodeSearch(episode, '[guests]')).toBe(true);
    expect(matchesEpisodeSearch(episode, 'coffee +')).toBe(true);
  });

  test('matches case- and accent-insensitively across title and description', () => {
    expect(matchesEpisodeSearch(episode, 'cafe')).toBe(true);
    expect(matchesEpisodeSearch(episode, 'TRAVEL')).toBe(true);
  });

  test('requires every word to appear', () => {
    expect(matchesEpisodeSearch(episode, 'coffee travel')).toBe(true);
    expect(matchesEpisodeSearch(episode, 'coffee tea')).toBe(false);
  });

  test('empty search matches everything', () => {
    expect(matchesEpisodeSearch(episode, '   ')).toBe(true);
  });
});
