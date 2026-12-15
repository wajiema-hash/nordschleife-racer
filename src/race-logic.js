export function updateStartGate(state, {
  previousDistance,
  currentDistance,
  lateralOffset,
  distanceTravelled,
  routeDistance,
  speed,
  headingAlignment,
  trackLength
}) {
  const armed = state.armed || currentDistance > 18;
  const crossed = armed &&
    previousDistance <= 0 &&
    currentDistance > 0 &&
    Math.abs(lateralOffset) < 8 &&
    distanceTravelled >= trackLength * 0.95 &&
    routeDistance >= trackLength * 0.98 &&
    speed > 8 &&
    headingAlignment > 0.5;

  return { armed: crossed ? false : armed, crossed };
}

export function selectRivalEntries(classEntries, activeCarId, requestedCount) {
  const count = Number.isFinite(requestedCount) ? Math.max(0, Math.floor(requestedCount)) : 0;
  return classEntries.filter(([id]) => id !== activeCarId).slice(0, count);
}
