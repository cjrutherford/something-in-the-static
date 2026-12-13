const { contextBridge, ipcRenderer } = require('electron');
contextBridge.exposeInMainWorld('sill', {
  listen: fn => ipcRenderer.on('pet:frame', (_, snapshot) => fn(snapshot)),
  action: id => ipcRenderer.send('pet:action', id)
});
