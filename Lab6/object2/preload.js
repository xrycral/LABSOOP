const { ipcRenderer } = require('electron');

ipcRenderer.on('show-matrix', (_event, data) => {
  const container = document.getElementById('content');
  container.replaceChildren();

  const caption = document.createElement('p');
  const n = data.matrix.length;
  caption.textContent = `Матриця ${n}×${n}, числа від ${data.min} до ${data.max}`;
  container.appendChild(caption);

  const table = document.createElement('table');
  for (const row of data.matrix) {
    const tr = document.createElement('tr');
    for (const value of row) {
      const td = document.createElement('td');
      td.textContent = String(value);
      tr.appendChild(td);
    }
    table.appendChild(tr);
  }
  container.appendChild(table);
});