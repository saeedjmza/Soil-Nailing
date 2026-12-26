const { app, BrowserWindow, Menu, shell, dialog } = require('electron');
const http = require('http');
const path = require('path');
const fs = require('fs');

let mainWindow = null;
let localServer = null;
let localPort = 47292;

const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.mjs': 'application/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.webmanifest': 'application/manifest+json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.ico': 'image/x-icon',
  '.woff': 'font/woff',
  '.woff2': 'font/woff2',
  '.ttf': 'font/ttf',
  '.webp': 'image/webp',
  '.wasm': 'application/wasm',
};

function resolveDataDir() {
  const baseDir = process.env.PORTABLE_EXECUTABLE_DIR
    ? path.join(process.env.PORTABLE_EXECUTABLE_DIR, 'SoilNailData')
    : path.join(app.getPath('userData'), 'SoilNailData');
  try {
    fs.mkdirSync(baseDir, { recursive: true });
    const probe = path.join(baseDir, '.write_test');
    fs.writeFileSync(probe, 'ok');
    fs.unlinkSync(probe);
    return baseDir;
  } catch {
    const fallback = path.join(app.getPath('userData'), 'SoilNailData');
    fs.mkdirSync(fallback, { recursive: true });
    return fallback;
  }
}

function isSafeStorageKey(key) {
  return typeof key === 'string' && key.length > 0 && key.length <= 64 && /^[a-zA-Z0-9_-]+$/.test(key);
}

