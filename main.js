const { app, BrowserWindow, ipcMain } = require('electron');

// Single instance lock - prevent multiple app launches
const gotLock = app.requestSingleInstanceLock();
if (!gotLock) {
  app.quit();
  process.exit(0);
}
app.on('second-instance', () => {
  // Another instance was launched, focus the existing window
  const windows = BrowserWindow.getAllWindows();
  if (windows.length > 0) {
    const win = windows[0];
    if (win.isMinimized()) win.restore();
    win.focus();
  }
});
const path = require('path');
const fs = require('fs');
const http = require('http');

const HOME = require('os').homedir();
const SESSIONS_JSON = path.join(HOME, '.openclaw', 'agents', 'main', 'sessions', 'sessions.json');
const CONFIG_JSON = path.join(HOME, '.openclaw', 'openclaw.json');
const LABELS_FILE = path.join(HOME, '.openclaw', 'workspace', 'session-labels.json');

function getToken() {
  try { return JSON.parse(fs.readFileSync(CONFIG_JSON, 'utf8'))?.gateway?.auth?.token || ''; }
  catch { return ''; }
}

function loadLabels() {
  try { return fs.existsSync(LABELS_FILE) ? JSON.parse(fs.readFileSync(LABELS_FILE, 'utf8')) : {}; }
  catch { return {}; }
}

function saveLabels(labels) {
  fs.writeFileSync(LABELS_FILE, JSON.stringify(labels, null, 2));
}

function defaultTitle(key) {
  const parts = key.split(':');
  const last = parts[parts.length - 1];
  if (last && last.length > 8 && last.includes('-')) return last.substring(0, 8) + '...';
  return last || 'Session';
}

// --- IPC: Sessions ---
ipcMain.handle('sessions:list', () => {
  try {
    const data = JSON.parse(fs.readFileSync(SESSIONS_JSON, 'utf8'));
    const labels = loadLabels();
    const sessions = [];
    for (const [key, meta] of Object.entries(data)) {
      if (!key.startsWith('agent:main:') || !meta.sessionId || !meta.sessionFile) continue;
      sessions.push({
        key,
        title: labels[key] || defaultTitle(key),
        updatedAt: meta.updatedAt || 0,
        hasCustomLabel: !!labels[key],
        totalTokens: meta.totalTokens,
        contextTokens: meta.contextTokens,
        estimatedCostUsd: meta.estimatedCostUsd,
      });
    }
    sessions.sort((a, b) => b.updatedAt - a.updatedAt);
    return sessions;
  } catch { return []; }
});

ipcMain.handle('sessions:transcript', (_, key) => {
  try {
    const data = JSON.parse(fs.readFileSync(SESSIONS_JSON, 'utf8'));
    const meta = data[key];
    if (!meta?.sessionFile) return [];
    const msgs = [];
    for (const line of fs.readFileSync(meta.sessionFile, 'utf8').trim().split('\n')) {
      try {
        const e = JSON.parse(line);
        if (e.type !== 'message' || !e.message) continue;
        let c = e.message.content;
        if (Array.isArray(c)) {
          c = c.filter(x => x.type === 'text').map(x => x.text).join('\n');
          if (!c) continue;
        }
        if (typeof c !== 'string') c = String(c || '');
        // Filter out zero-width placeholder messages used to create sessions
        if (c.trim() === '\u200b') continue;
        msgs.push({ id: e.id, role: e.message.role, content: c });
      } catch {}
    }
    return msgs;
  } catch { return []; }
});

ipcMain.handle('sessions:setLabel', (_, key, label) => {
  const l = loadLabels(); l[key] = label; saveLabels(l); return true;
});

ipcMain.handle('sessions:deleteLabel', (_, key) => {
  const l = loadLabels(); delete l[key]; saveLabels(l); return true;
});

ipcMain.handle('sessions:new', () => {
  // No-op: frontend creates sessions optimistically, Gateway auto-creates on first message.
  return new Promise(resolve => { resolve(null); });
});

// --- IPC: Models ---
ipcMain.handle('models:list', () => {
  try {
    const cfg = JSON.parse(fs.readFileSync(CONFIG_JSON, 'utf8'));
    const providers = cfg.models?.providers || {};
    const models = [];
    for (const [pid, p] of Object.entries(providers)) {
      for (const m of (p.models || [])) {
        models.push({ id: `${pid}/${m.id}`, name: m.name || m.id, provider: pid, contextWindow: m.contextWindow });
      }
    }
    return models;
  } catch { return []; }
});

ipcMain.handle('models:default', () => {
  try { return JSON.parse(fs.readFileSync(CONFIG_JSON, 'utf8'))?.agents?.defaults?.model?.primary || null; }
  catch { return null; }
});

