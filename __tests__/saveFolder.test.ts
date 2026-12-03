/**
 * @jest-environment node
 */
import { writeToFolder } from '../src/lib/downloadQueue/folder';

const fakeFolder = () => {
  const written: Uint8Array[] = [];
  const removed: string[] = [];
  let aborted = false;
  const folder = {
    getFileHandle: jest.fn(async () => ({
      createWritable: async () => {
        const stream = new WritableStream<Uint8Array>({
          write: (chunk) => {
            written.push(chunk);
          },
        });
        return Object.assign(stream, {
          abort: async () => {
            aborted = true;
          },
        });
      },
    })),
    removeEntry: jest.fn(async (name: string) => {
      removed.push(name);
    }),
  } as unknown as FileSystemDirectoryHandle;
  return { folder, written, removed, isAborted: () => aborted };
};

describe('writeToFolder', () => {
  test('streams the body into the file and reports progress', async () => {
    const { folder, written } = fakeFolder();
    const progress = jest.fn();
    const response = new Response(new Uint8Array([1, 2, 3, 4]), {
      headers: { 'content-length': '4' },
    });
    await writeToFolder(folder, 'ep.mp3', response, undefined, progress);
    expect(folder.getFileHandle).toHaveBeenCalledWith('ep.mp3', { create: true });
    expect(written.reduce((n, c) => n + c.byteLength, 0)).toBe(4);
    expect(progress).toHaveBeenLastCalledWith(4, 4);
  });

  test('removes the partial file when the stream fails', async () => {
    const { folder, removed } = fakeFolder();
    const body = new ReadableStream<Uint8Array>({
      start(controller) {
        controller.enqueue(new Uint8Array([1]));
        controller.error(new Error('network'));
      },
    });
    await expect(
      writeToFolder(folder, 'ep.mp3', new Response(body)),
    ).rejects.toThrow('network');
    expect(removed).toEqual(['ep.mp3']);
  });
});
