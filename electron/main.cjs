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
        const resolved = path.resolve(distDir, relPath);
        if (!resolved.startsWith(path.resolve(distDir))) {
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

function getWindowIcon() {
  const candidates = [
    path.join(__dirname, '../build/icon.ico'),
    path.join(__dirname, '../public/app-icon.png'),
    path.join(__dirname, '../dist/app-icon.png'),
  ];
  for (const c of candidates) {
    if (fs.existsSync(c)) return c;
  }
  return undefined;
}

async function createWindow() {
  const distDir = path.join(__dirname, '../dist');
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

  if (fs.existsSync(distIndex)) {
    const port = await startLocalServer(distDir, dataDir);
    await mainWindow.loadURL(`http://127.0.0.1:${port}/`);
  } else {
    await mainWindow.loadURL('http://localhost:3000');
  }

  mainWindow.once('ready-to-show', () => {
    mainWindow.maximize();
    mainWindow.show();
  });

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

const gotLock = app.requestSingleInstanceLock();
if (!gotLock) {
  app.quit();
} else {
  app.on('second-instance', () => {
    if (mainWindow) {
      if (mainWindow.isMinimized()) mainWindow.restore();
      mainWindow.focus();
    }
  });

  app.whenReady().then(() => {
    createWindow();

    app.on('activate', () => {
      if (BrowserWindow.getAllWindows().length === 0) {
        createWindow();
      }
    });
  });

  app.on('window-all-closed', () => {
    if (localServer) {
      try {
        localServer.close();
      } catch {
        // ignore
      }
      localServer = null;
    }
    if (process.platform !== 'darwin') {
      app.quit();
    }
  });
}
