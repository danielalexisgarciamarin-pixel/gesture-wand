import test from "node:test";
import assert from "node:assert/strict";
import { trackForeground } from "../src/vision/tracker.js";

function image(width, height, fill = 20) {
  const data = new Uint8ClampedArray(width * height * 4);
  for (let i = 0; i < data.length; i += 4) {
    data[i] = data[i + 1] = data[i + 2] = fill;
    data[i + 3] = 255;
  }
  return { width, height, data };
}

test("requires a matching background reference", () => {
  const frame = image(80, 60);
  const result = trackForeground(frame, null);
  assert.equal(result.detected, false);
  assert.equal(result.reason, "background-required");
});

test("detects a high-contrast elongated object and estimates its axis ends", () => {
  const bg = image(100, 80, 30);
  const frame = image(100, 80, 30);
  for (let y = 15; y <= 65; y++) {
    for (let x = 47; x <= 52; x++) {
      const i = (y * 100 + x) * 4;
      frame.data[i] = frame.data[i + 1] = frame.data[i + 2] = 230;
    }
  }
  const result = trackForeground(frame, bg, { threshold: 20 });
  assert.equal(result.detected, true);
  assert.ok(result.aspect > 2);
  assert.ok(result.tips.A.y < result.tips.B.y);
  assert.ok(result.confidence > 0);
});

test("rejects a broad non-elongated foreground patch", () => {
  const bg = image(80, 60, 25);
  const frame = image(80, 60, 25);
  for (let y = 20; y < 40; y++) {
    for (let x = 25; x < 50; x++) {
      const i = (y * 80 + x) * 4;
      frame.data[i] = frame.data[i + 1] = frame.data[i + 2] = 220;
    }
  }
  const result = trackForeground(frame, bg);
  assert.equal(result.detected, false);
});
