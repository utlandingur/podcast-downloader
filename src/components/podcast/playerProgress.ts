'use client';
import { create } from 'zustand';

type PlayerProgress = { position: number; duration: number };

/**
 * Playback position published by MiniPlayer (which owns the <audio> element),
 * so the playing episode row can show an inline progress line.
 */
export const usePlayerProgress = create<PlayerProgress>()(() => ({
  position: 0,
  duration: 0,
}));
