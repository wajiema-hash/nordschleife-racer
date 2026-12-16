export function createDragRaceState(finishDistance, countdown = 3) {
  if (!Number.isFinite(finishDistance) || finishDistance <= 0) {
    throw new RangeError('Drag race distance must be a positive number.');
  }
  if (!Number.isFinite(countdown) || countdown < 0) {
    throw new RangeError('Drag race countdown must be a non-negative number.');
  }
  return {
    distance: 0,
    elapsed: 0,
    speed: 0,
    countdown,
    finishDistance,
    started: countdown === 0,
    finished: false
  };
}

export function dragActiveTime(state, dt) {
  if (!Number.isFinite(dt) || dt < 0) {
    throw new RangeError('Drag active time requires a non-negative finite step.');
  }
  return state.started ? dt : Math.max(0, dt - state.countdown);
}

export function stepDragRace(state, { dt, throttle, braking, acceleration, brakePower, maxSpeed, aeroDrag = 0 }) {
  if (![dt, throttle, acceleration, brakePower, maxSpeed, aeroDrag].every(Number.isFinite) ||
      dt < 0 || acceleration < 0 || brakePower < 0 || maxSpeed <= 0 || aeroDrag < 0) {
    throw new RangeError('Drag race step values must be finite and within valid ranges.');
  }
  if (state.finished || dt === 0) return state;

  const countdown = state.started ? 0 : Math.max(0, state.countdown - dt);
  if (!state.started && countdown > 0) return { ...state, countdown };

  const activeTime = dragActiveTime(state, dt);
  const started = state.started || countdown === 0;
  if (!started) return { ...state, countdown };

  let speed = Math.min(maxSpeed, state.speed + Math.max(0, throttle) * acceleration * activeTime);
  speed = Math.max(0, speed - (0.28 + speed * 0.008 + speed ** 2 * aeroDrag * 0.0005) * activeTime);
  if (braking) speed = Math.max(0, speed - brakePower * activeTime);

  const distance = state.distance + speed * activeTime;
  const elapsed = state.elapsed + activeTime;
  return {
    ...state,
    distance,
    elapsed,
    speed,
    countdown: 0,
    started,
    finished: distance >= state.finishDistance
  };
}
