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

  test("another tab's list is taken over, except the download running here", async () => {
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
    // The other tab sees episode 1 as waiting and has added episode 2.
    const mine = useDownloadQueue.getState().items[0];
    window.dispatchEvent(
      new StorageEvent('storage', {
        key: 'download-queue',
        newValue: JSON.stringify({
          state: {
            items: [
              { ...mine, status: 'queued', progress: null },
              { ...input('2'), key: 'p1:2', status: 'needsOpen', progress: null, addedAt: 1 },
            ],
            batchId: 7,
          },
          version: 1,
        }),
      }),
    );
    const { items, batchId } = useDownloadQueue.getState();
    expect(items.map((i) => [i.key, i.status])).toEqual([
      ['p1:1', 'downloading'],
      ['p1:2', 'needsOpen'],
    ]);
    expect(batchId).toBe(7);
    useDownloadQueue.getState().pause();
    await waitFor(() => useDownloadQueue.getState().items[0].status === 'queued');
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
