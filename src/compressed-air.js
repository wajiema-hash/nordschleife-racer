export function normalizeCompressedAir(installed, charge, capacitySeconds) {
  if (!Number.isFinite(capacitySeconds) || capacitySeconds <= 0) {
    throw new RangeError('Compressed-air capacity must be a positive finite number.');
  }
  const numericCharge = Number(charge);
  return {
    airCharge: installed
      ? Math.min(capacitySeconds, Math.max(0, Number.isFinite(numericCharge) ? numericCharge : 0))
      : 0
  };
}

export function compressedAirRefillCost(charge, capacitySeconds, fullRefillCost) {
  if (!Number.isFinite(fullRefillCost) || fullRefillCost < 0) {
    throw new RangeError('Compressed-air refill cost must be finite and non-negative.');
  }
  const { airCharge } = normalizeCompressedAir(true, charge, capacitySeconds);
  return Math.ceil((capacitySeconds - airCharge) / capacitySeconds * fullRefillCost);
}

export function consumeCompressedAir(state, {
  dt,
  throttle,
  activated,
  installed,
  capacitySeconds
}) {
  if (!Number.isFinite(dt) || dt < 0 || !Number.isFinite(throttle)) {
    throw new RangeError('Compressed-air use requires a non-negative time step and finite throttle.');
  }
  const { airCharge } = normalizeCompressedAir(installed, state.airCharge, capacitySeconds);
  const active = installed && activated && throttle > 0 && airCharge > 0;
  return {
    active,
    airCharge: active ? Math.max(0, airCharge - dt) : airCharge
  };
}
