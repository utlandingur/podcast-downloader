'use client';
import { create } from 'zustand';

export type PlayerTrack = {
  podcastId: string;
  podcastName: string;
  episodeId: string;
  title: string;
  url: string;
  filename: string;
  image?: string;
};

type PlayerState = {
  track: PlayerTrack | null;
  /** Mirrors the <audio> element's play/pause events in MiniPlayer. */
  playing: boolean;
  /**
   * Bumped by toggle() so MiniPlayer can play or pause its audio element.
   * The element stays the single source of truth for what's actually playing.
   */
  toggleRequest: number;
};

type PlayerActions = {
  play: (track: PlayerTrack) => void;
  toggle: () => void;
  close: () => void;
  setPlaying: (playing: boolean) => void;
};

export const isSameTrack = (
  a: Pick<PlayerTrack, 'podcastId' | 'episodeId'> | null | undefined,
  b: Pick<PlayerTrack, 'podcastId' | 'episodeId'> | null | undefined,
) =>
  !!a && !!b && a.podcastId === b.podcastId && a.episodeId === b.episodeId;

export const usePlayer = create<PlayerState & PlayerActions>()((set, get) => ({
  track: null,
  playing: false,
  toggleRequest: 0,

  play: (track) => {
    const current = get().track;
    if (isSameTrack(current, track)) {
      // Same episode: resume instead of restarting it.
      if (!get().playing) set((state) => ({ toggleRequest: state.toggleRequest + 1 }));
      return;
    }
    set({ track, playing: false });
  },

  toggle: () => {
    if (!get().track) return;
    set((state) => ({ toggleRequest: state.toggleRequest + 1 }));
  },

  close: () => set({ track: null, playing: false }),

  setPlaying: (playing) => set({ playing }),
}));
