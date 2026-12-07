/**
 * Gesture Wand V6 — foreground shape tracker.
 * Uses grayscale background subtraction (not object color).
 * Tip coordinates are PCA-axis endpoint estimates, not semantic tip recognition.
 */
export function createForegroundMask(frame, background, options = {}) {
  const { width, height, data } = frame || {};
  if (!width || !height || !data || !background ||
      background.width !== width || background.height !== height ||
      !background.data || background.data.length !== data.length) {
    return { ok: false, reason: "background-required" };
  }
  const threshold = options.threshold ?? 28;
  const mask = new Uint8Array(width * height);
  for (let p = 0, i = 0; p < mask.length; p++, i += 4) {
    const fg = 0.299 * data[i] + 0.587 * data[i + 1] + 0.114 * data[i + 2];
    const bg = 0.299 * background.data[i] + 0.587 * background.data[i + 1] + 0.114 * background.data[i + 2];
    const delta = Math.abs(fg - bg);
    const colorDelta = Math.abs(data[i] - background.data[i]) +
      Math.abs(data[i + 1] - background.data[i + 1]) +
      Math.abs(data[i + 2] - background.data[i + 2]);
    if (delta >= threshold || colorDelta >= threshold * 1.8) mask[p] = 1;
  }
  return { ok: true, mask, width, height };
}

export function findBestComponent(maskResult, options = {}) {
  if (!maskResult?.ok) return null;
  const { mask, width, height } = maskResult;
  const minArea = options.minArea ?? Math.max(24, Math.floor(width * height * 0.00015));
  const visited = new Uint8Array(mask.length);
  const queue = new Int32Array(mask.length);
  let best = null;

  for (let start = 0; start < mask.length; start++) {
    if (!mask[start] || visited[start]) continue;
    let head = 0, tail = 0;
    queue[tail++] = start;
    visited[start] = 1;
    let minX = width, minY = height, maxX = 0, maxY = 0;
    let sumX = 0, sumY = 0;
    const points = [];

    while (head < tail) {
      const index = queue[head++];
      const x = index % width, y = Math.floor(index / width);
      points.push([x, y]);
      sumX += x; sumY += y;
      if (x < minX) minX = x;
      if (x > maxX) maxX = x;
      if (y < minY) minY = y;
      if (y > maxY) maxY = y;
      for (let dy = -1; dy <= 1; dy++) {
        for (let dx = -1; dx <= 1; dx++) {
          if (!dx && !dy) continue;
          const nx = x + dx, ny = y + dy;
          if (nx < 0 || ny < 0 || nx >= width || ny >= height) continue;
          const ni = ny * width + nx;
          if (mask[ni] && !visited[ni]) {
            visited[ni] = 1;
            queue[tail++] = ni;
          }
        }
      }
    }

    if (tail < minArea) continue;
    const cx = sumX / tail, cy = sumY / tail;
    let xx = 0, yy = 0, xy = 0;
    for (const [x, y] of points) {
      const dx = x - cx, dy = y - cy;
      xx += dx * dx; yy += dy * dy; xy += dx * dy;
    }
    const angle = 0.5 * Math.atan2(2 * xy, xx - yy);
    const ux = Math.cos(angle), uy = Math.sin(angle);
    let minProjection = Infinity, maxProjection = -Infinity;
    let minPoint = null, maxPoint = null;
    for (const [x, y] of points) {
      const projection = (x - cx) * ux + (y - cy) * uy;
      if (projection < minProjection) { minProjection = projection; minPoint = [x, y]; }
      if (projection > maxProjection) { maxProjection = projection; maxPoint = [x, y]; }
    }
    const trace = xx + yy;
    const discriminant = Math.sqrt(Math.max(0, (xx - yy) * (xx - yy) + 4 * xy * xy));
    const majorVariance = Math.max(1, (trace + discriminant) / 2);
    const minorVariance = Math.max(1, (trace - discriminant) / 2);
    const aspect = Math.sqrt(majorVariance / minorVariance);
    if (aspect < (options.minAspect ?? 2.0)) continue;
    const candidate = {
      area: tail, center: { x: cx / width, y: cy / height },
      bounds: { x: minX / width, y: minY / height, width: (maxX - minX + 1) / width, height: (maxY - minY + 1) / height },
      axis: { x: ux, y: uy }, aspect,
      tips: {
        A: { x: minPoint[0] / width, y: minPoint[1] / height },
        B: { x: maxPoint[0] / width, y: maxPoint[1] / height }
      },
      confidence: Math.max(0, Math.min(1, (Math.min(aspect, 8) / 8) * Math.min(1, tail / (minArea * 5))))
    };
    if (!best || candidate.area > best.area) best = candidate;
  }
  return best;
}

export function trackForeground(frame, background, options = {}) {
  const mask = createForegroundMask(frame, background, options);
  if (!mask.ok) return { detected: false, reason: mask.reason, confidence: 0 };
  const component = findBestComponent(mask, options);
  return component
    ? { detected: true, ...component }
    : { detected: false, reason: "no-elongated-object", confidence: 0 };
}
