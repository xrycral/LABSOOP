const { app, BrowserWindow, clipboard } = require('electron');
const path = require('path');
const { PORTS, startServer } = require('../common/protocol');
const { parseMatrix, determinant } = require('./matrix');

class Object3App {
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
      title: 'Object3 – детермінант',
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
    this.server = startServer(PORTS.object3, (message) => this.onMessage(message));
    this.server.on('error', () => app.quit());
  }

  async onMessage(message) {
    switch (message.type) {
      case 'ping':
        return { type: 'pong' };
      case 'compute':
        return this.onCompute();
      case 'arrange':
        return this.onArrange(message);
      case 'quit':
        setTimeout(() => app.quit(), 100);
        return { type: 'bye' };
      default:
        return { type: 'error', message: 'Невідомий тип повідомлення' };
    }
  }

    delay(ms) {
    return new Promise((resolve) => setTimeout(resolve, ms));
  }

  async readClipboard() {
    const deadline = Date.now() + 3000;
    let text = await clipboard.readText();
    while ((typeof text !== 'string' || text.trim() === '') && Date.now() < deadline) {
      await this.delay(150);
      text = await clipboard.readText();
    }
    return text;
  }

  async onCompute() {
    try {
      const matrix = parseMatrix(await this.readClipboard());
      const value = determinant(matrix).toString();
      this.win.webContents.send('show-result', { n: matrix.length, determinant: value });
      return { type: 'computed', n: matrix.length, determinant: value };
    } catch (error) {
      this.win.webContents.send('show-error', error.message);
      return { type: 'error', message: error.message };
    }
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

new Object3App().start();