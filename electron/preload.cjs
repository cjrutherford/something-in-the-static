const { contextBridge, ipcRenderer } = require('electron');
contextBridge.exposeInMainWorld('desktopPet', {
  onAway: fn => ipcRenderer.on('pet:away', (_, away) => fn(away)),
  toggle: () => ipcRenderer.invoke('pet:toggle'),
  update: snapshot => ipcRenderer.send('pet:update', snapshot)
});
