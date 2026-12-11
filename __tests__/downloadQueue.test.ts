/**
 * @jest-environment jsdom
 */
import { DownloadState } from '../src/components/downloadPodcastButton';
import {
  summariseQueue,
  useDownloadQueue,
  type QueueInput,
} from '../src/lib/downloadQueue/store';
import { abortActive, startDownloadQueue } from '../src/lib/downloadQueue/runner';
import { downloadEpisodeFile } from '../src/lib/downloadEpisodeFile';
import { markEpisodeDownloaded } from '../src/lib/downloadQueue/markDownloaded';
import {
  hasReadyFile,
  saveReadyFile,
  shouldHoldForShare,
} from '../src/lib/downloadQueue/readyFiles';
import { useSaveFolder } from '../src/lib/downloadQueue/folder';

jest.mock('../src/lib/downloadEpisodeFile', () => ({
  downloadEpisodeFile: jest.fn(),
}));
jest.mock('../src/lib/downloadQueue/markDownloaded', () => ({
  markEpisodeDownloaded: jest.fn(),
}));
jest.mock('../src/lib/downloadQueue/readyFiles', () => ({
  ...jest.requireActual('../src/lib/downloadQueue/readyFiles'),
  shouldHoldForShare: jest.fn(() => false),
}));

const mockDownload = downloadEpisodeFile as jest.Mock;
const mockMarkDownloaded = markEpisodeDownloaded as jest.Mock;

const input = (episodeId: string): QueueInput => ({
  podcastId: 'p1',
  podcastName: 'Show',
  episodeId,
  title: `Episode ${episodeId}`,
  url: `https://cdn.example.com/${episodeId}.mp3`,
  filename: `${episodeId}.mp3`,
});

const reset = () =>
  useDownloadQueue.setState({
    items: [],
    paused: false,
    expanded: false,
    batchId: 0,
    thanksDismissedForBatch: null,
  });

const waitFor = async (check: () => boolean) => {
  for (let i = 0; i < 100; i += 1) {
    if (check()) return;
    await new Promise((resolve) => setTimeout(resolve, 5));
  }
  throw new Error('condition not met');
};

describe('download queue store', () => {
  beforeEach(reset);

  test('enqueue skips episodes already waiting and re-queues finished ones', () => {
    const queue = useDownloadQueue.getState();
    expect(queue.enqueue([input('1'), input('2')])).toBe(2);
    expect(queue.enqueue([input('1')])).toBe(0);
    useDownloadQueue.getState().finish('p1:1', 'done');
    expect(useDownloadQueue.getState().enqueue([input('1')])).toBe(1);
    const statuses = useDownloadQueue.getState().items.map((i) => i.status);
    expect(statuses).toEqual(['queued', 'queued']);
  });

  test('clear and cancel only touch their own states', () => {
    const queue = useDownloadQueue.getState();
    queue.enqueue(['1', '2', '3', '4', '5'].map(input));
    const q = () => useDownloadQueue.getState();
    q().finish('p1:1', 'done');
    q().finish('p1:2', 'failed');
    q().finish('p1:3', 'needsOpen');
    q().start('p1:4');
    const statuses = () => q().items.map((i) => `${i.episodeId}:${i.status}`);

    q().clearDone();
    expect(statuses()).toEqual(['2:failed', '3:needsOpen', '4:downloading', '5:queued']);

    q().pause();
    q().cancelPending();
    expect(statuses()).toEqual(['2:failed', '3:needsOpen']);
    expect(q().paused).toBe(false);

    q().clearAll();
    expect(q().items).toEqual([]);
  });

  test('a new batch after everything finished bumps batchId', () => {
    const queue = useDownloadQueue.getState();
    queue.enqueue([input('1')]);
    expect(useDownloadQueue.getState().batchId).toBe(1);
    queue.enqueue([input('2')]); // joins the running batch
    expect(useDownloadQueue.getState().batchId).toBe(1);
    useDownloadQueue.getState().finish('p1:1', 'done');
    useDownloadQueue.getState().finish('p1:2', 'done');
    useDownloadQueue.getState().enqueue([input('3')]);
    expect(useDownloadQueue.getState().batchId).toBe(2);
  });

  test('summary leaves failed and new-tab items out of the percentage', () => {
    const queue = useDownloadQueue.getState();
    queue.enqueue([input('1'), input('2'), input('3'), input('4')]);
    const s = useDownloadQueue.getState();
    s.finish('p1:1', 'done');
    s.finish('p1:2', 'failed');
    s.finish('p1:3', 'needsOpen');
    s.start('p1:4');
    s.setProgress('p1:4', 0.5);
    const summary = summariseQueue(useDownloadQueue.getState().items);
    expect(summary).toMatchObject({
      done: 1,
      failed: 1,
      needsOpen: 1,
      downloading: 1,
      active: true,
      percent: 75,
    });
  });

  test('restoring from storage puts in-flight downloads back in line, paused', () => {
    localStorage.setItem(
      'download-queue',
      JSON.stringify({
        state: {
          items: [
            { ...input('1'), key: 'p1:1', status: 'downloading', progress: 0.4, addedAt: 1 },
            { ...input('2'), key: 'p1:2', status: 'done', progress: 1, addedAt: 1 },
            { ...input('3'), key: 'p1:3', status: 'ready', progress: 1, addedAt: 1, finishedAt: 2 },
          ],
          batchId: 3,
          thanksDismissedForBatch: null,
        },
        version: 1,
      }),
    );
    return Promise.resolve(useDownloadQueue.persist.rehydrate()).then(() => {
      const state = useDownloadQueue.getState();
      expect(state.items.map((i) => i.status)).toEqual(['queued', 'done', 'queued']);
      expect(state.items[2].finishedAt).toBeUndefined();
      expect(state.items[0].progress).toBeNull();
      expect(state.paused).toBe(true);
      expect(state.batchId).toBe(3);
    });
  });

  test('rehydrating with blocked storage keeps the live queue', async () => {
    useDownloadQueue.getState().enqueue([input('1')]);
    const read = jest.spyOn(Storage.prototype, 'getItem').mockImplementation(() => {
      throw new DOMException('Blocked', 'SecurityError');
    });
    try {
      await useDownloadQueue.persist.rehydrate();
      expect(useDownloadQueue.getState().items).toEqual([
        expect.objectContaining({ key: 'p1:1', status: 'queued' }),
      ]);
    } finally {
      read.mockRestore();
    }
  });
});

