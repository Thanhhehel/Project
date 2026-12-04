// main.js
'use strict';

const {
  app,
  BrowserWindow,
  ipcMain,
  dialog,
  clipboard,
  shell,
  nativeImage,
} = require('electron');
const path = require('path');
const os = require('os');
const fs = require('fs');
const http = require('http');
const https = require('https');
const crypto = require('crypto');

const { RemoteClient } = require('./remote-client');
const { REMOTE_CHANNELS, EVENT_CHANNELS } = require('./channels');
const { Updater } = require('./updater');

function loadServerUrl() {
  if (process.env.ZALOTOOL_SERVER) {
    return process.env.ZALOTOOL_SERVER;
  }
  try {
    const cfg = JSON.parse(
      fs.readFileSync(path.join(__dirname, 'server.json'), 'utf8')
    );
    if (cfg.serverUrl) {
      return cfg.serverUrl;
    }
  } catch {}
  return 'http://127.0.0.1:8787';
}

const remote = new RemoteClient({ serverUrl: loadServerUrl() });
let mainWindow = null;
const BUILTIN_UI_DIR = path.join(__dirname, 'renderer');
let updater = null;
let uiReadyTimer = null;

function clientConfigPath() {
  return path.join(app.getPath('userData'), 'client.json');
}

function readClientConfig() {
  try {
    return JSON.parse(fs.readFileSync(clientConfigPath(), 'utf8')) || {};
  } catch {
    return {};
  }
}

function writeClientConfig(config) {
  fs.mkdirSync(app.getPath('userData'), { recursive: true });
  fs.writeFileSync(clientConfigPath(), JSON.stringify(config, null, 2), 'utf8');
}

function readLegacyConfig() {
  try {
    return (
      JSON.parse(
        fs.readFileSync(path.join(app.getPath('userData'), 'config.json'), 'utf8')
      ) || {}
    );
  } catch {
    return {};
  }
}

function getDeviceId() {
  const clientCfg = readClientConfig();
  if (clientCfg.deviceId) {
    return clientCfg.deviceId;
  }

  const legacyCfg = readLegacyConfig();
  let deviceId = legacyCfg.deviceId;

  if (!deviceId) {
    let macAddress = '';
    try {
      const interfaces = os.networkInterfaces();
      for (const ifaceName of Object.keys(interfaces)) {
        for (const addr of interfaces[ifaceName] || []) {
          if (!addr.internal && addr.mac && addr.mac !== '00:00:00:00:00:00') {
            macAddress = addr.mac;
            break;
          }
        }
        if (macAddress) {
          break;
        }
      }
    } catch {}

    const raw = [os.hostname(), macAddress, os.platform(), os.arch()].join('|');
    deviceId = crypto.createHash('sha256').update(raw).digest('hex').slice(0, 32);
  }

  try {
    writeClientConfig({ ...readClientConfig(), deviceId });
  } catch {}

  return deviceId;
}

function logError(context, err) {
  try {
    const line =
      '[' +
      new Date().toISOString() +
      '] ' +
      context +
      ': ' +
      (err?.stack || err) +
      '\n';
    fs.appendFileSync(
      path.join(app.getPath('userData'), 'client-error.log'),
      line,
      'utf8'
    );
  } catch {}
}

ipcMain.handle('license:get', async () => {
  const clientCfg = readClientConfig();
  const legacyCfg = readLegacyConfig();
  return {
    key: clientCfg.licenseKey || legacyCfg.licenseKey || '',
    expiresAt: clientCfg.licenseExpiresAt ?? null,
    verifiedAt: clientCfg.licenseVerifiedAt || 0,
    deviceId: getDeviceId(),
  };
});

ipcMain.handle('license:clear', async () => {
  const clientCfg = readClientConfig();
  delete clientCfg.licenseKey;
  delete clientCfg.licenseExpiresAt;
  delete clientCfg.licenseVerifiedAt;
  writeClientConfig(clientCfg);
  await remote.logout();
  return { ok: true };
});

