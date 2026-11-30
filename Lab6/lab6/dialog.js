const { BrowserWindow, dialog } = require('electron');
const path = require('path');

const markup = `
  <p>Параметри матриці:</p>
  <p><label>n (розмір, від 1 до 10): <input type="number" name="n" min="1" max="10" value="4"></label></p>
  <p><label>Min: <input type="number" name="min" min="-1000" max="1000" value="-9"></label></p>
  <p><label>Max: <input type="number" name="max" min="-1000" max="1000" value="9"></label></p>
  <div class="buttons">
    <button type="button" data-action="run">Виконати</button>
    <button type="button" data-action="cancel">Відміна</button>
  </div>`;

const page = `<!DOCTYPE html>
<html lang="uk">
  <head>
    <meta charset="UTF-8">
    <meta http-equiv="Content-Security-Policy" content="default-src 'none'; style-src 'unsafe-inline'">
    <style>
      body { font-family: sans-serif; padding: 16px; }
      .buttons { margin-top: 16px; text-align: right; }
      input { width: 90px; }
    </style>
  </head>
  <body>${markup}</body>
</html>`;

function toInt(text) {
  return /^-?\d+$/.test(String(text).trim()) ? Number(text) : null;
}

function parseParams(values) {
  const n = toInt(values.n);
  const min = toInt(values.min);
  const max = toInt(values.max);
  if (n === null || min === null || max === null) return null;
  if (n < 1 || n > 10 || min < -1000 || max > 1000 || min > max) return null;
  return { n, min, max };
}

function show(parent, onRun) {
  const win = new BrowserWindow({
    parent, modal: true, width: 360, height: 300, title: 'Параметри',
    show: false, resizable: false, minimizable: false, maximizable: false,
    webPreferences: {
      preload: path.join(__dirname, 'dialog-preload.js'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true
    }
  });
  win.setMenuBarVisibility(false);
  win.once('ready-to-show', () => win.show());
  win.loadURL('data:text/html;charset=utf-8,' + encodeURIComponent(page));

  win.webContents.ipc.on('dialog-action', (_event, action, values) => {
    if (action === 'cancel') {
      win.close();
    } else if (action === 'run') {
      const params = parseParams(values);
      if (!params) {
        dialog.showErrorBox('Помилка', 'n – ціле від 1 до 10, Min і Max – цілі від -1000 до 1000, Min не більше за Max');
        return;
      }
      win.close();
      onRun(params);
    }
  });
}

module.exports = { show, parseParams };