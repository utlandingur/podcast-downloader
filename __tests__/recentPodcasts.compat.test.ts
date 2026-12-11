/** @jest-environment jsdom */
import { clearRecentPodcasts, readRecentPodcasts, rememberRecentPodcast } from '../src/lib/recentPodcasts';

test('optional recent history survives a blocked localStorage getter', () => {
  const descriptor = Object.getOwnPropertyDescriptor(window, 'localStorage')!;
  Object.defineProperty(window, 'localStorage', {
    configurable: true,
    get() { throw new DOMException('Blocked', 'SecurityError'); },
  });
  try {
    expect(readRecentPodcasts()).toEqual([]);
    expect(rememberRecentPodcast({ id: '1', title: 'Show' })).toEqual([]);
    expect(() => clearRecentPodcasts()).not.toThrow();
  } finally {
    Object.defineProperty(window, 'localStorage', descriptor);
  }
});