ipcMain.handle('license:verify', async (_event, payload) => {
  const key = String((payload && payload.key) || '')
    .trim()
    .toUpperCase();
  if (!key) {
    return {
      ok: false,
      reason: 'invalid',
      message: 'Nhập key kích hoạt.',
    };
  }

  const result = await remote.authenticate(key, getDeviceId());
  if (result && result.ok) {
    writeClientConfig({
      ...readClientConfig(),
      licenseKey: key,
      licenseExpiresAt: result.expiresAt
        ? new Date(result.expiresAt).getTime()
        : null,
      licenseVerifiedAt: Date.now(),
    });
  }
  return result;
});

remote.setCredentialsProvider(() => {
  const key = readClientConfig().licenseKey || readLegacyConfig().licenseKey || '';
  if (key) {
    return {
      key: String(key).trim().toUpperCase(),
      deviceId: getDeviceId(),
    };
  }
  return null;
});

remote.on('license-revoked', (payload) => {
  logError('license-revoked', JSON.stringify(payload || {}));
  if (mainWindow && !mainWindow.isDestroyed()) {
    mainWindow.webContents.reload();
  }
});

for (const channel of REMOTE_CHANNELS) {
  ipcMain.handle(channel, async (_event, ...args) => {
    try {
      return await remote.invoke(channel, args);
    } catch (err) {
      logError('remote:' + channel, err);
      throw err;
    }
  });
}

const EVENTS = new Set(EVENT_CHANNELS);
remote.on('event', (channel, payload) => {
  if (!EVENTS.has(channel)) {
    return;
  }
  const webContents =
    mainWindow && !mainWindow.isDestroyed() ? mainWindow.webContents : null;
  if (!webContents) {
    return;
  }
  try {
    webContents.send(channel, payload);
  } catch (err) {
    logError('forward-event', err);
  }
});

ipcMain.handle('confirm-dialog', async (_event, { message, title } = {}) => {
  const parentWin = BrowserWindow.getFocusedWindow() || mainWindow;
  const result = await dialog.showMessageBox(parentWin, {
    type: 'question',
    buttons: ['Hủy', 'Đồng ý'],
    defaultId: 1,
    cancelId: 0,
    title: title || 'Xác nhận',
    message: message || '',
  });
  return { ok: result.response === 1 };
});

ipcMain.handle('info-dialog', async (_event, { message, title, type } = {}) => {
  const parentWin = BrowserWindow.getFocusedWindow() || mainWindow;
  await dialog.showMessageBox(parentWin, {
    type: type || 'info',
    buttons: ['OK'],
    title: title || 'Thông báo',
    message: message || '',
  });
  return { ok: true };
});

ipcMain.handle('chat:open-link', async (_event, { url } = {}) => {
  try {
    const parsed = new URL(String(url || ''));
    if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') {
      throw new Error('Chi cho phep mo lien ket HTTP/HTTPS.');
    }
    await shell.openExternal(parsed.toString());
    return { ok: true };
  } catch (err) {
    return { ok: false, error: err?.message || String(err) };
  }
});

ipcMain.handle('chat:copy-text', async (_event, { text } = {}) => {
  clipboard.writeText(String(text || ''));
  return { ok: true };
});

function downloadMedia(urlStr, redirects = 0) {
  return new Promise((resolve, reject) => {
    const url = new URL(String(urlStr || ''));
    if (url.protocol !== 'https:' && url.protocol !== 'http:') {
      return reject(new Error('URL anh khong hop le.'));
    }

    const transport = url.protocol === 'https:' ? https : http;
    const req = transport.get(url, (res) => {
      if (
        res.statusCode >= 300 &&
        res.statusCode < 400 &&
        res.headers.location &&
        redirects < 5
      ) {
        res.resume();
        return resolve(
          downloadMedia(new URL(res.headers.location, url).toString(), redirects + 1)
        );
      }
      if (res.statusCode !== 200) {
        res.resume();
        return reject(new Error('Khong tai duoc anh (HTTP ' + res.statusCode + ').'));
      }

      const chunks = [];
      let totalBytes = 0;
      res.on('data', (chunk) => {
        totalBytes += chunk.length;
        if (totalBytes > 41943040) {
          req.destroy(new Error('Anh vuot qua gioi han 40 MB.'));
          return;
        }
        chunks.push(chunk);
      });
      res.on('end', () => {
        const buffer = Buffer.concat(chunks);
        if (!buffer.length) {
          return reject(new Error('Anh tai ve rong.'));
        }
        resolve({ buffer });
      });
    });

    req.setTimeout(20000, () => req.destroy(new Error('Tai anh qua lau.')));
    req.on('error', reject);
  });
}

