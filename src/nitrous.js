export const NOS_CAPACITY_SECONDS = 6;
export const NOS_KIT_COST = 4500;
export const NOS_FULL_REFILL_COST = 600;

export function normalizeNos(installed, charge) {
  const nosInstalled = installed === true;
  const numericCharge = Number(charge);
  return {
    nosInstalled,
    nosCharge: nosInstalled
      ? Math.min(NOS_CAPACITY_SECONDS, Math.max(0, Number.isFinite(numericCharge) ? numericCharge : 0))
      : 0
  };
}

export function nosRefillCost(charge) {
  const { nosCharge } = normalizeNos(true, charge);
  return Math.ceil((NOS_CAPACITY_SECONDS - nosCharge) / NOS_CAPACITY_SECONDS * NOS_FULL_REFILL_COST);
}

export function consumeNos(state, { dt, throttle, activated }) {
  if (!Number.isFinite(dt) || dt < 0 || !Number.isFinite(throttle)) {
    throw new RangeError('Nitrous use requires a non-negative time step and finite throttle.');
  }
  const { nosInstalled, nosCharge } = normalizeNos(state.nosInstalled, state.nosCharge);
  const active = nosInstalled && activated && throttle > 0 && nosCharge > 0;
  return {
    active,
    nosCharge: active ? Math.max(0, nosCharge - dt) : nosCharge
  };
}
