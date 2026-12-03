type DownloadPayload = {
  url: string;
  filename: string;
  downloadId?: string;
};

export const isElectron = () =>
  typeof window !== 'undefined' && !!window.electronAPI;

export const canOpenElectronAuthWindow = () =>
  typeof window !== 'undefined' && !!window.electronAPI?.openAuthWindow;

export const openElectronAuthWindow = async (url: string) => {
  if (!canOpenElectronAuthWindow()) return null;
  return window.electronAPI?.openAuthWindow?.({ url }) ?? null;
};

export const downloadEpisodeViaElectron = async (payload: DownloadPayload) => {
  if (!isElectron() || !window.electronAPI?.downloadEpisode) return null;
  return window.electronAPI.downloadEpisode(payload);
};

export const cancelElectronDownload = async (downloadId: string) => {
  if (!isElectron() || !window.electronAPI?.cancelDownload) return null;
  return window.electronAPI.cancelDownload(downloadId);
};

export const subscribeElectronDownloadProgress = (
  downloadId: string,
  callback: (received: number, total: number | null) => void,
): (() => void) => {
  if (!isElectron() || !window.electronAPI?.onDownloadProgress) {
    return () => {};
  }
  return window.electronAPI.onDownloadProgress((progress) => {
    if (progress?.downloadId === downloadId) {
      callback(progress.received, progress.total);
    }
  });
};

export const remoteRequest = async (payload: {
  path: string;
  method?: string;
  headers?: Record<string, string>;
  body?: unknown;
}): Promise<{ ok: boolean; status: number; data: unknown } | null> => {
  if (!isElectron() || !window.electronAPI?.remoteRequest) return null;
  return window.electronAPI.remoteRequest(payload);
};

export const authSignIn = async () => {
  if (!isElectron() || !window.electronAPI?.authSignIn) return null;
  return window.electronAPI.authSignIn();
};

export const authGetSession = async () => {
  if (!isElectron() || !window.electronAPI?.authGetSession) return null;
  return window.electronAPI.authGetSession();
};

export const authSignOut = async () => {
  if (!isElectron() || !window.electronAPI?.authSignOut) return null;
  return window.electronAPI.authSignOut();
};