function startLocalServer(distDir, dataDir) {
  return new Promise((resolve, reject) => {
    const server = http.createServer((req, res) => {
      try {
        const reqUrl = new URL(req.url || '/', 'http://127.0.0.1');
        const pathname = decodeURIComponent(reqUrl.pathname);

        if (pathname === '/api/ping') {
          res.writeHead(200, { 'Content-Type': 'text/plain; charset=utf-8', 'Cache-Control': 'no-store' });
          res.end('OK');
          return;
        }

        if (pathname === '/api/storage') {
          const key = reqUrl.searchParams.get('key') || '';
          if (!isSafeStorageKey(key)) {
            res.writeHead(400, { 'Content-Type': 'text/plain; charset=utf-8' });
            res.end('Invalid key');
            return;
          }
          const storePath = path.join(dataDir, `${key}.json`);
          if (req.method === 'GET') {
            if (fs.existsSync(storePath)) {
              const raw = fs.readFileSync(storePath);
              res.writeHead(200, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' });
              res.end(raw);
            } else {
              res.writeHead(404, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' });
              res.end('null');
            }
            return;
          }
          if (req.method === 'POST') {
            const chunks = [];
            let total = 0;
            req.on('data', (chunk) => {
              total += chunk.length;
              if (total <= 16 * 1024 * 1024) chunks.push(chunk);
            });
            req.on('end', () => {
              try {
                fs.mkdirSync(dataDir, { recursive: true });
                fs.writeFileSync(storePath, Buffer.concat(chunks));
                res.writeHead(200, { 'Content-Type': 'application/json; charset=utf-8' });
                res.end('{"ok":true}');
              } catch (err) {
                res.writeHead(500, { 'Content-Type': 'text/plain; charset=utf-8' });
                res.end(String(err));
              }
            });
            return;
          }
          res.writeHead(405, { 'Content-Type': 'text/plain; charset=utf-8' });
          res.end('Method Not Allowed');
          return;
        }

        const relPath = pathname.replace(/^\/+/, '') || 'index.html';
        const rootDir = path.resolve(distDir);
        const resolved = path.resolve(rootDir, relPath);
        const relativeToRoot = path.relative(rootDir, resolved);
        if (relativeToRoot.startsWith('..') || path.isAbsolute(relativeToRoot)) {
          res.writeHead(403);
          res.end('Forbidden');
          return;
        }

        let targetFile = resolved;
        if (!fs.existsSync(targetFile) || fs.statSync(targetFile).isDirectory()) {
          if (!path.extname(relPath)) {
            targetFile = path.join(distDir, 'index.html');
          } else {
            res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
            res.end('Not Found');
            return;
          }
        }

        const ext = path.extname(targetFile).toLowerCase();
        const mime = MIME_TYPES[ext] || 'application/octet-stream';
        fs.readFile(targetFile, (readErr, fileBuf) => {
          if (readErr) {
            res.writeHead(500, { 'Content-Type': 'text/plain; charset=utf-8' });
            res.end(String(readErr));
            return;
          }
          res.writeHead(200, {
            'Content-Type': mime,
            'Content-Length': fileBuf.length,
            'Cache-Control': ext === '.html' || ext === '.js' && targetFile.endsWith('sw.js') ? 'no-cache' : 'public, max-age=31536000',
          });
          res.end(fileBuf);
        });
      } catch (err) {
        res.writeHead(500, { 'Content-Type': 'text/plain; charset=utf-8' });
        res.end(String(err));
      }
    });

    let tryPort = 47292;
    const tryListen = () => {
      server.once('error', (err) => {
        if (err.code === 'EADDRINUSE' && tryPort < 47302) {
          tryPort += 1;
          tryListen();
        } else if (err.code === 'EADDRINUSE') {
          tryPort = 0;
          tryListen();
        } else {
          reject(err);
        }
      });
      server.listen(tryPort, '127.0.0.1', () => {
        const addr = server.address();
        localPort = typeof addr === 'object' && addr ? addr.port : tryPort;
        localServer = server;
        resolve(localPort);
      });
    };
    tryListen();
  });
}

function getAppRoot() {
  return app.isPackaged ? app.getAppPath() : path.resolve(__dirname, '..');
}

function getWindowIcon() {
  const appRoot = getAppRoot();
  const candidates = [
    path.join(appRoot, 'build/icon.ico'),
    path.join(appRoot, 'dist/favicon.ico'),
    path.join(appRoot, 'dist/app-icon.png'),
    path.join(__dirname, '../build/icon.ico'),
    path.join(__dirname, '../public/app-icon.png'),
  ];
  for (const c of candidates) {
    if (fs.existsSync(c)) return c;
  }
  return undefined;
}

function showMainWindow() {
  if (!mainWindow || mainWindow.isDestroyed()) return;
  if (!mainWindow.isVisible()) {
    mainWindow.maximize();
    mainWindow.show();
    mainWindow.focus();
  }
}

async function createWindow() {
  const appRoot = getAppRoot();
  const distCandidates = [
    path.join(appRoot, 'dist'),
    path.join(__dirname, '../dist'),
  ];
  const distDir = distCandidates.find((d) => fs.existsSync(path.join(d, 'index.html'))) || distCandidates[0];
  const distIndex = path.join(distDir, 'index.html');
  const dataDir = resolveDataDir();

  mainWindow = new BrowserWindow({
    width: 1440,
    height: 920,
    minWidth: 1024,
    minHeight: 720,
    title: 'AASHTO LRFD (2020) & FHWA GEC-7 Soil Nail Design Suite - Standalone Desktop',
    icon: getWindowIcon(),
    backgroundColor: '#0f172a',
    webPreferences: {
      nodeIntegration: false,
      contextIsolation: true,
      sandbox: true,
      webSecurity: true,
    },
    show: false,
  });

  mainWindow.webContents.setWindowOpenHandler(({ url }) => {
    if (url.startsWith('http://127.0.0.1') || url.startsWith('about:blank') || url.startsWith('blob:')) {
      return { action: 'allow' };
    }
    if (url.startsWith('https://') || url.startsWith('http://')) {
      shell.openExternal(url);
    }
    return { action: 'deny' };
  });

  // Register listeners BEFORE loadURL so ready-to-show can never be missed
  mainWindow.once('ready-to-show', () => {
    showMainWindow();
  });

  // Safety fallback in case ready-to-show is delayed or skipped on certain GPU drivers
  const showFallbackTimer = setTimeout(() => {
    showMainWindow();
  }, 2500);

  mainWindow.once('show', () => {
    clearTimeout(showFallbackTimer);
  });

  mainWindow.webContents.on('did-fail-load', (_event, errorCode, errorDescription, validatedURL, isMainFrame) => {
    if (!isMainFrame) return;
    showMainWindow();
    dialog.showErrorBox(
      'Soil Nail Design Suite - Load Error',
      `Failed to load application page.\nURL: ${validatedURL}\nError (${errorCode}): ${errorDescription}`
    );
  });

  mainWindow.webContents.on('render-process-gone', (_event, details) => {
    dialog.showErrorBox(
      'Soil Nail Design Suite - Renderer Error',
      `The display process stopped unexpectedly (${details.reason}).\nPlease restart the application.`
    );
  });

  try {
    if (fs.existsSync(distIndex)) {
      const port = await startLocalServer(distDir, dataDir);
      await mainWindow.loadURL(`http://127.0.0.1:${port}/`);
    } else if (!app.isPackaged) {
      await mainWindow.loadURL('http://localhost:3000');
    } else {
      throw new Error(`Bundled application files not found at:\n${distIndex}`);
    }
  } catch (err) {
    clearTimeout(showFallbackTimer);
    showMainWindow();
    dialog.showErrorBox(
      'Soil Nail Design Suite - Startup Error',
      `Unable to start the standalone desktop application:\n\n${err && err.stack ? err.stack : String(err)}`
    );
  }

  const menuTemplate = [
    {
      label: 'File',
      submenu: [
        {
          label: 'New Project (Ctrl+N)',
          accelerator: 'CmdOrCtrl+N',
          click: () => {
            mainWindow.webContents.executeJavaScript('window.dispatchEvent(new CustomEvent("snda:new-project"))');
          },
        },
        {
          label: 'Open Project (*.SNDA)...',
          accelerator: 'CmdOrCtrl+O',
          click: () => {
            mainWindow.webContents.executeJavaScript('window.dispatchEvent(new CustomEvent("snda:open-project"))');
          },
        },
        {
          label: 'Save Project (*.SNDA)',
          accelerator: 'CmdOrCtrl+S',
          click: () => {
            mainWindow.webContents.executeJavaScript('window.dispatchEvent(new CustomEvent("snda:save-project"))');
          },
        },
        { type: 'separator' },
        {
          label: 'Export PDF / Print Calculation Report...',
          accelerator: 'CmdOrCtrl+P',
          click: () => {
            mainWindow.webContents.executeJavaScript('window.dispatchEvent(new CustomEvent("snda:open-report"))');
          },
        },
        { type: 'separator' },
        { role: 'quit', label: 'Exit Application' },
      ],
    },
    {
      label: 'View',
      submenu: [
        { role: 'reload', label: 'Refresh (F5)' },
        { role: 'forceReload', label: 'Force Refresh (Ctrl+F5)' },
        { type: 'separator' },
        { role: 'resetZoom', label: 'Default Zoom' },
        { role: 'zoomIn', label: 'Zoom In' },
        { role: 'zoomOut', label: 'Zoom Out' },
        { type: 'separator' },
        { role: 'togglefullscreen', label: 'Toggle Fullscreen (F11)' },
      ],
    },
    {
      label: 'Design & Tools',
      submenu: [
        {
          label: 'Soil Nail LRFD Design Calculations',
          click: () => {
            mainWindow.webContents.executeJavaScript('window.dispatchEvent(new CustomEvent("snda:navigate-calc"))');
          },
        },
        {
          label: 'FHWA-NHI-14-007 Step-by-Step Guidance',
          click: () => {
            mainWindow.webContents.executeJavaScript('window.dispatchEvent(new CustomEvent("snda:navigate-guide"))');
          },
        },
        {
          label: 'CAD Cross-Section & Details',
          click: () => {
            mainWindow.webContents.executeJavaScript('window.dispatchEvent(new CustomEvent("snda:navigate-cad"))');
          },
        },
      ],
    },
    {
      label: 'Help',
      submenu: [
        {
          label: 'Engineering Standards (FHWA GEC-7 / AASHTO LRFD)',
          click: () => {
            mainWindow.webContents.executeJavaScript('window.dispatchEvent(new CustomEvent("snda:navigate-refs"))');
          },
        },
        { type: 'separator' },
        {
          label: 'About Soil Nail Wall Design Suite',
          click: () => {
            dialog.showMessageBox(mainWindow, {
              type: 'info',
              title: 'Soil Nail Wall Design Suite',
              message: `Soil Nail Wall Design Suite - Standalone Windows Desktop Edition\nVersion ${app.getVersion()} (Browser-Independent Portable)`,
              detail:
                'Complies with AASHTO LRFD Bridge Design Specifications (9th Ed., 2020) and FHWA-NHI-14-007 (GEC-7).\n' +
                'Package ID: ir.zavareh.soilnail\n' +
                'Powered by an embedded Chromium runtime. Runs 100% offline with zero external browser dependencies.\n' +
                `Portable Data Directory: ${dataDir}`,
              buttons: ['OK'],
            });
          },
        },
      ],
    },
  ];

  const menu = Menu.buildFromTemplate(menuTemplate);
  Menu.setApplicationMenu(menu);

  mainWindow.on('closed', () => {
    mainWindow = null;
  });
}

function stopLocalServer() {
  if (localServer) {
    try {
      localServer.close();
    } catch {
      // ignore
    }
    localServer = null;
  }
}

process.on('uncaughtException', (err) => {
  try {
    dialog.showErrorBox(
      'Soil Nail Design Suite - Unexpected Error',
      err && err.stack ? err.stack : String(err)
    );
  } catch {
    // ignore
  }
});

process.on('unhandledRejection', (reason) => {
  try {
    dialog.showErrorBox(
      'Soil Nail Design Suite - Startup Error',
      reason && reason.stack ? reason.stack : String(reason)
    );
  } catch {
    // ignore
  }
});

const gotLock = app.requestSingleInstanceLock();
if (!gotLock) {
  app.quit();
} else {
  app.on('second-instance', () => {
    if (mainWindow && !mainWindow.isDestroyed()) {
      if (mainWindow.isMinimized()) mainWindow.restore();
      if (!mainWindow.isVisible()) mainWindow.show();
      mainWindow.focus();
    }
  });

  app.whenReady().then(() => {
    createWindow().catch((err) => {
      dialog.showErrorBox(
        'Soil Nail Design Suite - Fatal Startup Error',
        err && err.stack ? err.stack : String(err)
      );
    });

    app.on('activate', () => {
      if (BrowserWindow.getAllWindows().length === 0) {
        createWindow();
      }
    });
  });

  app.on('before-quit', () => {
    stopLocalServer();
  });

  app.on('window-all-closed', () => {
    stopLocalServer();
    if (process.platform !== 'darwin') {
      app.quit();
    }
  });
}
