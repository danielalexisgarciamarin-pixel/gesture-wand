import test from "node:test";
import assert from "node:assert/strict";
import { fitAffineQR, projectPoint, validateCalibration, robustPoint } from "../src/calibration/engine.js";

const training = [
  { raw:{x:0,y:0}, target:{x:0.1,y:0.2} },
  { raw:{x:1,y:0}, target:{x:0.9,y:0.2} },
  { raw:{x:0,y:1}, target:{x:0.1,y:0.8} },
  { raw:{x:1,y:1}, target:{x:0.9,y:0.8} },
  { raw:{x:0.5,y:0.5}, target:{x:0.5,y:0.5} }
];

test("fits a known affine transform", () => {
  const m = fitAffineQR(training);
  assert.ok(m);
  const p = projectPoint(m, {x:0.25,y:0.75});
  assert.ok(Math.abs(p.x - 0.3) < 1e-8);
  assert.ok(Math.abs(p.y - 0.65) < 1e-8);
});

test("rejects collinear and insufficient training samples", () => {
  assert.equal(fitAffineQR(training.slice(0, 2)), null);
  assert.equal(fitAffineQR([
    {raw:{x:0,y:0},target:{x:0,y:0}},
    {raw:{x:1,y:1},target:{x:1,y:1}},
    {raw:{x:2,y:2},target:{x:2,y:2}}
  ]), null);
});

test("validates on independent points and rejects excessive error", () => {
  const m = fitAffineQR(training);
  const good = [
    {raw:{x:.2,y:.2},target:{x:.26,y:.32}},
    {raw:{x:.8,y:.2},target:{x:.74,y:.32}},
    {raw:{x:.2,y:.8},target:{x:.26,y:.68}},
    {raw:{x:.8,y:.8},target:{x:.74,y:.68}}
  ];
  assert.equal(validateCalibration(m, good).approved, true);
  const bad = good.map((s,i)=> i===0 ? {...s,target:{x:.9,y:.9}} : s);
  assert.equal(validateCalibration(m, bad).approved, false);
});

test("robustPoint uses coordinate medians and ignores malformed samples", () => {
  const p = robustPoint([
    {raw:{x:.2,y:.3}}, {raw:{x:.21,y:.31}},
    {raw:{x:.99,y:.99}}, {raw:{x:NaN,y:0}}
  ]);
  assert.deepEqual(p, {x:.21,y:.31});
});
