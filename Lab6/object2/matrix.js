function generateMatrix(n, min, max, random = Math.random) {
  const matrix = [];
  for (let i = 0; i < n; i++) {
    const row = [];
    for (let j = 0; j < n; j++) {
      row.push(Math.floor(random() * (max - min + 1)) + min);
    }
    matrix.push(row);
  }
  return matrix;
}

function matrixToText(matrix) {
  return matrix.map((row) => row.join('\t')).join('\n');
}

module.exports = { generateMatrix, matrixToText };