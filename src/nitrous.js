export const NOS_CAPACITY_SECONDS = 6;
export const NOS_KIT_COST = 4500;
export const NOS_FULL_REFILL_COST = 600;

export function normalizeNos(installed, charge, capacitySeconds = NOS_CAPACITY_SECONDS) {
  const nosInstalled = installed === true;
  const numericCharge = Number(charge);
  if (!Number.isFinite(capacitySeconds) || capacitySeconds <= 0) {
    throw new RangeError('Nitrous capacity must be a positive finite number.');
  }
  return {
    nosInstalled,
    nosCharge: nosInstalled
      ? Math.min(capacitySeconds, Math.max(0, Number.isFinite(numericCharge) ? numericCharge : 0))
      : 0
  };
}

export function nosRefillCost(charge, capacitySeconds = NOS_CAPACITY_SECONDS) {
  const { nosCharge } = normalizeNos(true, charge, capacitySeconds);
  return Math.ceil((capacitySeconds - nosCharge) / capacitySeconds * NOS_FULL_REFILL_COST);
}

export function consumeNos(state, { dt, throttle, activated, capacitySeconds = NOS_CAPACITY_SECONDS }) {
  if (!Number.isFinite(dt) || dt < 0 || !Number.isFinite(throttle)) {
    throw new RangeError('Nitrous use requires a non-negative time step and finite throttle.');
  }
  const { nosInstalled, nosCharge } = normalizeNos(state.nosInstalled, state.nosCharge, capacitySeconds);
  const active = nosInstalled && activated && throttle > 0 && nosCharge > 0;
  return {
    active,
    nosCharge: active ? Math.max(0, nosCharge - dt) : nosCharge
  };
}
