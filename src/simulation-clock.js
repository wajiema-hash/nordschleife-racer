export function accumulateFixedSteps(accumulatedSeconds, frameSeconds, stepSeconds, maxFrameSeconds = 0.25) {
  if (![accumulatedSeconds, frameSeconds, stepSeconds, maxFrameSeconds].every(Number.isFinite) ||
      accumulatedSeconds < 0 || frameSeconds < 0 || stepSeconds <= 0 || maxFrameSeconds <= 0) {
    throw new RangeError('Simulation timing requires finite, non-negative durations and a positive step size.');
  }
  const totalSeconds = accumulatedSeconds + Math.min(frameSeconds, maxFrameSeconds);
  const steps = Math.floor((totalSeconds + stepSeconds * 1e-9) / stepSeconds);
  return {
    steps,
    remainder: Math.max(0, totalSeconds - steps * stepSeconds)
  };
}
