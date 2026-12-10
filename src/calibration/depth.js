/**
 * Gesture Wand V7.1 — empirical monocular depth calibration.
 * Uses apparent wand span measured by the camera at known screen-to-tip distances.
 * This is an empirical lookup/interpolation model, not a direct metric depth sensor.
 */
const finite = Number.isFinite;

export function buildDistanceProfile(samples, options = {}) {
  const minSamplesPerDistance = options.minSamplesPerDistance ?? 5;
  const minConfidence = options.minConfidence ?? 0.6;
  const groups = new Map();

  for (const sample of samples || []) {
    const distanceCm = sample?.distanceCm;
    const apparentSpan = sample?.apparentSpan;
    const confidence = sample?.confidence ?? 1;
    if (!finite(distanceCm) || distanceCm < 0 ||
        !finite(apparentSpan) || apparentSpan <= 0 ||
        !finite(confidence) || confidence < minConfidence) continue;
    if (!groups.has(distanceCm)) groups.set(distanceCm, []);
    groups.get(distanceCm).push(apparentSpan);
  }

  const anchors = [...groups.entries()]
    .filter(([, spans]) => spans.length >= minSamplesPerDistance)
    .map(([distanceCm, spans]) => ({
      distanceCm,
      apparentSpan: median(spans),
      sampleCount: spans.length
    }))
    .sort((a, b) => a.distanceCm - b.distanceCm);

  if (anchors.length < 2) {
    return { approved:false, reason:"need-two-distance-levels-with-enough-samples", anchors };
  }
  const requiredDistances = options.requiredDistances;
  if (Array.isArray(requiredDistances) && requiredDistances.length) {
    const present = new Set(anchors.map(anchor => anchor.distanceCm));
    const missing = requiredDistances.filter(distance => !present.has(distance));
    if (missing.length) {
      return { approved:false, reason:"required-distance-levels-missing", missing, anchors };
    }
  }

  // For the same wand and camera pose, apparent span must decrease as distance grows.
  for (let i = 1; i < anchors.length; i++) {
    if (!(anchors[i - 1].apparentSpan > anchors[i].apparentSpan)) {
      return { approved:false, reason:"non-monotonic-distance-reference", anchors };
    }
  }
  return { approved:true, algorithmVersion:"empirical-span-v1", anchors };
}

export function estimateDistanceCm(profile, apparentSpan, options = {}) {
  const minConfidence = options.confidence ?? 1;
  const anchors = profile?.anchors || [];
  if (!profile?.approved || !finite(apparentSpan) || apparentSpan <= 0 ||
      !finite(minConfidence) || minConfidence < (options.minConfidence ?? 0.6)) {
    return { valid:false, reason:"low-confidence-or-invalid-input" };
  }
  if (anchors.length < 2) return { valid:false, reason:"distance-profile-incomplete" };

  // Never extrapolate beyond measured distances: report out-of-range instead.
  const nearest = anchors.reduce((best, a) =>
    Math.abs(a.apparentSpan - apparentSpan) < Math.abs(best.apparentSpan - apparentSpan) ? a : best
  , anchors[0]);
  const largest = anchors[0].apparentSpan;
  const smallest = anchors[anchors.length - 1].apparentSpan;
  if (apparentSpan > largest || apparentSpan < smallest) {
    return { valid:false, reason:"outside-calibrated-range", nearestDistanceCm:nearest.distanceCm };
  }

  for (let i = 0; i < anchors.length - 1; i++) {
    const near = anchors[i], far = anchors[i + 1];
    if (apparentSpan <= near.apparentSpan && apparentSpan >= far.apparentSpan) {
      const t = (near.apparentSpan - apparentSpan) / (near.apparentSpan - far.apparentSpan);
      return {
        valid:true,
        distanceCm:near.distanceCm + t * (far.distanceCm - near.distanceCm),
        bracket:[near.distanceCm, far.distanceCm],
        nearestDistanceCm:nearest.distanceCm
      };
    }
  }
  return { valid:false, reason:"distance-interpolation-failed" };
}

export function apparentWandSpan(tipA, tipB, frameWidth, frameHeight) {
  if (!tipA || !tipB || !finite(tipA.x) || !finite(tipA.y) ||
      !finite(tipB.x) || !finite(tipB.y) ||
      !finite(frameWidth) || !finite(frameHeight) ||
      frameWidth <= 0 || frameHeight <= 0) return null;
  const dx = (tipA.x - tipB.x) * frameWidth;
  const dy = (tipA.y - tipB.y) * frameHeight;
  return Math.hypot(dx, dy) / Math.hypot(frameWidth, frameHeight);
}

function median(values) {
  const sorted = [...values].sort((a, b) => a - b);
  const mid = Math.floor(sorted.length / 2);
  return sorted.length % 2 ? sorted[mid] : (sorted[mid - 1] + sorted[mid]) / 2;
}
