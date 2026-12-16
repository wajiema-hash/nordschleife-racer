import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { tracks } from '../src/track-layout.js';

function orientation([ax, az], [bx, bz], [cx, cz]) {
  return (bx - ax) * (cz - az) - (bz - az) * (cx - ax);
}

function segmentsIntersect(a, b, c, d) {
  const abC = orientation(a, b, c);
  const abD = orientation(a, b, d);
  const cdA = orientation(c, d, a);
  const cdB = orientation(c, d, b);
  return abC * abD < 0 && cdA * cdB < 0;
}

test('every selectable spline track closes without crossing itself and starts in a turn', () => {
  for (const [id, track] of Object.entries(tracks)) {
    const points = track.controlPoints.map(([x, z]) => new THREE.Vector3(x, 0, z));
    const curve = new THREE.CatmullRomCurve3(points, true, 'catmullrom', 0.18);
    assert.ok(curve.getPoint(0).distanceTo(curve.getPoint(1)) < 1e-6, `${id} must close`);
    const sampled = curve.getSpacedPoints(800).slice(0, 800).map(({ x, z }) => [x, z]);
    const segments = sampled.map((point, index) => [point, sampled[(index + 1) % sampled.length]]);
    for (let first = 0; first < segments.length; first++) {
      for (let second = first + 2; second < segments.length; second++) {
        if (first === 0 && second === segments.length - 1) continue;
        assert.equal(
          segmentsIntersect(...segments[first], ...segments[second]),
          false,
          `${id} spline segments ${first} and ${second} intersect`
        );
      }
    }

    const gate = Math.floor(800 * track.startGateProgress);
    const incoming = sampled[gate].map((value, axis) => value - sampled[gate - 1][axis]);
    const outgoing = sampled[gate + 1].map((value, axis) => value - sampled[gate][axis]);
    const cosine = (incoming[0] * outgoing[0] + incoming[1] * outgoing[1]) /
      (Math.hypot(...incoming) * Math.hypot(...outgoing));
    assert.ok(Math.acos(cosine) > 0.12, `${id} start gate should be in a bend`);
  }
});

test('custom tracks have different lengths and handling profiles', () => {
  const values = Object.values(tracks);
  assert.equal(values.length, 14);
  assert.equal(new Set(values.map(({ length }) => length)).size, values.length);
  assert.equal(new Set(values.map(({ banking }) => banking)).size, values.length);
  for (const id of [
    'rallycross', 'raid', 'haruna-uphill', 'haruna-downhill', 'irohazaka', 'hakone'
  ]) {
    assert.ok(tracks[id].category, `${id} needs a track category`);
    assert.ok(tracks[id].roadWidth > 0, `${id} needs a road width`);
    assert.ok(tracks[id].surfaceGrip > 0 && tracks[id].surfaceGrip <= 1, `${id} needs valid surface grip`);
  }
});
