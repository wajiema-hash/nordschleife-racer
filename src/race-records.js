export function parseDragRecords(serialized, eventIds) {
  if (!serialized) return {};
  const saved = JSON.parse(serialized);
  if (!saved || typeof saved !== 'object' || Array.isArray(saved)) return {};

  return Object.fromEntries(eventIds
    .filter((eventId) => Object.hasOwn(saved, eventId))
    .map((eventId) => [eventId, Number(saved[eventId])])
    .filter(([, time]) => Number.isFinite(time) && time > 0));
}

export function recordDragTime(records, eventId, time) {
  if (typeof eventId !== 'string' || !Number.isFinite(time) || time <= 0) {
    throw new RangeError('A drag record requires an event ID and a positive finite time.');
  }
  const previous = records[eventId];
  if (Number.isFinite(previous) && previous <= time) {
    return { records, best: previous, improved: false };
  }
  return {
    records: { ...records, [eventId]: time },
    best: time,
    improved: true
  };
}
