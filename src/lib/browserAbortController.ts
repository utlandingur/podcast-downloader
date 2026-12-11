import {
  AbortController as LegacyAbortController,
  AbortSignal as LegacyAbortSignal,
  abortableFetch,
} from 'abortcontroller-polyfill/dist/cjs-ponyfill';

export const installBrowserAbortController = () => {
  if (typeof window === 'undefined' || typeof window.AbortController === 'function') return;

  if (typeof window.fetch === 'function') {
    const { fetch, Request } = abortableFetch({
      fetch: window.fetch.bind(window),
      Request: window.Request,
    });
    window.fetch = fetch;
    window.Request = Request;
  }
  Object.defineProperty(window, 'AbortSignal', {
    configurable: true, writable: true, value: LegacyAbortSignal,
  });
  Object.defineProperty(window, 'AbortController', {
    configurable: true, writable: true, value: LegacyAbortController,
  });
};

// The fallback lets queries run, but it cannot cancel the media transfer itself.
export const canAbortDownloads = () =>
  typeof AbortController === 'function' &&
  AbortController !== LegacyAbortController &&
  (typeof Request === 'undefined' || 'signal' in Request.prototype);
