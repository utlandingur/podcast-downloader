/** @jest-environment jsdom */
import { saveDownloadBlob } from '../src/lib/automaticBlobDownload';

describe('automatic download Blob URLs', () => {
  const create = jest.fn();
  const revoke = jest.fn();

  beforeEach(() => {
    jest.useFakeTimers();
    create.mockReturnValueOnce('blob:one').mockReturnValueOnce('blob:two');
    Object.assign(URL, { createObjectURL: create, revokeObjectURL: revoke });
    jest.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(() => {});
  });

  afterEach(() => {
    jest.runOnlyPendingTimers();
    jest.useRealTimers();
    jest.restoreAllMocks();
    create.mockReset();
    revoke.mockReset();
    Reflect.deleteProperty(URL, 'createObjectURL');
    Reflect.deleteProperty(URL, 'revokeObjectURL');
  });

  test('waits for the earlier URL before retaining a second large file', async () => {
    const file = new Blob([new Uint8Array(17 * 1024 * 1024)]);
    await saveDownloadBlob(file, 'one.mp3');
    const next = saveDownloadBlob(file, 'two.mp3');
    expect(create).toHaveBeenCalledTimes(1);
    expect(revoke).not.toHaveBeenCalled();

    await jest.runOnlyPendingTimersAsync();
    await next;
    expect(revoke).toHaveBeenCalledWith('blob:one');
    expect(create).toHaveBeenCalledTimes(2);
    jest.runOnlyPendingTimers();
    expect(revoke.mock.calls).toEqual([['blob:one'], ['blob:two']]);
  });

  test('aborts waiting for a URL without triggering another save', async () => {
    const file = new Blob([new Uint8Array(33 * 1024 * 1024)]);
    const controller = new AbortController();
    await saveDownloadBlob(file, 'one.mp3');
    const next = saveDownloadBlob(file, 'two.mp3', controller.signal);
    controller.abort();
    await expect(next).rejects.toMatchObject({ name: 'AbortError' });
    expect(create).toHaveBeenCalledTimes(1);
    expect(HTMLAnchorElement.prototype.click).toHaveBeenCalledTimes(1);
  });
});
