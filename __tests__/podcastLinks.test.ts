import { describeLink, isResolvableLink, parseLink } from '../src/lib/podcastLinks';

describe('parseLink', () => {
  test('plain search terms are not links', () => {
    for (const term of ['history', 'the daily', 'a.b c', '', '   ', 'id123456']) {
      expect(parseLink(term)).toBeNull();
    }
  });

  test('Apple Podcasts show links give the iTunes id', () => {
    expect(
      parseLink('https://podcasts.apple.com/gb/podcast/the-rest-is-history/id1537788786'),
    ).toEqual({ kind: 'apple', itunesId: '1537788786' });
    expect(
      parseLink('https://podcasts.apple.com/us/podcast/some-show/id1200361736?i=1000650000000'),
    ).toEqual({ kind: 'apple', itunesId: '1200361736' });
    expect(parseLink('podcasts.apple.com/podcast/id123456789')).toEqual({
      kind: 'apple',
      itunesId: '123456789',
    });
    expect(parseLink('https://itunes.apple.com/podcast?id=987654')).toEqual({
      kind: 'apple',
      itunesId: '987654',
    });
  });

  test('Apple links without an id are other urls', () => {
    expect(parseLink('https://podcasts.apple.com/gb/browse')).toEqual({
      kind: 'other-url',
    });
  });

  test('Spotify links are flagged', () => {
    expect(parseLink('https://open.spotify.com/show/4rOoJ6Egrf8K2IrywzwOMk?si=x')).toEqual({
      kind: 'spotify',
      showId: '4rOoJ6Egrf8K2IrywzwOMk',
    });
    expect(
      parseLink('https://open.spotify.com/intl-de/show/4rOoJ6Egrf8K2IrywzwOMk'),
    ).toEqual({ kind: 'spotify', showId: '4rOoJ6Egrf8K2IrywzwOMk' });
    expect(parseLink('https://open.spotify.com/episode/4rOoJ6Egrf8K2IrywzwOMk')).toEqual({
      kind: 'spotify',
    });
    expect(parseLink('spotify.link/abc')).toEqual({ kind: 'spotify' });
    expect(isResolvableLink({ kind: 'spotify' })).toBe(false);
    expect(isResolvableLink({ kind: 'spotify', showId: 'x' })).toBe(true);
  });

  test('other http(s) urls are treated as feeds', () => {
    expect(parseLink('https://feeds.example.com/show.xml')).toEqual({
      kind: 'rss',
      url: 'https://feeds.example.com/show.xml',
    });
    expect(parseLink('feeds.example.com/rss')).toEqual({
      kind: 'rss',
      url: 'https://feeds.example.com/rss',
    });
  });

  test('non-http schemes and junk are not links', () => {
    for (const term of [
      'javascript:alert(1)',
      'file:///etc/passwd',
      'ftp://example.com/feed',
      'http://localhost/feed',
      `https://example.com/${'a'.repeat(3000)}`,
    ]) {
      expect(parseLink(term)).toBeNull();
    }
  });

  test('every kind has a hint', () => {
    expect(describeLink({ kind: 'apple', itunesId: '1' })).toMatch(/Apple/);
    expect(describeLink({ kind: 'spotify' })).toMatch(/Spotify-only/);
    expect(describeLink({ kind: 'spotify', showId: 'x' })).toMatch(/Spotify show link/);
  });
});
