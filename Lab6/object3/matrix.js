function parseMatrix(text) {
  if (typeof text !== 'string' || text.trim() === '') {
    throw new Error('У буфері обміну немає даних');
  }
  if (text.length > 100000) throw new Error('Дані в буфері обміну завеликі');
  const lines = text.trim().split(/\r?\n/);
  const matrix = lines.map((line) => line.trim().split(/\s+/));
  const n = matrix.length;
  if (n > 20) throw new Error('Матриця завелика');
  for (const row of matrix) {
    if (row.length !== n) throw new Error('У буфері обміну не квадратна матриця');
    for (const item of row) {
      if (!/^-?\d+$/.test(item)) throw new Error('У буфері обміну не матриця цілих чисел');
    }
  }
  return matrix.map((row) => row.map(Number));
}

function determinant(matrix) {
  const n = matrix.length;
  const a = matrix.map((row) => row.map((value) => BigInt(value)));
  let sign = 1n;
  let previous = 1n;
  for (let k = 0; k < n - 1; k++) {
    if (a[k][k] === 0n) {
      let swap = -1;
      for (let i = k + 1; i < n; i++) {
        if (a[i][k] !== 0n) { swap = i; break; }
      }
      if (swap === -1) return 0n;
      [a[k], a[swap]] = [a[swap], a[k]];
      sign = -sign;
    }
    for (let i = k + 1; i < n; i++) {
      for (let j = k + 1; j < n; j++) {
        a[i][j] = (a[i][j] * a[k][k] - a[i][k] * a[k][j]) / previous;
      }
    }
    previous = a[k][k];
  }
  return sign * a[n - 1][n - 1];
}

module.exports = { parseMatrix, determinant };