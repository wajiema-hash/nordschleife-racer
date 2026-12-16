export function calculateResaleValue(carState, vehicle, dealershipPrice, engine, kit, stockEngine, stockKit) {
  if (!carState || !vehicle || !engine || !kit ||
      ![carState.condition, dealershipPrice, engine.cost, kit.cost].every(Number.isFinite) ||
      dealershipPrice < 0 || engine.cost < 0 || kit.cost < 0) {
    throw new RangeError('Car resale value requires valid car, vehicle, powertrain, and price data.');
  }
  const condition = Math.min(100, Math.max(1, carState.condition));
  const conditionFactor = 0.36 + condition / 100 * 0.44;
  const engineUpgrade = carState.engine === stockEngine ? 0 : Math.max(0, engine.cost) * 0.22;
  const kitUpgrade = kit.id === stockKit ? 0 : Math.max(0, kit.cost) * 0.16;
  return Math.max(1, Math.round(dealershipPrice * conditionFactor + engineUpgrade + kitUpgrade));
}
