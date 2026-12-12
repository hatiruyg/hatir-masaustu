// Program ile masaüstü arasındaki güvenli köprü
const { contextBridge, ipcRenderer } = require('electron');
const arg = k => (process.argv.find(a => a.startsWith('--' + k + '=')) || '').slice(k.length + 3);
contextBridge.exposeInMainWorld('hatirDesktop', {
  device: arg('hv-device'),
  name: arg('hv-name'),
  platform: arg('hv-platform'),
  version: arg('hv-version'),
  whatsapp: (phone, text, mode) => ipcRenderer.invoke('hv:whatsapp', { phone, text, mode }),
  autoBackup: json => ipcRenderer.invoke('hv:autoBackup', json),
  openBackupDir: () => ipcRenderer.invoke('hv:openBackupDir'),
  saveFile: (name, content) => ipcRenderer.invoke('hv:saveFile', { name, content }),
  openExternal: url => ipcRenderer.invoke('hv:openExternal', url),
  legacy: () => ipcRenderer.invoke('hv:legacy')
});
