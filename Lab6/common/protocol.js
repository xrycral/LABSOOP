const net = require('net');

const HOST = '127.0.0.1';
const PORTS = { object2: 47102, object3: 47103 };
const MAX_MESSAGE = 65536;
const IDLE_TIMEOUT = 5000;

function reply(socket, message) {
  socket.end(JSON.stringify(message) + '\n');
}

function startServer(port, handler) {
  const server = net.createServer((socket) => {
    let buffer = '';
    socket.setEncoding('utf8');
    socket.setTimeout(IDLE_TIMEOUT, () => socket.destroy());
    socket.on('error', () => socket.destroy());
    socket.on('data', async (chunk) => {
      buffer += chunk;
      if (buffer.length > MAX_MESSAGE) {
        socket.destroy();
        return;
      }
      const end = buffer.indexOf('\n');
      if (end === -1) return;
      const line = buffer.slice(0, end);
      socket.removeAllListeners('data');

      let message;
      try {
        message = JSON.parse(line);
      } catch (error) {
        reply(socket, { type: 'error', message: 'Некоректне повідомлення' });
        return;
      }
      if (typeof message !== 'object' || message === null || typeof message.type !== 'string') {
        reply(socket, { type: 'error', message: 'Некоректне повідомлення' });
        return;
      }
      try {
        reply(socket, await handler(message));
      } catch (error) {
        reply(socket, { type: 'error', message: error.message });
      }
    });
  });
  server.listen(port, HOST);
  return server;
}

function request(port, message, timeoutMs = 5000) {
  return new Promise((resolve, reject) => {
    const socket = net.connect({ host: HOST, port });
    let buffer = '';
    let done = false;
    const finish = (fn, value) => {
      if (done) return;
      done = true;
      socket.destroy();
      fn(value);
    };
    socket.setEncoding('utf8');
    socket.setTimeout(timeoutMs, () => finish(reject, new Error('Час очікування відповіді вичерпано')));
    socket.on('connect', () => socket.write(JSON.stringify(message) + '\n'));
    socket.on('data', (chunk) => { buffer += chunk; });
    socket.on('error', (error) => finish(reject, error));
    socket.on('close', () => {
      try {
        finish(resolve, JSON.parse(buffer));
      } catch (error) {
        finish(reject, new Error('Некоректна відповідь'));
      }
    });
  });
}

module.exports = { HOST, PORTS, startServer, request };