const { app, BrowserWindow, clipboard } = require('electron');
const path = require('path');
const { PORTS, startServer } = require('../common/protocol');
const { generateMatrix, matrixToText } = require('./matrix');

class Object2App {
  constructor() {
    this.win = null;
    this.server = null;
  }

  start() {
    if (!app.requestSingleInstanceLock()) {
      app.quit();
      return;
    }
    app.whenReady().then(() => this.onReady());
    app.on('window-all-closed', () => app.quit());
  }

  createWindow() {
    this.win = new BrowserWindow({
      width: 520,
      height: 420,
      show: false,
      title: 'Object2 – матриця',
      webPreferences: {
        preload: path.join(__dirname, 'preload.js'),
        contextIsolation: true,
        nodeIntegration: false,
        sandbox: true
      }
    });
    this.win.on('page-title-updated', (e) => e.preventDefault());
    this.win.once('ready-to-show', () => this.win.show());
    this.win.webContents.on('did-finish-load', () => this.onLoaded());
    this.win.loadFile('index.html');
  }

  onReady() {
    this.createWindow();
  }

  onLoaded() {
    this.server = startServer(PORTS.object2, (message) => this.onMessage(message));
    this.server.on('error', () => app.quit());
  }

  async onMessage(message) {
    switch (message.type) {
      case 'ping':
        return { type: 'pong' };
      case 'generate':
        return this.onGenerate(message);
      case 'arrange':
        return this.onArrange(message);
      case 'quit':
        setTimeout(() => app.quit(), 100);
        return { type: 'bye' };
      default:
        return { type: 'error', message: 'Невідомий тип повідомлення' };
    }
  }

  async onGenerate({ n, min, max }) {
    const valid = Number.isInteger(n) && n >= 1 && n <= 20
      && Number.isInteger(min) && Number.isInteger(max)
      && Math.abs(min) <= 1000000 && Math.abs(max) <= 1000000 && min <= max;
    if (!valid) return { type: 'error', message: 'Некоректні параметри матриці' };

    const matrix = generateMatrix(n, min, max);
    this.win.show();
    this.win.focus();
    await clipboard.writeText(matrixToText(matrix));
    this.win.webContents.send('show-matrix', { matrix, min, max });
    return { type: 'generated', n };
  }

  onArrange({ x, y, width, height }) {
    const numbers = [x, y, width, height];
    if (!numbers.every(Number.isInteger) || width < 100 || height < 100) {
      return { type: 'error', message: 'Некоректні розміри вікна' };
    }
    this.win.setBounds({ x, y, width, height });
    this.win.show();
    return { type: 'arranged' };
  }
}

new Object2App().start();