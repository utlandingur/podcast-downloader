'use client';
import { create } from 'zustand';

/**
 * How many Downloads side panels are on screen. While one is (the podcast
 * page on wide screens), the floating Downloads dock steps aside there.
 */
export const useQueuePanelPresence = create<{ count: number }>()(() => ({
  count: 0,
}));

export const registerQueuePanel = () => {
  useQueuePanelPresence.setState((state) => ({ count: state.count + 1 }));
  return () =>
    useQueuePanelPresence.setState((state) => ({
      count: Math.max(0, state.count - 1),
    }));
};
