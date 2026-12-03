import { isSameTrack, usePlayer, type PlayerTrack } from '../src/lib/player/store';

const track = (episodeId: string): PlayerTrack => ({
  podcastId: 'pod-1',
  podcastName: 'Planet Money',
  episodeId,
  title: `Episode ${episodeId}`,
  url: `https://example.com/${episodeId}.mp3`,
  filename: `${episodeId}.mp3`,
});

describe('player store', () => {
  beforeEach(() => {
    usePlayer.setState({ track: null, playing: false, toggleRequest: 0 });
  });

  test('play sets the track and close clears it', () => {
    usePlayer.getState().play(track('1'));
    expect(usePlayer.getState().track?.episodeId).toBe('1');

    usePlayer.getState().setPlaying(true);
    usePlayer.getState().close();
    expect(usePlayer.getState().track).toBeNull();
    expect(usePlayer.getState().playing).toBe(false);
  });

  test('switching episodes resets playing until the audio starts', () => {
    usePlayer.getState().play(track('1'));
    usePlayer.getState().setPlaying(true);
    usePlayer.getState().play(track('2'));
    expect(usePlayer.getState().track?.episodeId).toBe('2');
    expect(usePlayer.getState().playing).toBe(false);
  });

  test('playing the paused current episode asks to resume, not restart', () => {
    usePlayer.getState().play(track('1'));
    const before = usePlayer.getState().toggleRequest;
    usePlayer.getState().play(track('1'));
    expect(usePlayer.getState().toggleRequest).toBe(before + 1);
    expect(usePlayer.getState().track?.episodeId).toBe('1');

    usePlayer.getState().setPlaying(true);
    usePlayer.getState().play(track('1'));
    expect(usePlayer.getState().toggleRequest).toBe(before + 1);
  });

  test('toggle does nothing without a track', () => {
    usePlayer.getState().toggle();
    expect(usePlayer.getState().toggleRequest).toBe(0);
  });

  test('isSameTrack compares podcast and episode', () => {
    expect(isSameTrack(track('1'), track('1'))).toBe(true);
    expect(isSameTrack(track('1'), track('2'))).toBe(false);
    expect(isSameTrack(null, track('1'))).toBe(false);
  });
});
