export type ParsedPodcastLink =
  | { kind: 'apple'; itunesId: string }
  | { kind: 'rss'; url: string }
  | { kind: 'spotify'; showId?: string }
  | { kind: 'other-url' };

const MAX_URL_LENGTH = 2048;

const SPOTIFY_HOSTS = ['open.spotify.com', 'spotify.com', 'spotify.link'];
const APPLE_HOSTS = ['podcasts.apple.com', 'itunes.apple.com'];

const hostMatches = (hostname: string, hosts: string[]) =>
  hosts.some((host) => hostname === host || hostname.endsWith(`.${host}`));

const toUrl = (input: string): URL | null => {
  const trimmed = input.trim();
  if (!trimmed || trimmed.length > MAX_URL_LENGTH || /\s/.test(trimmed)) {
    return null;
  }
  // Accept links pasted without a scheme, e.g. "podcasts.apple.com/…"
  const withScheme = /^[a-z][a-z0-9+.-]*:\/\//i.test(trimmed)
    ? trimmed
    : /^[\w-]+(\.[\w-]+)+(\/|$)/.test(trimmed)
      ? `https://${trimmed}`
      : null;
  if (!withScheme) return null;
  try {
    const url = new URL(withScheme);
    if (url.protocol !== 'http:' && url.protocol !== 'https:') return null;
    if (!url.hostname.includes('.')) return null;
    return url;
  } catch {
    return null;
  }
};

/**
 * Works out what kind of podcast link the user typed.
 * Returns null when the input isn't a URL at all (a plain search term).
 */
export const parseLink = (input: string): ParsedPodcastLink | null => {
  const url = toUrl(input);
  if (!url) return null;
  const hostname = url.hostname.toLowerCase();

  if (hostMatches(hostname, APPLE_HOSTS)) {
    const pathMatch = url.pathname.match(/\/id(\d{3,15})(?:\/|$)/);
    const queryId = url.searchParams.get('id');
    const itunesId =
      pathMatch?.[1] ?? (queryId && /^\d{3,15}$/.test(queryId) ? queryId : null);
    return itunesId ? { kind: 'apple', itunesId } : { kind: 'other-url' };
  }

  if (hostMatches(hostname, SPOTIFY_HOSTS)) {
    // open.spotify.com/show/<id>, also /intl-xx/show/<id> and /embed/show/<id>
    const showId = url.pathname.match(/\/show\/([A-Za-z0-9]{22})(?:\/|$)/)?.[1];
    return showId ? { kind: 'spotify', showId } : { kind: 'spotify' };
  }

  return { kind: 'rss', url: url.toString() };
};

export const describeLink = (link: ParsedPodcastLink): string => {
  switch (link.kind) {
    case 'apple':
      return 'Apple Podcasts link recognised';
    case 'rss':
      return 'Link recognised, looking for the podcast feed';
    case 'spotify':
      return link.showId
        ? 'Spotify show link recognised, looking for its public feed. Spotify-only shows can\'t be downloaded.'
        : "Only Spotify show links can be looked up. For an episode, search for the show's name. Spotify-only shows can't be downloaded.";
    default:
      return "That link isn't a podcast we can open. Try the show's name.";
  }
};

/** Links we can turn into a podcast on the server. */
export const isResolvableLink = (link: ParsedPodcastLink): boolean =>
  link.kind === 'apple' ||
  link.kind === 'rss' ||
  (link.kind === 'spotify' && Boolean(link.showId));
