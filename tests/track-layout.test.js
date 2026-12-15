import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { nordschleifeControlPoints as points, startGateProgress } from '../src/track-layout.js';

function orientation(a, b, c) {
  return (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]);
}

function segmentsIntersect(a, b, c, d) {
  const abC = orientation(a, b, c);
  const abD = orientation(a, b, d);
  const cdA = orientation(c, d, a);
  const cdB = orientation(c, d, b);
  return abC * abD < 0 && cdA * cdB < 0;
}

test('track control path closes into a loop without crossing itself', () => {
  assert.ok(points.length >= 30);
  const segments = points.map((point, index) => [point, points[(index + 1) % points.length]]);
  for (let first = 0; first < segments.length; first++) {
    for (let second = first + 1; second < segments.length; second++) {
      if (second === first + 1 || (first === 0 && second === segments.length - 1)) continue;
      assert.equal(
        segmentsIntersect(...segments[first], ...segments[second]),
        false,
        `track segments ${first} and ${second} intersect`
      );
    }
  }
});

test('the interpolated road loop also closes without spline crossings', () => {
  const curve = new THREE.CatmullRomCurve3(points.map(([x, z]) => new THREE.Vector3(x, 0, z)), true, 'catmullrom', 0.18);
  assert.ok(curve.getPoint(0).distanceTo(curve.getPoint(1)) < 1e-6);
  const sampled = curve.getSpacedPoints(800).slice(0, 800).map(({ x, z }) => [x, z]);
  const segments = sampled.map((point, index) => [point, sampled[(index + 1) % sampled.length]]);
  for (let first = 0; first < segments.length; first++) {
    for (let second = first + 2; second < segments.length; second++) {
      if (first === 0 && second === segments.length - 1) continue;
      assert.equal(
        segmentsIntersect(...segments[first], ...segments[second]),
        false,
        `spline segments ${first} and ${second} intersect`
      );
    }
  }
});

test('the start gate is placed in a bend rather than on a straight', () => {
  const curve = new THREE.CatmullRomCurve3(points.map(([x, z]) => new THREE.Vector3(x, 0, z)), true, 'catmullrom', 0.18);
  const sampled = curve.getSpacedPoints(1600);
  const index = Math.floor(1600 * startGateProgress);
  const previous = sampled[index].clone().sub(sampled[index - 1]);
  const next = sampled[index + 1].clone().sub(sampled[index]);
  const angle = previous.angleTo(next);
  assert.ok(angle > 0.25, `start gate turn angle was ${angle}`);
});