ipcMain.handle('chat:copy-image', async (_event, { url } = {}) => {
  try {
    const { buffer } = await downloadMedia(url);
    const img = nativeImage.createFromBuffer(buffer);
    if (img.isEmpty()) {
      throw new Error('Dinh dang anh khong duoc ho tro.');
    }
    clipboard.writeImage(img);
    return { ok: true };
  } catch (err) {
    return { ok: false, error: err?.message || String(err) };
  }
});

ipcMain.handle('chat:save-image', async (_event, { url } = {}) => {
  try {
    const parsed = new URL(String(url || ''));
    const ext =
      parsed.pathname.match(/\.(png|jpe?g|gif|webp|bmp|avif)$/i)?.[1] || 'png';
    const saveResult = await dialog.showSaveDialog({
      title: 'Luu anh tin nhan',
      defaultPath: 'zalo-image-' + Date.now() + '.' + ext,
      filters: [{ name: 'Anh', extensions: [ext] }],
    });
    if (saveResult.canceled || !saveResult.filePath) {
      return { ok: false, canceled: true };
    }
    const { buffer } = await downloadMedia(parsed.toString());
    fs.writeFileSync(saveResult.filePath, buffer);
    return { ok: true, filePath: saveResult.filePath };
  } catch (err) {
    return { ok: false, error: err?.message || String(err) };
  }
});

ipcMain.handle('pick-files', async () => {
  const result = await dialog.showOpenDialog({
    title: 'Chon anh / file dinh kem',
    properties: ['openFile', 'multiSelections'],
    filters: [
      { name: 'Anh', extensions: ['jpg', 'jpeg', 'png', 'gif', 'webp'] },
      { name: 'Tat ca', extensions: ['*'] },
    ],
  });
  if (result.canceled) {
    return { files: [] };
  }
  return {
    files: result.filePaths.map((filePath) => ({
      path: filePath,
      name: path.basename(filePath),
    })),
  };
});

const pastedTempFiles = new Set();

function pasteTempDir() {
  return path.resolve(path.join(app.getPath('temp'), 'zalo-tool-paste'));
}

function cleanupPasted(filePaths = null) {
  const targets = Array.isArray(filePaths)
    ? filePaths.map((p) => path.resolve(String(p || '')))
    : [...pastedTempFiles];

  for (const target of targets) {
    if (!target || !pastedTempFiles.has(target)) {
      continue;
    }
    try {
      fs.unlinkSync(target);
    } catch {}
    pastedTempFiles.delete(target);
  }
}

ipcMain.handle('chat:paste-image', async () => {
  try {
    const img = clipboard.readImage();
    if (!img || img.isEmpty()) {
      return { ok: false, noImage: true, error: 'Clipboard khong co anh.' };
    }
    const pngBuffer = img.toPNG();
    if (!pngBuffer?.length) {
      return {
        ok: false,
        noImage: true,
        error: 'Khong doc duoc anh trong clipboard.',
      };
    }
    const tempDir = pasteTempDir();
    fs.mkdirSync(tempDir, { recursive: true });
    const fileName =
      'clipboard-' + Date.now() + '-' + crypto.randomUUID().slice(0, 8) + '.png';
    const filePath = path.resolve(path.join(tempDir, fileName));
    fs.writeFileSync(filePath, pngBuffer);
    pastedTempFiles.add(filePath);
    return {
      ok: true,
      file: {
        path: filePath,
        name: fileName,
        size: pngBuffer.length,
        type: 'image/png',
        temporary: true,
      },
    };
  } catch (err) {
    return { ok: false, error: err?.message || String(err) };
  }
});

