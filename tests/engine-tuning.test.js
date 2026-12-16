import test from 'node:test';
import assert from 'node:assert/strict';
import { engineTuneEffect, engineTuneMultiplier } from '../src/engine-tuning.js';

test('engine tune curves are stable, engine-specific, and deliberately non-monotonic', () => {
  const keys = ['ecu', 'intake', 'exhaust', 'camshaft', 'fuel', 'ignition'];
  for (const key of keys) {
    const values = Array.from({ length: 21 }, (_, index) => index - 5)
      .filter((value) => value >= 0 || !['intake', 'exhaust'].includes(key));
    const effects = values.map((value) => engineTuneEffect('toyota-2jz-gte', key, value));
    assert.ok(effects.some((effect, index) => index > 0 && effect < effects[index - 1]), `${key} should have a local tuning tradeoff`);
    assert.equal(engineTuneEffect('toyota-2jz-gte', key, 0), 0);
    assert.equal(
      engineTuneEffect('toyota-2jz-gte', key, 12),
      engineTuneEffect('toyota-2jz-gte', key, 12),
      `${key} should remain stable across previews and reloads`
    );
    assert.notEqual(
      engineTuneEffect('toyota-2jz-gte', key, 12),
      engineTuneEffect('nissan-rb26dett', key, 12),
      `${key} should have an engine-specific response`
    );
  }
});

test('engine tuning multiplier rejects missing engine identity and remains finite', () => {
  assert.throws(() => engineTuneMultiplier('', {}), TypeError);
  assert.ok(Number.isFinite(engineTuneMultiplier('toyota-2jz-gte', {
    ecu: 12, intake: 8, exhaust: 4, camshaft: -2, fuel: 6, ignition: 10
  })));
});

test('one engine can prefer 12 percent camshaft over 14 percent', () => {
  const atTwelve = engineTuneEffect('toyota-1jz-gte', 'camshaft', 12);
  const atFourteen = engineTuneEffect('toyota-1jz-gte', 'camshaft', 14);
  assert.ok(atTwelve > atFourteen);
});
