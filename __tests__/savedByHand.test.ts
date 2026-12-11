/**
 * @jest-environment jsdom
 */
import { useDownloadQueue, type QueueItem } from '../src/lib/downloadQueue/store';
import {
  QUEUE_STORAGE_KEY,
  applySavedByHand,
  isOnSaveList,
  readStoredItems,
  requestSavedByHand,
} from '../src/lib/downloadQueue/savedByHand';

const item = (patch: Partial<QueueItem> = {}): QueueItem => ({
  podcastId: 'p1',
  podcastName: 'Show',
  episodeId: 'e1',
  title: 'Episode 1',
  url: 'https://cdn.example.com/e1.mp3',
  filename: 'Show-Episode 1.mp3',
  key: 'p1:e1',
  status: 'needsOpen',
  progress: null,
  addedAt: 1,
  finishedAt: 2,
  ...patch,
});

describe('saved by hand', () => {
  beforeEach(() => {
    localStorage.clear();
    useDownloadQueue.setState({ items: [], paused: false });
  });

  it('Done makes a blocked item downloaded; Undo puts it back', () => {
    const saved = applySavedByHand(item(), true);
    expect(saved).toMatchObject({ status: 'done', progress: 1, savedByHand: true });
    expect(applySavedByHand(saved, false)).toMatchObject({
      status: 'needsOpen',
      progress: null,
      savedByHand: undefined,
    });
  });

  it('lists blocked and hand-saved items with web links only', () => {
    expect(isOnSaveList(item())).toBe(true);
    expect(isOnSaveList(item({ status: 'done', savedByHand: true }))).toBe(true);
    expect(isOnSaveList(item({ status: 'done' }))).toBe(false);
    // Downloaded again after Done: no longer a hand-saved episode.
    expect(isOnSaveList(item({ status: 'queued', savedByHand: true }))).toBe(false);
    expect(isOnSaveList(item({ status: 'failed' }))).toBe(false);
    expect(isOnSaveList(item({ url: 'javascript:alert(1)' }))).toBe(false);
    expect(isOnSaveList(item({ url: 'not a url' }))).toBe(false);
  });

  it('the store applies Done and Undo', () => {
    useDownloadQueue.setState({ items: [item()] });
    useDownloadQueue.getState().setSavedByHand('p1:e1', true);
    expect(useDownloadQueue.getState().items[0]).toMatchObject({
      status: 'done',
      savedByHand: true,
    });
    useDownloadQueue.getState().setSavedByHand('p1:e1', false);
    expect(useDownloadQueue.getState().items[0].status).toBe('needsOpen');
  });

  it('with no Downloads tab answering, the save page writes storage itself', async () => {
    localStorage.setItem(
      QUEUE_STORAGE_KEY,
      JSON.stringify({ state: { items: [item()], batchId: 1 }, version: 1 }),
    );
    // jsdom has no BroadcastChannel, which is the same as no tab answering.
    await expect(requestSavedByHand('p1:e1', true)).resolves.toBe('stored');
    expect(readStoredItems()[0]).toMatchObject({ status: 'done', savedByHand: true });
    const stored = JSON.parse(localStorage.getItem(QUEUE_STORAGE_KEY) ?? '{}');
    expect(stored.version).toBe(1);
    expect(stored.state.batchId).toBe(1);
  });

  it('downloading an episode again forgets it was saved by hand', () => {
    useDownloadQueue.setState({ items: [applySavedByHand(item(), true)] });
    useDownloadQueue.getState().retry('p1:e1');
    expect(useDownloadQueue.getState().items[0].savedByHand).toBeUndefined();
    useDownloadQueue.setState({ items: [applySavedByHand(item(), true)] });
    useDownloadQueue.getState().finish('p1:e1', 'needsOpen');
    expect(useDownloadQueue.getState().items[0]).toMatchObject({
      status: 'needsOpen',
      savedByHand: undefined,
    });
  });

  it('reports failure when nothing could be stored', async () => {
    await expect(requestSavedByHand('p1:e1', true)).resolves.toBe('failed');
  });

  it('reads nothing from missing or broken storage', () => {
    expect(readStoredItems()).toEqual([]);
    localStorage.setItem(QUEUE_STORAGE_KEY, '{oops');
    expect(readStoredItems()).toEqual([]);
  });

  it('a lock granted after the queue stopped is let go at once', async () => {
    const { openSaveListInNewTab, startDownloadQueue } = await import(
      '../src/lib/downloadQueue/runner'
    );
    let grant: ((lock: { name: string } | null) => unknown) | null = null;
    const request = jest.fn((_name, _options, callback) => {
      grant = callback;
      return new Promise(() => {});
    });
    Object.defineProperty(navigator, 'locks', {
      configurable: true,
      value: { request, query: async () => ({ held: [] }) },
    });
    const broadcast = Object.getOwnPropertyDescriptor(globalThis, 'BroadcastChannel');
    Object.defineProperty(globalThis, 'BroadcastChannel', {
      configurable: true,
      value: class { close() {} },
    });
    const open = jest.spyOn(window, 'open').mockReturnValue(null);
    try {
      const stop = startDownloadQueue();
      openSaveListInNewTab();
      expect(request).toHaveBeenCalledWith(
        'podcasttomp3-save-list',
        { steal: true },
        expect.any(Function),
      );
      stop();
      // The grant arrives late: nothing is held, nobody would listen.
      expect(grant!({ name: 'podcasttomp3-save-list' })).toBeUndefined();
    } finally {
      open.mockRestore();
      if (broadcast) Object.defineProperty(globalThis, 'BroadcastChannel', broadcast);
      else Reflect.deleteProperty(globalThis, 'BroadcastChannel');
      Object.defineProperty(navigator, 'locks', { configurable: true, value: undefined });
    }
  });
});
