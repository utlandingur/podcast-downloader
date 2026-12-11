// WebKit can resolve the URL after the synthetic click returns. Give it time to
// start, and make a fast batch wait instead of keeping every episode alive.
const URL_GRACE_MS = 1_000;
const RETAINED_BYTE_LIMIT = 32 * 1024 * 1024;

let retainedBytes = 0;
const releases = new Set<Promise<void>>();

const aborted = () => new DOMException('Download canceled', 'AbortError');

const waitForRelease = (signal?: AbortSignal) => {
  const next = Promise.race(releases);
  if (!signal) return next;

  return new Promise<void>((resolve, reject) => {
    const cancel = () => reject(aborted());
    signal.addEventListener('abort', cancel, { once: true });
    void next.then(() => {
      signal.removeEventListener('abort', cancel);
      resolve();
    });
  });
};

const hasRoom = (size: number) =>
  releases.size === 0 || retainedBytes + size <= RETAINED_BYTE_LIMIT;

// Keep the click synchronous for callers with an active user gesture.
export const trySaveDownloadBlob = (blob: Blob, filename: string) => {
  const anchor = document.createElement('a');
  if (!('download' in anchor)) throw new Error('This browser needs to save the file by hand');

  const size = blob.size;
  // One file can exceed the budget on its own. Give it the entire budget.
  if (!hasRoom(size)) return false;

  const url = URL.createObjectURL(blob);
  let complete!: () => void;
  const released = new Promise<void>((resolve) => { complete = resolve; });
  retainedBytes += size;
  releases.add(released);

  anchor.href = url;
  anchor.download = filename;
  anchor.style.display = 'none';
  try {
    document.body.appendChild(anchor);
    anchor.click();
  } finally {
    anchor.remove();
    window.setTimeout(() => {
      try {
        URL.revokeObjectURL(url);
      } finally {
        retainedBytes -= size;
        releases.delete(released);
        complete();
      }
    }, URL_GRACE_MS);
  }
  return true;
};

export const saveDownloadBlob = async (blob: Blob, filename: string, signal?: AbortSignal) => {
  while (!hasRoom(blob.size)) {
    if (signal?.aborted) throw aborted();
    await waitForRelease(signal);
  }
  if (signal?.aborted) throw aborted();
  trySaveDownloadBlob(blob, filename);
};
