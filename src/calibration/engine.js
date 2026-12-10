/**
 * Gesture Wand V7.1 — pure calibration primitives.
 * No DOM/camera dependencies; safe for deterministic node:test coverage.
 */
const finitePoint = p => p && Number.isFinite(p.x) && Number.isFinite(p.y);
const clamp01 = n => Math.max(0, Math.min(1, n));

export function median(values) {
  if (!values.length) return NaN;
  const a = [...values].sort((x, y) => x - y);
  const m = Math.floor(a.length / 2);
  return a.length % 2 ? a[m] : (a[m - 1] + a[m]) / 2;
}

export function robustPoint(samples) {
  const valid = samples.filter(s => finitePoint(s?.raw));
  if (!valid.length) return null;
  return {
    x: median(valid.map(s => s.raw.x)),
    y: median(valid.map(s => s.raw.y))
  };
}

function solve3(A, b) {
  const M = A.map((row, i) => [...row, b[i]]);
  for (let col = 0; col < 3; col++) {
    let pivot = col;
    for (let r = col + 1; r < 3; r++) {
      if (Math.abs(M[r][col]) > Math.abs(M[pivot][col])) pivot = r;
    }
    if (Math.abs(M[pivot][col]) < 1e-9) return null;
    [M[col], M[pivot]] = [M[pivot], M[col]];
    const d = M[col][col];
    for (let j = col; j < 4; j++) M[col][j] /= d;
    for (let r = 0; r < 3; r++) {
      if (r === col) continue;
      const f = M[r][col];
      for (let j = col; j < 4; j++) M[r][j] -= f * M[col][j];
    }
  }
  return M.map(row => row[3]);
}

/** Modified Gram-Schmidt QR least-squares fit for affine 2D mapping. */
export function fitAffineQR(samples) {
  const rows = samples.filter(s => finitePoint(s?.raw) && finitePoint(s?.target));
  if (rows.length < 3) return null;
  const cols = [
    rows.map(s => s.raw.x),
    rows.map(s => s.raw.y),
    rows.map(() => 1)
  ];
  const q = [], R = Array.from({ length: 3 }, () => [0, 0, 0]);
  for (let j = 0; j < 3; j++) {
    let v = [...cols[j]];
    for (let i = 0; i < j; i++) {
      const dot = q[i].reduce((sum, x, k) => sum + x * v[k], 0);
      R[i][j] = dot;
      v = v.map((x, k) => x - dot * q[i][k]);
    }
    const norm = Math.sqrt(v.reduce((sum, x) => sum + x * x, 0));
    if (!Number.isFinite(norm) || norm < 1e-8) return null;
    R[j][j] = norm;
    q.push(v.map(x => x / norm));
  }
  const solve = key => {
    const qty = q.map(col => col.reduce((sum, x, i) => sum + x * rows[i].target[key], 0));
    const beta = [0, 0, 0];
    for (let i = 2; i >= 0; i--) {
      let v = qty[i];
      for (let j = i + 1; j < 3; j++) v -= R[i][j] * beta[j];
      beta[i] = v / R[i][i];
    }
    return beta;
  };
  const x = solve("x"), y = solve("y");
  const matrix = { a:x[0], b:x[1], c:x[2], d:y[0], e:y[1], f:y[2] };
  return Object.values(matrix).every(Number.isFinite) ? matrix : null;
}

export function projectPoint(matrix, point) {
  if (!matrix || !finitePoint(point)) return null;
  const x = matrix.a * point.x + matrix.b * point.y + matrix.c;
  const y = matrix.d * point.x + matrix.e * point.y + matrix.f;
  return Number.isFinite(x) && Number.isFinite(y)
    ? { x: clamp01(x), y: clamp01(y) }
    : null;
}

export function validateCalibration(matrix, samples, limits = {}) {
  const maxMean = limits.maxMean ?? 0.025;
  const maxP95 = limits.maxP95 ?? 0.04;
  const maxError = limits.maxError ?? 0.05;
  const valid = (samples || []).filter(s => finitePoint(s?.raw) && finitePoint(s?.target));
  const errors = valid.map(s => {
    const p = projectPoint(matrix, s.raw);
    return p ? Math.hypot(p.x - s.target.x, p.y - s.target.y) : Infinity;
  }).sort((a, b) => a - b);
  if (!matrix || valid.length < 4 || errors.some(e => !Number.isFinite(e))) {
    return { approved:false, reason:"insufficient-or-invalid-validation", count:valid.length };
  }
  const mean = errors.reduce((a, b) => a + b, 0) / errors.length;
  const p95 = errors[Math.min(errors.length - 1, Math.ceil(errors.length * 0.95) - 1)];
  const max = errors[errors.length - 1];
  const approved = mean <= maxMean && p95 <= maxP95 && max <= maxError;
  return { approved, reason:approved ? "pass" : "error-threshold-exceeded", count:valid.length, mean, p95, max };
}