// --- Chat SSE ---
ipcMain.on('chat:send', (event, { sessionKey, messages, model, attachments }) => {
  const win = BrowserWindow.fromWebContents(event.sender);
  const token = getToken();
  // Gateway only accepts 'openclaw' or 'openclaw/<agentId>', not provider/model IDs
  const apiModel = (model && model.startsWith('openclaw')) ? model : 'openclaw';
  // If attachments are provided, convert them to base64 content in messages
  let processedMessages = messages;
  if (attachments && attachments.length > 0) {
    processedMessages = messages.map(function(m) {
      if (m.role !== 'user') return m;
      // Extract pure text content, stripping attachment indicator like "(N 个附件)"
      var pureText = m.content.replace(/\n\n\(\d+ 个附件\)/,'').replace(/^\(.*?个附件\)/,'').trim();
      var contentParts = [];
      if (pureText) {
        contentParts.push({ type: 'text', text: pureText });
      }
      attachments.forEach(function(att) {
        if (att.previewUrl) {
          // Image attachment: strip data URI prefix to get base64
          var base64Data = att.dataUrl.replace(/^data:[^;]+;base64,/, '');
          var mimeType = att.mimeType || 'image/jpeg';
          contentParts.push({ type: 'image_url', image_url: { url: 'data:' + mimeType + ';base64,' + base64Data } });
        } else {
          // File attachment: include as text describing the file, with base64 as fallback
          var base64Data = att.dataUrl.replace(/^data:[^;]+;base64,/, '');
          var mimeType = att.mimeType || 'application/octet-stream';
          var fileName = att.fileName || 'file';
          // Try image_url for images that lost their previewUrl flag
          if (mimeType.startsWith('image/')) {
            contentParts.push({ type: 'image_url', image_url: { url: 'data:' + mimeType + ';base64,' + base64Data } });
          } else {
            // For non-image files, include as text with file info
            contentParts.push({ type: 'text', text: '[附件: ' + fileName + ' (' + (att.sizeBytes ? (att.sizeBytes / 1024).toFixed(1) + ' KB' : '') + ')]' });
          }
        }
      });
      // If no content parts at all, use original text
      if (contentParts.length === 0) {
        contentParts.push({ type: 'text', text: m.content });
      }
      return { role: m.role, content: contentParts };
    });
  }
  const body = JSON.stringify({ model: apiModel, messages: processedMessages, stream: true });
  const req = http.request({
    hostname: '127.0.0.1', port: 18789, path: '/v1/chat/completions', method: 'POST',
    headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}`, 'x-openclaw-session-key': sessionKey },
  }, res => {
    // Check for error responses (non-SSE)
    const ct = res.headers['content-type'] || '';
    if (ct.indexOf('text/event-stream') < 0) {
      let errBody = '';
      res.on('data', c => errBody += c);
      res.on('end', () => {
        if (win) win.webContents.send('chat:error', 'Gateway error: ' + errBody);
      });
      return;
    }
    let buf = '';
    res.on('data', chunk => {
      buf += chunk.toString();
      const lines = buf.split('\n'); buf = lines.pop() || '';
      for (const line of lines) {
        const s = line.trim();
        if (!s.startsWith('data: ')) continue;
        const j = s.slice(6);
        if (j === '[DONE]') { if (win) win.webContents.send('chat:done'); return; }
        try {
          const delta = JSON.parse(j).choices?.[0]?.delta?.content;
          if (delta && win) win.webContents.send('chat:chunk', delta);
        } catch {}
      }
    });
    res.on('end', () => {
      if (buf.trim()) {
        try {
          const j = buf.trim().slice(6);
          if (j !== '[DONE]') {
            const delta = JSON.parse(j).choices?.[0]?.delta?.content;
            if (delta && win) win.webContents.send('chat:chunk', delta);
          }
        } catch {}
      }
      if (win) win.webContents.send('chat:done');
    });
    res.on('error', e => { if (win) win.webContents.send('chat:error', e.message); });
  });
  req.on('error', e => { if (win) win.webContents.send('chat:error', e.message); });
  req.write(body); req.end();
});

// --- Window ---
let mainWindow = null;
function createWindow() {
  mainWindow = new BrowserWindow({
    width: 1200, height: 800, minWidth: 900, minHeight: 600,
    title: 'OpenClaw',
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false,
    },
  });
  mainWindow.loadFile(path.join(__dirname, 'index.html'));

  // Handle theme changes from frontend
  ipcMain.on('theme-change', (_, theme) => {
    if (theme === 'dark') {
      mainWindow.setBackgroundColor('#0d1117');
    } else {
      mainWindow.setBackgroundColor('#f5f6f8');
    }
  });

  // Diagnostic: log any errors
  mainWindow.webContents.on('console-message', (e, level, message, line, sourceId) => {
    console.log('[PAGE ' + level + '] ' + message + ' (' + sourceId + ':' + line + ')');
  });
  mainWindow.webContents.on('render-process-gone', (e, details) => {
    console.log('[CRASH]', details);
  });
  mainWindow.webContents.on('did-finish-load', () => {
    mainWindow.webContents.executeJavaScript(`
      console.log('DIAG sessions:', typeof sessions, sessions ? sessions.length : 'N/A');
      console.log('DIAG models:', typeof models, models ? models.length : 'N/A');
      console.log('DIAG selectedModel:', typeof selectedModel, selectedModel);
      console.log('DIAG activeKey:', typeof activeKey, activeKey);
      console.log('DIAG oc:', typeof window.oc);
      console.log('DIAG sendMsg:', typeof window.sendMsg);
      if (window.oc) {
        window.oc.listSessions().then(s => console.log('DIAG oc.listSessions:', s.length))
          .catch(e => console.log('DIAG oc.listSessions ERROR:', e));
        window.oc.getModels().then(m => console.log('DIAG oc.getModels:', m.length))
          .catch(e => console.log('DIAG oc.getModels ERROR:', e));
      }
    `).catch(e => console.log('DIAG inject error:', e));
  });
}

app.whenReady().then(createWindow);
app.on('window-all-closed', () => { if (process.platform !== 'darwin') app.quit(); });
app.on('activate', () => { if (BrowserWindow.getAllWindows().length === 0) createWindow(); });
