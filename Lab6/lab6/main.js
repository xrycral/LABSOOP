const { app, BrowserWindow, Menu, dialog, screen } = require('electron');
const { spawn } = require('child_process');
const path = require('path');
const { PORTS, request } = require('../common/protocol');
const { computeLayout } = require('./layout');
const paramsDialog = require('./dialog');

const PROGRAMS = {
  object2: { title: 'Object2', port: PORTS.object2, dir: path.join(__dirname, '..', 'object2') },
  object3: { title: 'Object3', port: PORTS.object3, dir: path.join(__dirname, '..', 'object3') }
};
const START_TIMEOUT = 20000;
const POLL_INTERVAL = 250;

class Manager {
  constructor() {
    this.win = null;
    this.children = new Map();
    this.busy = false;
    this.shuttingDown = false;
  }

  start() {
    app.whenReady().then(() => this.onReady());
    app.on('window-all-closed', () => this.onAllWindowsClosed());
    app.on('before-quit', (event) => this.onBeforeQuit(event));
  }

  buildMenu() {
    return Menu.buildFromTemplate([
      { label: 'Файл', submenu: [{ label: 'Вихід', role: 'quit' }] },
      { label: 'Робота', submenu: [{ label: 'Виконати…', click: () => this.onRun() }] },
      { label: 'Довідка', submenu: [{ label: 'Про програму', click: () => this.onShowAbout() }] }
    ]);
  }

  createWindow() {
    this.win = new BrowserWindow({
      width: 720,
      height: 360,
      show: false,
      title: 'Lab6 – менеджер',
      webPreferences: {
        preload: path.join(__dirname, 'preload.js'),
        contextIsolation: true,
        nodeIntegration: false,
        sandbox: true
      }
    });
    this.win.on('page-title-updated', (e) => e.preventDefault());
    this.win.once('ready-to-show', () => this.win.show());
    this.win.loadFile('index.html');
  }

  log(text) {
    const time = new Date().toLocaleTimeString('uk-UA');
    if (this.win && !this.win.isDestroyed()) this.win.webContents.send('log', `${time}  ${text}`);
  }

  delay(ms) {
    return new Promise((resolve) => setTimeout(resolve, ms));
  }

  async isAlive(program) {
    try {
      const answer = await request(program.port, { type: 'ping' }, 1000);
      return answer.type === 'pong';
    } catch (error) {
      return false;
    }
  }

  launch(program) {
    const args = process.platform === 'linux' ? ['--ozone-platform=x11', program.dir] : [program.dir];
    const env = { ...process.env };
    delete env.ELECTRON_RUN_AS_NODE;
    const child = spawn(process.execPath, args, { stdio: 'ignore', env });
    this.children.set(program.title, child);
    child.on('exit', () => {
      if (this.children.get(program.title) === child) this.children.delete(program.title);
    });
    child.on('error', () => this.log(`${program.title}: не вдалося запустити програму`));
  }

  async ensureRunning(program) {
    if (await this.isAlive(program)) {
      this.log(`${program.title}: програма вже запущена`);
      return;
    }
    this.log(`${program.title}: запуск програми`);
    this.launch(program);
    const deadline = Date.now() + START_TIMEOUT;
    while (Date.now() < deadline) {
      await this.delay(POLL_INTERVAL);
      if (await this.isAlive(program)) {
        this.log(`${program.title}: програму запущено`);
        return;
      }
    }
    throw new Error(`${program.title}: програма не запустилась`);
  }

  async send(program, message) {
    const answer = await request(program.port, message);
    if (answer.type === 'error') throw new Error(`${program.title}: ${answer.message}`);
    return answer;
  }

  async arrangeWindows() {
    const layout = computeLayout(screen.getPrimaryDisplay().workArea);
    await this.send(PROGRAMS.object2, { type: 'arrange', ...layout.object2 });
    await this.send(PROGRAMS.object3, { type: 'arrange', ...layout.object3 });
    this.win.setBounds(layout.manager);
    this.log('Вікна розташовано');
  }

  async runJob(params) {
    this.log(`Параметри: n = ${params.n}, Min = ${params.min}, Max = ${params.max}`);
    await this.ensureRunning(PROGRAMS.object2);
    await this.ensureRunning(PROGRAMS.object3);
    await this.arrangeWindows();
    const generated = await this.send(PROGRAMS.object2, { type: 'generate', ...params });
    this.log(`Object2: матрицю ${generated.n}×${generated.n} створено і записано в буфер обміну`);
    const computed = await this.send(PROGRAMS.object3, { type: 'compute' });
    this.log(`Object3: детермінант матриці ${computed.n}×${computed.n} = ${computed.determinant}`);
    this.log('Готово');
  }

  async shutdown() {
    const quit = Object.values(PROGRAMS).map((program) => request(program.port, { type: 'quit' }, 1000));
    await Promise.allSettled(quit);
    await this.delay(300);
    for (const child of this.children.values()) child.kill();
  }

  onReady() {
    Menu.setApplicationMenu(this.buildMenu());
    this.createWindow();
  }

  onAllWindowsClosed() {
    app.quit();
  }

  onRun() {
    if (this.busy) {
      this.log('Виконання вже триває');
      return;
    }
    paramsDialog.show(this.win, (params) => this.onParams(params));
  }

  async onParams(params) {
    this.busy = true;
    try {
      await this.runJob(params);
    } catch (error) {
      this.log(`Помилка: ${error.message}`);
    } finally {
      this.busy = false;
    }
  }

  onBeforeQuit(event) {
    if (this.shuttingDown) return;
    event.preventDefault();
    this.shuttingDown = true;
    this.shutdown().finally(() => app.quit());
  }

  onShowAbout() {
    dialog.showMessageBox(this.win, {
      type: 'info',
      title: 'Довідка',
      message: 'Lab6 – менеджер програм Object2 та Object3',
      detail: 'Меню «Робота → Виконати…» запускає обмін повідомленнями між програмами.'
    });
  }
}

new Manager().start();