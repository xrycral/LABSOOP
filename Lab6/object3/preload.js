const { ipcRenderer } = require('electron');

function showText(heading, value) {
  document.getElementById('heading').textContent = heading;
  document.getElementById('value').textContent = value;
}

ipcRenderer.on('show-result', (_event, data) => {
  showText(`Детермінант матриці ${data.n}×${data.n}`, String(data.determinant));
});

ipcRenderer.on('show-error', (_event, message) => {
  showText('Помилка', String(message));
});