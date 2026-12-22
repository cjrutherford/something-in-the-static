const { contextBridge, ipcRenderer } = require('electron');
contextBridge.exposeInMainWorld('sill', {
  ready: () => ipcRenderer.send('pet:ready'),
  listen: fn => ipcRenderer.on('pet:frame', (_, snapshot) => fn(snapshot)),
  onFeedback: fn => ipcRenderer.on('pet:feedback', (_, msg) => fn(msg)),
  action: id => ipcRenderer.send('pet:action', id),
  care: action => ipcRenderer.send('pet:care', action),
  setInteractive: active => ipcRenderer.send('pet:interactive', Boolean(active)),
  setExpanded: expanded => ipcRenderer.send('pet:expand', Boolean(expanded)),
  drag: delta => ipcRenderer.send('pet:drag', delta)
});
