/**
 * @jest-environment node
 */
import { resolvePodcastLink } from '../src/serverActions/resolvePodcastLink';

jest.mock('../src/serverActions/getPodcastIndexHeaders', () => ({
  getPodcastIndexHeaders: jest.fn(async () => ({})),
}));

const json = (body: unknown, ok = true) =>
  ({ ok, json: async () => body }) as Response;

describe('Spotify show links', () => {
  const fetchMock = jest.fn();
  beforeEach(() => {
    fetchMock.mockReset();
    global.fetch = fetchMock as unknown as typeof fetch;
  });

  test('looks up the show title on oEmbed, then matches it by title', async () => {
    fetchMock
      .mockResolvedValueOnce(json({ title: 'My Show' }))
      .mockResolvedValueOnce(
        json({ feeds: [{ id: 7, title: 'My Show' }, { id: 8, dead: true }] }),
      );

    const result = await resolvePodcastLink(
      'https://open.spotify.com/show/4rOoJ6Egrf8K2IrywzwOMk?si=abc',
    );

    expect(result.kind).toBe('spotify');
    expect(result.podcasts.map((p) => p.id)).toEqual([7]);
    const oembed = new URL(String(fetchMock.mock.calls[0][0]));
    expect(oembed.origin + oembed.pathname).toBe('https://open.spotify.com/oembed');
    // Rebuilt from the id: the query string the user pasted is not passed on.
    expect(oembed.searchParams.get('url')).toBe(
      'https://open.spotify.com/show/4rOoJ6Egrf8K2IrywzwOMk',
    );
    const search = new URL(String(fetchMock.mock.calls[1][0]));
    expect(search.pathname).toMatch(/\/search\/bytitle$/);
    expect(search.searchParams.get('q')).toBe('My Show');
  });

  test('returns nothing when Spotify does not know the show', async () => {
    fetchMock.mockResolvedValueOnce(json({}, false));
    const result = await resolvePodcastLink(
      'https://open.spotify.com/show/4rOoJ6Egrf8K2IrywzwOMk',
    );
    expect(result).toEqual({ kind: 'spotify', podcasts: [] });
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  test('episode links are not fetched at all', async () => {
    const result = await resolvePodcastLink(
      'https://open.spotify.com/episode/4rOoJ6Egrf8K2IrywzwOMk',
    );
    expect(result).toEqual({ kind: 'spotify', podcasts: [] });
    expect(fetchMock).not.toHaveBeenCalled();
  });
});
