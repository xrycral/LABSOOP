const { ipcRenderer } = require('electron');

ipcRenderer.on('log', (_event, text) => {
  const item = document.createElement('li');
  item.textContent = String(text);
  const list = document.getElementById('log');
  list.appendChild(item);
  item.scrollIntoView();
});