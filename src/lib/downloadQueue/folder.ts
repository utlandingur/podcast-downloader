'use client';
import { create } from 'zustand';

type DirectoryPicker = (options?: {
  id?: string;
  mode?: 'read' | 'readwrite';
  startIn?: string;
}) => Promise<FileSystemDirectoryHandle>;

const getPicker = (): DirectoryPicker | undefined =>
  typeof window === 'undefined'
    ? undefined
    : (window as Window & { showDirectoryPicker?: DirectoryPicker })
        .showDirectoryPicker;

/** Chrome/Edge on desktop: batches can stream straight into one folder. */
export const isFolderSaveSupported = () =>
  typeof getPicker() === 'function' && !window.electronAPI?.isElectron;

type FolderState = {
  folder: FileSystemDirectoryHandle | null;
  setFolder: (folder: FileSystemDirectoryHandle | null) => void;
};

// Memory only: a folder permission can't be reused after a reload without
// asking again, so we simply ask again.
export const useSaveFolder = create<FolderState>((set) => ({
  folder: null,
  setFolder: (folder) => set({ folder }),
}));

/** Call from a click. Returns false when the visitor closes the picker. */
export const chooseSaveFolder = async (): Promise<boolean> => {
  const picker = getPicker();
  if (!picker) return false;
  try {
    const folder = await picker({
      id: 'podcast-downloads',
      mode: 'readwrite',
      startIn: 'downloads',
    });
    useSaveFolder.getState().setFolder(folder);
    return true;
  } catch {
    return false;
  }
};

const counter = (
  total: number | null,
  onProgress?: (received: number, total: number | null) => void,
) => {
  let received = 0;
  let lastReport = 0;
  return new TransformStream<Uint8Array, Uint8Array>({
    transform(chunk, controller) {
      received += chunk.byteLength;
      const now = Date.now();
      if (onProgress && now - lastReport > 250) {
        lastReport = now;
        onProgress(received, total);
      }
      controller.enqueue(chunk);
    },
    flush() {
      onProgress?.(received, total ?? received);
    },
  });
};

/**
 * Streams a response body into a new file in the folder, never holding the
 * whole episode in memory. The filesystem commits the write when it closes.
 */
export const writeToFolder = async (
  folder: FileSystemDirectoryHandle,
  filename: string,
  response: Response,
  signal?: AbortSignal,
  onProgress?: (received: number, total: number | null) => void,
) => {
  if (!response.body) throw new Error('Empty response');
  const declared = Number(response.headers.get('content-length'));
  const total = Number.isFinite(declared) && declared > 0 ? declared : null;
  const handle = await folder.getFileHandle(filename, { create: true });
  const writable = await handle.createWritable();
  onProgress?.(0, total);
  try {
    await response.body
      .pipeThrough(counter(total, onProgress))
      .pipeTo(writable, { signal });
  } catch (error) {
    await writable.abort().catch(() => {});
    // Aborting discards the staged write. Deleting this path could remove an
    // existing episode, or a file another tab has just finished writing.
    throw error;
  }
};
