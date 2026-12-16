import { createTransmission } from './transmission.js';

function choose(values, random) {
  return values[Math.min(values.length - 1, Math.floor(random() * values.length))];
}

function randomTuneValue(spec, random) {
  const steps = Math.round((spec.max - spec.min) / spec.step);
  const value = spec.min + Math.floor(random() * (steps + 1)) * spec.step;
  return Number(value.toFixed(4));
}

export function createSalvageBuild({
  engineIds,
  inductionKitIds,
  nitrousKitIds,
  gearboxIds,
  tuneSpecs,
  inductionKits,
  nitrousKits,
  random = Math.random
}) {
  if (![engineIds, inductionKitIds, nitrousKitIds, gearboxIds, tuneSpecs].every(Array.isArray) ||
      ![engineIds, inductionKitIds, nitrousKitIds, gearboxIds, tuneSpecs].every((values) => values.length > 0) ||
      !inductionKits || !nitrousKits || typeof random !== 'function') {
    throw new TypeError('Random salvage builds require catalogs, tune specifications, and a random source.');
  }

  const inductionKit = choose(inductionKitIds, random);
  const nosKit = choose(nitrousKitIds, random);
  const nosInstalled = random() >= 0.72;
  const gearboxType = choose(gearboxIds, random);
  const stockTransmission = createTransmission(gearboxType);
  const transmission = createTransmission(gearboxType, stockTransmission.ratios.map((ratio) =>
    Number((ratio * (0.94 + random() * 0.12)).toFixed(3))
  ));
  const tune = Object.fromEntries(tuneSpecs.map((spec) => [spec.key, randomTuneValue(spec, random)]));
  const kit = inductionKits[inductionKit];
  const nitrous = nitrousKits[nosKit];
  if (Number.isFinite(kit.maxBoostPsi)) tune.boost = Math.min(tune.boost, kit.maxBoostPsi);
  const airCharge = kit.type === 'compressed-air'
    ? Number((random() * kit.capacitySeconds).toFixed(2))
    : 0;

  return {
    engine: choose(engineIds, random),
    inductionKit,
    induction: kit.type,
    transmission,
    tune,
    nosKit,
    nosInstalled,
    nosCharge: nosInstalled ? Number((random() * nitrous.capacitySeconds).toFixed(2)) : 0,
    airCharge
  };
}
