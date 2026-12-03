import {
  formatDuration,
  formatFileSize,
  formatFileType,
  getEpisodeMetaParts,
} from '../src/lib/episodeMeta';
import { toPodcastEpisodeV2 } from '../src/lib/episodeMapping';

describe('episode meta', () => {
  test('formatDuration', () => {
    expect(formatDuration(2538)).toBe('42:18');
    expect(formatDuration(4380)).toBe('1:13:00');
    expect(formatDuration(59)).toBe('0:59');
    expect(formatDuration(0)).toBeNull();
    expect(formatDuration(null)).toBeNull();
  });

  test('formatFileSize ignores placeholder sizes', () => {
    expect(formatFileSize(40_894_464)).toBe('39 MB');
    expect(formatFileSize(1_400_000_000)).toBe('1.3 GB');
    expect(formatFileSize(0)).toBeNull();
    expect(formatFileSize(1)).toBeNull();
  });

  test('formatFileType from MIME type or URL', () => {
    expect(formatFileType('audio/mpeg')).toBe('MP3');
    expect(formatFileType('audio/x-m4a')).toBe('M4A');
    expect(formatFileType('', 'https://cdn.example.com/ep.m4a?x=1')).toBe('M4A');
    expect(formatFileType(null, 'https://cdn.example.com/stream')).toBeNull();
  });

  test('getEpisodeMetaParts skips unknown values', () => {
    expect(
      getEpisodeMetaParts({
        episodeNumber: 248,
        seasonNumber: 4,
        durationSeconds: 2538,
        sizeBytes: 40_894_464,
        fileType: 'audio/mpeg',
        episodeUrl: 'https://cdn.example.com/a.mp3',
      }),
    ).toEqual(['S4 · #248', '42:18', '39 MB', 'MP3']);
    expect(
      getEpisodeMetaParts({ episodeNumber: null, episodeUrl: 'x' }),
    ).toEqual([]);
  });

  test('toPodcastEpisodeV2 maps Podcast Index fields', () => {
    const episode = toPodcastEpisodeV2({
      id: 7,
      title: 'T',
      description: 'D',
      datePublished: '1700000000',
      feedImage: '',
      episode: 3,
      season: 0,
      feedLanguage: 'en',
      transcriptUrl: null,
      transcripts: [],
      enclosureUrl: 'https://cdn.example.com/a.mp3',
      enclosureType: 'audio/mpeg',
      enclosureLength: 0,
      duration: 1800,
    });
    expect(episode.datePublished.toISOString()).toBe('2023-11-14T22:13:20.000Z');
    expect(episode.seasonNumber).toBeNull();
    expect(episode.sizeBytes).toBeNull();
    expect(episode.durationSeconds).toBe(1800);
    expect(episode.fileType).toBe('audio/mpeg');
  });
});
