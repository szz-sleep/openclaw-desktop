const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('oc', {
  listSessions: () => ipcRenderer.invoke('sessions:list'),
  getTranscript: (key) => ipcRenderer.invoke('sessions:transcript', key),
  setLabel: (key, label) => ipcRenderer.invoke('sessions:setLabel', key, label),
  deleteLabel: (key) => ipcRenderer.invoke('sessions:deleteLabel', key),
  newSession: () => ipcRenderer.invoke('sessions:new'),
  getModels: () => ipcRenderer.invoke('models:list'),
  getDefaultModel: () => ipcRenderer.invoke('models:default'),
  sendChat: (key, msgs, model) => ipcRenderer.send('chat:send', { sessionKey: key, messages: msgs, model, attachments: null }),
  sendChatWithAttachments: (key, msgs, attachments, model) => ipcRenderer.send('chat:send', { sessionKey: key, messages: msgs, model, attachments: attachments }),
  onChunk: (cb) => ipcRenderer.on('chat:chunk', (_, c) => cb(c)),
  onDone: (cb) => ipcRenderer.on('chat:done', () => cb()),
  onError: (cb) => ipcRenderer.on('chat:error', (_, e) => cb(e)),
  clearListeners: () => {
    ipcRenderer.removeAllListeners('chat:chunk');
    ipcRenderer.removeAllListeners('chat:done');
    ipcRenderer.removeAllListeners('chat:error');
  },
  notifyThemeChange: (theme) => ipcRenderer.send('theme-change', theme),
});
