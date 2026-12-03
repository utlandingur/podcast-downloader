const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('electronAPI', {
  isElectron: true,
  downloadEpisode: (payload) => ipcRenderer.invoke('download-episode', payload),
  cancelDownload: (downloadId) =>
    ipcRenderer.invoke('cancel-download', downloadId),
  onDownloadProgress: (callback) => {
    const listener = (_event, progress) => callback(progress);
    ipcRenderer.on('download-progress', listener);
    return () => ipcRenderer.removeListener('download-progress', listener);
  },
  openAuthWindow: (payload) => ipcRenderer.invoke('open-auth-window', payload),
  authSignIn: () => ipcRenderer.invoke('auth-sign-in'),
  authGetSession: () => ipcRenderer.invoke('auth-get-session'),
  authSignOut: () => ipcRenderer.invoke('auth-sign-out'),
  remoteRequest: (payload) => ipcRenderer.invoke('remote-request', payload),
});
