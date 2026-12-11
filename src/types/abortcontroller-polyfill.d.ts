declare module 'abortcontroller-polyfill/dist/cjs-ponyfill' {
  export const AbortController: typeof globalThis.AbortController;
  export const AbortSignal: typeof globalThis.AbortSignal;
  export function abortableFetch(options: {
    fetch: typeof globalThis.fetch;
    Request: typeof globalThis.Request;
  }): { fetch: typeof globalThis.fetch; Request: typeof globalThis.Request };
}