ipcMain.handle('chat:cleanup-temp-files', async (_event, { filePaths } = {}) => {
  cleanupPasted(Array.isArray(filePaths) ? filePaths : []);
  return { ok: true };
});

function createWindow() {
  const win = new BrowserWindow({
    width: 1280,
    height: 820,
    minWidth: 980,
    minHeight: 600,
    backgroundColor: '#0f1420',
    title: 'NguyenChiHuong Zalo Desktop',
    icon: path.join(__dirname, 'renderer', 'assets', 'zalo-tool-logo.png'),
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false,
      devTools: !app.isPackaged,
    },
  });

  win.removeMenu();
  const activeUi = updater.resolveActiveUi();
  win.loadFile(path.join(activeUi.dir, 'index.html'));

  win.webContents.on('did-finish-load', () => armUiWatchdog(win));
  win.webContents.on(
    'did-fail-load',
    (_event, _errorCode, _errorDescription, _validatedURL, isMainFrame) => {
      if (isMainFrame !== false) {
        fallbackToBuiltinUi(win, 'did-fail-load');
      }
    }
  );
  win.webContents.on('render-process-gone', () =>
    fallbackToBuiltinUi(win, 'render-process-gone')
  );
  win.webContents.on('before-input-event', (event, input) => {
    const key = String(input.key || '').toUpperCase();
    const isDevToolsShortcut =
      (input.control || input.meta) &&
      input.shift &&
      (key === 'I' || key === 'J' || key === 'C');
    if (key === 'F12' || isDevToolsShortcut) {
      event.preventDefault();
    }
  });

  if (app.isPackaged) {
    win.webContents.on('devtools-opened', () => win.webContents.closeDevTools());
  }

  win.on('closed', () => {
    if (mainWindow === win) {
      mainWindow = null;
    }
  });

  mainWindow = win;
}

function armUiWatchdog(win) {
  clearTimeout(uiReadyTimer);
  if (updater?.active?.source !== 'update') {
    return;
  }
  uiReadyTimer = setTimeout(
    () => fallbackToBuiltinUi(win, 'ui-ready-timeout'),
    20000
  );
}

function fallbackToBuiltinUi(win, reason) {
  clearTimeout(uiReadyTimer);
  if (!updater || !updater.markActiveBad()) {
    return;
  }
  logError('ui-fallback', reason + ' (ui ' + updater.active?.version + ')');
  const activeUi = updater.resolveActiveUi();
  if (win && !win.isDestroyed()) {
    win.loadFile(path.join(activeUi.dir, 'index.html'));
  }
}

ipcMain.handle('ui:ready', async () => {
  clearTimeout(uiReadyTimer);
  return true;
});

ipcMain.handle('update:get', async () => updater.getStatus());
ipcMain.handle('update:check', async () => updater.checkAll());

ipcMain.handle('update:apply', async () => {
  const kind = updater.apply();
  if (kind === 'ui' && mainWindow && !mainWindow.isDestroyed()) {
    const activeUi = updater.resolveActiveUi();
    mainWindow.loadFile(path.join(activeUi.dir, 'index.html'));
    updater.setStatus({ ui: { state: 'latest' } });
  }
  return { ok: !!kind, kind };
});

app.whenReady().then(() => {
  updater = new Updater({
    serverUrl: loadServerUrl(),
    builtinDir: BUILTIN_UI_DIR,
    publicKeyPath: path.join(__dirname, 'update-public.pem'),
  });

  updater.on('status', (status) => {
    if (mainWindow && !mainWindow.isDestroyed()) {
      try {
        mainWindow.webContents.send('update-status', status);
      } catch {}
    }
  });

  createWindow();
  setTimeout(() => updater.checkAll().catch(() => {}), 8000);
  setInterval(() => updater.checkAll().catch(() => {}), 1800000);

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) {
      createWindow();
    }
  });
});

app.on('before-quit', () => {
  cleanupPasted();
  remote.stopEvents();
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') {
    app.quit();
  }
});
