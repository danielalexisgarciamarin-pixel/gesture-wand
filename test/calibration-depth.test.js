import test from "node:test";
import assert from "node:assert/strict";
import { buildDistanceProfile, estimateDistanceCm, apparentWandSpan } from "../src/calibration/depth.js";

const refs = [0, 5, 10, 20, 50].flatMap((distanceCm, index) =>
  Array.from({length:6}, (_, i) => ({
    distanceCm,
    apparentSpan: 0.42 / (1 + distanceCm / 18) + (i % 2 ? 0.0005 : -0.0005),
    confidence: 0.9
  }))
);

test("builds monotonic empirical distance anchors from repeated samples", () => {
  const profile = buildDistanceProfile(refs);
  assert.equal(profile.approved, true);
  assert.deepEqual(profile.anchors.map(a => a.distanceCm), [0, 5, 10, 20, 50]);
});

test("interpolates between measured distance anchors without extrapolating", () => {
  const profile = buildDistanceProfile(refs);
  const spanAt5 = profile.anchors[1].apparentSpan;
  const spanAt10 = profile.anchors[2].apparentSpan;
  const midpoint = (spanAt5 + spanAt10) / 2;
  const estimate = estimateDistanceCm(profile, midpoint, {confidence:0.95});
  assert.equal(estimate.valid, true);
  assert.ok(Math.abs(estimate.distanceCm - 7.5) < 1e-8);
  assert.equal(estimateDistanceCm(profile, 1, {confidence:0.95}).valid, false);
});

test("rejects non-monotonic references and insufficient samples", () => {
  const insufficient = buildDistanceProfile([{distanceCm:0,apparentSpan:.4},{distanceCm:5,apparentSpan:.3}]);
  assert.equal(insufficient.approved, false);
  const nonMonotonic = buildDistanceProfile([
    ...Array.from({length:5},()=>({distanceCm:0,apparentSpan:.3})),
    ...Array.from({length:5},()=>({distanceCm:5,apparentSpan:.35}))
  ]);
  assert.equal(nonMonotonic.reason, "non-monotonic-distance-reference");
});

test("rejects low-confidence estimates and computes normalized tip span", () => {
  const profile = buildDistanceProfile(refs);
  assert.equal(estimateDistanceCm(profile, .2, {confidence:.2}).valid, false);
  const span = apparentWandSpan({x:.2,y:.2},{x:.8,y:.2},640,480);
  assert.ok(Math.abs(span - .6 * 640 / Math.hypot(640,480)) < 1e-10);
  assert.equal(apparentWandSpan(null, {x:0,y:0}, 640, 480), null);
});

test("requires all five requested distance levels before full approval", () => {
  const partial = refs.filter(sample => sample.distanceCm !== 50);
  const result = buildDistanceProfile(partial, {requiredDistances:[0,5,10,20,50]});
  assert.equal(result.approved, false);
  assert.deepEqual(result.missing, [50]);
  const complete = buildDistanceProfile(refs, {requiredDistances:[0,5,10,20,50]});
  assert.equal(complete.approved, true);
});
