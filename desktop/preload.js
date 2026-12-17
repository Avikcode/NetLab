// The page asks the app (main.js) to work with the save folder; it gets nothing else from Node.
const { contextBridge, ipcRenderer } = require('electron');
contextBridge.exposeInMainWorld('netlabFS', {
  pick: () => ipcRenderer.invoke('nl-pick'),
  write: (dir, name, text) => ipcRenderer.invoke('nl-write', dir, name, text),
  list: dir => ipcRenderer.invoke('nl-list', dir),
  read: (dir, name) => ipcRenderer.invoke('nl-read', dir, name),
  remove: (dir, name) => ipcRenderer.invoke('nl-remove', dir, name),
  relaunch: () => ipcRenderer.invoke('nl-relaunch'),
  clip: () => ipcRenderer.invoke('nl-clip'),
  reveal: dir => ipcRenderer.invoke('nl-reveal', dir)
});
