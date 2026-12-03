import type { PodcastEpisodeV2 } from '@/types/podcasts';

/** 2538 → "42:18", 4380 → "1:13:00" */
export const formatDuration = (seconds?: number | null): string | null => {
  if (!seconds || !Number.isFinite(seconds) || seconds <= 0) return null;
  const total = Math.round(seconds);
  const h = Math.floor(total / 3600);
  const m = Math.floor((total % 3600) / 60);
  const s = total % 60;
  const pad = (n: number) => n.toString().padStart(2, '0');
  return h > 0 ? `${h}:${pad(m)}:${pad(s)}` : `${m}:${pad(s)}`;
};

// Below this a declared size is almost certainly a placeholder, not the file.
const MIN_PLAUSIBLE_BYTES = 100_000;

/** 40_894_464 → "39 MB", 1_400_000_000 → "1.3 GB" */
export const formatFileSize = (bytes?: number | null): string | null => {
  if (!bytes || !Number.isFinite(bytes) || bytes < MIN_PLAUSIBLE_BYTES) {
    return null;
  }
  const mb = bytes / (1024 * 1024);
  if (mb >= 1024) return `${(mb / 1024).toFixed(1)} GB`;
  return `${Math.max(1, Math.round(mb))} MB`;
};

const FILE_TYPES: Record<string, string> = {
  'audio/mpeg': 'MP3',
  'audio/mp3': 'MP3',
  'audio/x-m4a': 'M4A',
  'audio/m4a': 'M4A',
  'audio/mp4': 'M4A',
  'audio/aac': 'AAC',
  'audio/ogg': 'OGG',
  'audio/opus': 'OPUS',
  'audio/wav': 'WAV',
  'audio/x-wav': 'WAV',
  'video/mp4': 'MP4',
};

/** "audio/mpeg" → "MP3"; falls back to the URL's extension. */
export const formatFileType = (
  mimeType?: string | null,
  url?: string,
): string | null => {
  const fromMime = mimeType
    ? FILE_TYPES[mimeType.toLowerCase().split(';')[0].trim()]
    : undefined;
  if (fromMime) return fromMime;
  if (!url) return null;
  try {
    const ext = new URL(url).pathname.split('.').pop()?.toLowerCase();
    if (ext && /^(mp3|m4a|aac|ogg|opus|wav|mp4)$/.test(ext)) {
      return ext.toUpperCase();
    }
  } catch {
    // not a valid URL; no type to show
  }
  return null;
};

/** Parts for the episode meta line, e.g. ["S4 · #248", "42:18", "39 MB", "MP3"]. */
export const getEpisodeMetaParts = (
  episode: Pick<
    PodcastEpisodeV2,
    | 'episodeNumber'
    | 'seasonNumber'
    | 'durationSeconds'
    | 'sizeBytes'
    | 'fileType'
    | 'episodeUrl'
  >,
): string[] => {
  const parts: string[] = [];
  const number = [
    episode.seasonNumber ? `S${episode.seasonNumber}` : null,
    episode.episodeNumber ? `#${episode.episodeNumber}` : null,
  ]
    .filter(Boolean)
    .join(' · ');
  if (number) parts.push(number);
  const duration = formatDuration(episode.durationSeconds);
  if (duration) parts.push(duration);
  const size = formatFileSize(episode.sizeBytes);
  if (size) parts.push(size);
  const type = formatFileType(episode.fileType, episode.episodeUrl);
  if (type) parts.push(type);
  return parts;
};
