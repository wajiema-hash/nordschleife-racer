import test from 'node:test';
import assert from 'node:assert/strict';
import { parseDragRecords, recordDragTime } from '../src/race-records.js';

test('drag records load only valid saved times for known event IDs', () => {
  assert.deepEqual(parseDragRecords('{"gt3-quarter":14.2,"unknown":9,"gt4-eighth":0}', ['gt3-quarter', 'gt4-eighth']), {
    'gt3-quarter': 14.2
  });
  assert.throws(() => parseDragRecords('{broken', ['gt3-quarter']), SyntaxError);
  assert.deepEqual(parseDragRecords('[]', ['gt3-quarter']), {});
});

test('drag records update only when a faster time is achieved', () => {
  const first = recordDragTime({}, 'gt3-quarter', 15.1);
  const improved = recordDragTime(first.records, 'gt3-quarter', 14.8);
  const unchanged = recordDragTime(improved.records, 'gt3-quarter', 15.4);
  assert.equal(first.improved, true);
  assert.equal(improved.best, 14.8);
  assert.equal(improved.improved, true);
  assert.equal(unchanged.best, 14.8);
  assert.equal(unchanged.improved, false);
  assert.throws(() => recordDragTime({}, 'gt3-quarter', Number.NaN), RangeError);
});
