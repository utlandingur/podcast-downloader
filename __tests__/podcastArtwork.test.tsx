/** @jest-environment jsdom */
import { act, render } from '@testing-library/react';
import { PodcastArtwork } from '../src/components/podcastArtwork';

test('WebKit without native lazy loading only requests artwork once it becomes visible', () => {
  const originalLoading = Object.getOwnPropertyDescriptor(HTMLImageElement.prototype, 'loading');
  const originalObserver = Object.getOwnPropertyDescriptor(window, 'IntersectionObserver');
  const image = 'https://example.com/episode.jpg';
  let notify!: IntersectionObserverCallback;
  const observe = jest.fn();
  const disconnect = jest.fn();
  const observer = { observe, disconnect } as unknown as IntersectionObserver;
  Reflect.deleteProperty(HTMLImageElement.prototype, 'loading');
  Object.defineProperty(window, 'IntersectionObserver', {
    configurable: true,
    value: jest.fn((callback) => { notify = callback; return observer; }),
  });
  try {
    const { container } = render(<PodcastArtwork image={image} />);
    expect(observe).toHaveBeenCalledWith(container.firstChild);
    act(() => notify([{ isIntersecting: false } as IntersectionObserverEntry], observer));
    expect(container.querySelector('img')).toBeNull();
    act(() => notify([{ isIntersecting: true } as IntersectionObserverEntry], observer));
    expect(container.querySelector('img')?.src).toBe(image);
    expect(disconnect).toHaveBeenCalled();
  } finally {
    if (originalLoading) Object.defineProperty(HTMLImageElement.prototype, 'loading', originalLoading);
    if (originalObserver) Object.defineProperty(window, 'IntersectionObserver', originalObserver);
    else Reflect.deleteProperty(window, 'IntersectionObserver');
  }
});
