export const gearboxTypes = Object.fromEntries(
  ['automatic', 'manual'].flatMap((type) => [4, 5, 6, 7, 8].map((gears) => {
    const ratios = [3.2, 2.15, 1.55, 1.2, 0.96, 0.8, 0.68, 0.58].slice(0, gears);
    ratios[gears - 1] = [0.85, 0.78, 0.7, 0.65, 0.6][gears - 4];
    if (type === 'automatic') ratios[0] = 3.5;
    return [`${type}-${gears}`, { name: `${gears}-speed ${type}`, type, gears, ratios }];
  })).concat([
    ['cvt', { name: 'CVT automatic', type: 'cvt', gears: 1, ratios: [2.8] }],
    ['dct-6', { name: '6-speed DCT', type: 'dct', gears: 6, ratios: [3.2, 2.25, 1.65, 1.28, 1.02, 0.7] }],
    ['dct-7', { name: '7-speed DCT', type: 'dct', gears: 7, ratios: [3.3, 2.35, 1.72, 1.34, 1.08, 0.88, 0.65] }],
    ['dct-8', { name: '8-speed DCT', type: 'dct', gears: 8, ratios: [3.4, 2.5, 1.86, 1.45, 1.18, 0.98, 0.82, 0.6] }]
  ])
);

export function createTransmission(type = 'automatic-6', ratios = gearboxTypes[type]?.ratios) {
  const definition = gearboxTypes[type] ? type : 'automatic-6';
  return {
    type: definition,
    ratios: gearboxTypes[definition].ratios.map((ratio, index) => {
      const requested = Number(ratios?.[index]);
      return Number.isFinite(requested) ? Math.min(4.5, Math.max(0.4, requested)) : ratio;
    })
  };
}

export function gearSpeedLimit(maxSpeed, transmission, gear = 1) {
  const gearbox = gearboxTypes[transmission.type];
  if (!Number.isFinite(maxSpeed) || maxSpeed < 0 || !gearbox) {
    throw new RangeError('Gear speed limit requires a valid gearbox and non-negative top speed.');
  }
  if (gearbox.type === 'cvt') return maxSpeed;
  const index = Math.min(gearbox.gears - 1, Math.max(0, Math.floor(gear) - 1));
  return maxSpeed * transmission.ratios.at(-1) / transmission.ratios[index];
}
