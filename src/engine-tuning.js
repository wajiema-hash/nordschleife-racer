const engineTuneRanges = {
  ecu: { min: -5, max: 15, effect: 0.045 },
  intake: { min: 0, max: 10, effect: 0.035 },
  exhaust: { min: 0, max: 15, effect: 0.04 },
  camshaft: { min: -5, max: 15, effect: 0.06 },
  fuel: { min: -5, max: 15, effect: 0.035 },
  ignition: { min: -5, max: 15, effect: 0.05 }
};

function hashString(value) {
  let hash = 2166136261;
  for (const character of value) {
    hash ^= character.charCodeAt(0);
    hash = Math.imul(hash, 16777619);
  }
  return hash >>> 0;
}

function seededUnit(seed) {
  let value = seed + 0x6d2b79f5;
  value = Math.imul(value ^ value >>> 15, value | 1);
  value ^= value + Math.imul(value ^ value >>> 7, value | 61);
  return ((value ^ value >>> 14) >>> 0) / 4294967296;
}

function effectAt(engineId, key, value, range) {
  if (value === 0) return 0;
  return (seededUnit(hashString(`${engineId}:${key}:${value}`)) * 2 - 1) * range.effect;
}

export function engineTuneEffect(engineId, key, rawValue) {
  const range = engineTuneRanges[key];
  if (!range) return 0;
  const value = Number(rawValue);
  if (!Number.isFinite(value)) return 0;
  const bounded = Math.max(range.min, Math.min(range.max, value));
  const lower = Math.floor(bounded);
  const upper = Math.ceil(bounded);
  const fraction = bounded - lower;
  const lowerEffect = effectAt(engineId, key, lower, range);
  const upperEffect = effectAt(engineId, key, upper, range);
  return lowerEffect + (upperEffect - lowerEffect) * fraction;
}

export function engineTuneMultiplier(engineId, tune = {}) {
  if (typeof engineId !== 'string' || !engineId) {
    throw new TypeError('Engine-specific tuning requires an engine identifier.');
  }
  return Object.keys(engineTuneRanges).reduce(
    (multiplier, key) => multiplier * (1 + engineTuneEffect(engineId, key, tune[key])),
    1
  );
}