describe('download queue runner', () => {
  let stop: () => void;

  beforeEach(() => {
    reset();
    localStorage.clear();
    mockDownload.mockReset();
    mockMarkDownloaded.mockReset();
    stop = startDownloadQueue();
  });
  afterEach(() => stop());

  test('downloads one at a time and records finished episodes', async () => {
    let inFlight = 0;
    let maxInFlight = 0;
    mockDownload.mockImplementation(async () => {
      inFlight += 1;
      maxInFlight = Math.max(maxInFlight, inFlight);
      await new Promise((resolve) => setTimeout(resolve, 10));
      inFlight -= 1;
      return DownloadState.Downloaded;
    });

    useDownloadQueue.getState().enqueue([input('1'), input('2'), input('3')]);
    await waitFor(() =>
      useDownloadQueue.getState().items.every((i) => i.status === 'done'),
    );
    expect(maxInFlight).toBe(1);
    expect(mockMarkDownloaded.mock.calls).toEqual([
      ['p1', '1', 'Episode 1'],
      ['p1', '2', 'Episode 2'],
      ['p1', '3', 'Episode 3'],
    ]);
  });

  test('blocked hosts become "needs open" and errors become failed', async () => {
    mockDownload
      .mockResolvedValueOnce(DownloadState.downloadedInNewTab)
      .mockRejectedValueOnce(new Error('boom'));
    useDownloadQueue.getState().enqueue([input('1'), input('2')]);
    await waitFor(
      () =>
        useDownloadQueue
          .getState()
          .items.every((i) => i.status === 'needsOpen' || i.status === 'failed'),
    );
    expect(useDownloadQueue.getState().items.map((i) => i.status)).toEqual([
      'needsOpen',
      'failed',
    ]);
    expect(mockMarkDownloaded).not.toHaveBeenCalled();
  });

  test('keeps all manual saves from a 100-episode batch', async () => {
    mockDownload.mockResolvedValue(DownloadState.downloadedInNewTab);
    useDownloadQueue.getState().enqueue(Array.from({ length: 100 }, (_, i) => input(String(i))));
    await waitFor(() => mockDownload.mock.calls.length === 100);
    await waitFor(() => useDownloadQueue.getState().items.every((item) => item.status === 'needsOpen'));
    const { items, setSavedByHand } = useDownloadQueue.getState();
    expect(items).toHaveLength(100);
    for (const item of items) expect(setSavedByHand(item.key, true)).toBe(true);
    expect(useDownloadQueue.getState().items).toHaveLength(100);
    expect(setSavedByHand(items[0].key, false)).toBe(true);
  });

  test('finishing a removed attempt does not finish its replacement', async () => {
    let resolveOld!: (result: DownloadState) => void;
    mockDownload
      .mockImplementationOnce(() => new Promise<DownloadState>((resolve) => { resolveOld = resolve; }))
      .mockResolvedValueOnce(DownloadState.Downloaded);
    const queue = useDownloadQueue.getState();
    queue.enqueue([input('1')]);
    queue.remove('p1:1');
    queue.enqueue([{ ...input('1'), title: 'Replacement' }]);
    resolveOld(DownloadState.Downloaded);

    await waitFor(() => useDownloadQueue.getState().items[0]?.status === 'done');
    expect(mockDownload).toHaveBeenCalledTimes(2);
    expect(mockMarkDownloaded.mock.calls).toEqual([['p1', '1', 'Replacement']]);
  });

  test('pause aborts the current download and puts it back in line', async () => {
    mockDownload.mockImplementation(
      ({ signal }: { signal: AbortSignal }) =>
        new Promise((resolve) => {
          signal.addEventListener('abort', () =>
            resolve(DownloadState.ReadyToDownload),
          );
        }),
    );
    useDownloadQueue.getState().enqueue([input('1')]);
    await waitFor(
      () => useDownloadQueue.getState().items[0].status === 'downloading',
    );
    useDownloadQueue.getState().pause();
    await waitFor(() => useDownloadQueue.getState().items[0].status === 'queued');
    expect(mockDownload).toHaveBeenCalledTimes(1);

    mockDownload.mockResolvedValue(DownloadState.Downloaded);
    useDownloadQueue.getState().resume();
    await waitFor(() => useDownloadQueue.getState().items[0].status === 'done');
    abortActive();
  });

  test('an aborted transfer does not restart the queue after the worker stops', async () => {
    mockDownload.mockImplementation(({ signal }: { signal: AbortSignal }) =>
      new Promise((resolve) => {
        signal.addEventListener('abort', () => resolve(DownloadState.ReadyToDownload));
      }),
    );
    useDownloadQueue.getState().enqueue([input('1'), input('2')]);
    stop();
    stop = () => {};

    await waitFor(() => useDownloadQueue.getState().items[0]?.status === 'queued');
    expect(mockDownload).toHaveBeenCalledTimes(1);
  });

  test('iPhone: fetched files wait as "ready" until Save opens the share sheet', async () => {
    (shouldHoldForShare as jest.Mock).mockReturnValue(true);
    mockDownload.mockImplementation(async ({ onFileReady }) => {
      onFileReady(new File(['x'], 'a.mp3'));
      return DownloadState.Downloaded;
    });
    const share = jest.fn().mockResolvedValue(undefined);
    Object.assign(navigator, { share, canShare: () => true });

    useDownloadQueue.getState().enqueue([input('1')]);
    await waitFor(() => useDownloadQueue.getState().items[0]?.status === 'ready');
    expect(hasReadyFile('p1:1')).toBe(true);
    expect(mockMarkDownloaded).not.toHaveBeenCalled();
    expect(summariseQueue(useDownloadQueue.getState().items)).toMatchObject({
      ready: 1,
      active: false,
      percent: 100,
    });

    await saveReadyFile(useDownloadQueue.getState().items[0]);
    expect(share).toHaveBeenCalledWith(
      expect.objectContaining({ files: [expect.any(File)] }),
    );
    expect(useDownloadQueue.getState().items[0].status).toBe('done');
    expect(hasReadyFile('p1:1')).toBe(false);
    expect(mockMarkDownloaded).toHaveBeenCalledWith('p1', '1', 'Episode 1');
    (shouldHoldForShare as jest.Mock).mockReturnValue(false);
  });

  test('closing the share sheet keeps the file ready', async () => {
    (shouldHoldForShare as jest.Mock).mockReturnValue(true);
    mockDownload.mockImplementation(async ({ onFileReady }) => {
      onFileReady(new File(['x'], 'b.mp3'));
      return DownloadState.Downloaded;
    });
    const abort = Object.assign(new Error('cancelled'), { name: 'AbortError' });
    Object.assign(navigator, {
      share: jest.fn().mockRejectedValue(abort),
      canShare: () => true,
    });
    useDownloadQueue.getState().enqueue([input('2')]);
    await waitFor(() => useDownloadQueue.getState().items[0]?.status === 'ready');
    await saveReadyFile(useDownloadQueue.getState().items[0]);
    expect(useDownloadQueue.getState().items[0].status).toBe('ready');
    expect(hasReadyFile('p1:2')).toBe(true);

    useDownloadQueue.getState().remove('p1:2');
    expect(hasReadyFile('p1:2')).toBe(false);
    (shouldHoldForShare as jest.Mock).mockReturnValue(false);
  });

  test('iPhone keeps one file ready and fetches the next after Save', async () => {
    (shouldHoldForShare as jest.Mock).mockReturnValue(true);
    mockDownload.mockImplementation(async ({ onFileReady }) => {
      onFileReady(new File(['x'], 'episode.mp3'));
      return DownloadState.Downloaded;
    });
    Object.assign(navigator, { share: jest.fn().mockResolvedValue(undefined), canShare: () => true });
    const queue = useDownloadQueue.getState;
    queue().enqueue([input('1'), input('2')]);
    try {
      await waitFor(() => queue().items[0]?.status === 'ready');
      expect(queue().items[1].status).toBe('queued');
      expect(mockDownload).toHaveBeenCalledTimes(1);
      await saveReadyFile(queue().items[0]);
      await waitFor(() => queue().items[1]?.status === 'ready');
      expect(queue().items[0].status).toBe('done');
      expect(mockDownload).toHaveBeenCalledTimes(2);
    } finally {
      queue().clearAll();
      (shouldHoldForShare as jest.Mock).mockReturnValue(false);
    }
  });

  test('iPhone offers the publisher link if saving a Blob is unavailable', async () => {
    (shouldHoldForShare as jest.Mock).mockReturnValue(true);
    mockDownload.mockImplementation(async ({ onFileReady }) => {
      onFileReady(new File(['x'], 'episode.mp3'));
      return DownloadState.Downloaded;
    });
    const download = Object.getOwnPropertyDescriptor(HTMLAnchorElement.prototype, 'download')!;
    Reflect.deleteProperty(HTMLAnchorElement.prototype, 'download');
    Object.assign(navigator, { canShare: () => false });
    const queue = useDownloadQueue.getState;
    try {
      queue().enqueue([input('1')]);
      await waitFor(() => queue().items[0]?.status === 'ready');
      await saveReadyFile(queue().items[0]);
      expect(queue().items[0].status).toBe('needsOpen');
      expect(mockMarkDownloaded).not.toHaveBeenCalled();
    } finally {
      Object.defineProperty(HTMLAnchorElement.prototype, 'download', download);
      queue().clearAll();
      (shouldHoldForShare as jest.Mock).mockReturnValue(false);
    }
  });

  test('blocked queue persistence does not interrupt a download', async () => {
    const original = Storage.prototype.setItem;
    const write = jest.spyOn(Storage.prototype, 'setItem').mockImplementation(function (this: Storage, key, value) {
      if (key === 'download-queue') throw new DOMException('Full', 'QuotaExceededError');
      original.call(this, key, value);
    });
    try {
      mockDownload.mockResolvedValue(DownloadState.Downloaded);
      useDownloadQueue.getState().enqueue([input('1')]);
      await waitFor(() => useDownloadQueue.getState().items[0]?.status === 'done');
      expect(mockDownload).toHaveBeenCalledTimes(1);
    } finally {
      write.mockRestore();
    }
  });

  test('missing AbortController leaves a manual save action instead of a stalled queue', async () => {
    const descriptor = Object.getOwnPropertyDescriptor(globalThis, 'AbortController')!;
    Object.defineProperty(globalThis, 'AbortController', { configurable: true, value: undefined });
    try {
      useDownloadQueue.getState().enqueue([input('1')]);
      await waitFor(() => useDownloadQueue.getState().items[0]?.status === 'needsOpen');
      expect(mockDownload).not.toHaveBeenCalled();
    } finally {
      Object.defineProperty(globalThis, 'AbortController', descriptor);
    }
  });

  test('a chosen folder is passed to every download', async () => {
    const folder = { name: 'Pods' } as FileSystemDirectoryHandle;
    useSaveFolder.getState().setFolder(folder);
    mockDownload.mockResolvedValue(DownloadState.Downloaded);
    useDownloadQueue.getState().enqueue([input('1'), input('2')]);
    await waitFor(() =>
      useDownloadQueue.getState().items.every((i) => i.status === 'done'),
    );
    expect(mockDownload.mock.calls.map(([o]) => o.folder)).toEqual([folder, folder]);
    useSaveFolder.getState().setFolder(null);
  });
});
