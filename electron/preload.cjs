const { contextBridge, ipcRenderer } = require('electron');
contextBridge.exposeInMainWorld('desktopPet', {
  onAway: fn => ipcRenderer.on('pet:away', (_, away) => fn(away)),
  onState: fn => ipcRenderer.on('pet:state', (_, state) => fn(state)),
  onCare: fn => ipcRenderer.on('pet:care', (_, req) => fn(req)),
  onRequestSnapshot: fn => ipcRenderer.on('pet:request-snapshot', () => fn()),
  toggle: () => ipcRenderer.invoke('pet:toggle'),
  update: snapshot => ipcRenderer.send('pet:update', snapshot),
  sendFeedback: message => ipcRenderer.send('pet:feedback', message)
});
contextBridge.exposeInMainWorld('sanctuaryAuth', {
  open: data => ipcRenderer.invoke('sanctuary:open', data),
  read: () => ipcRenderer.invoke('sanctuary:read'),
  write: data => ipcRenderer.invoke('sanctuary:write', data),
  addListener: (_, fn) => {
    ipcRenderer.on('sanctuary:callback', (_, data) => fn(data));
    return ipcRenderer.invoke('sanctuary:ready');
  }
});
