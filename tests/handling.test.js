import test from 'node:test';
import assert from 'node:assert/strict';
import {
  calculateAxleForces,
  calculateDrivetrainSplit,
  calculatePowerLimitedDriveForce,
  calculateSteeringAngle,
  calculateSurfaceGrip
} from '../src/handling.js';

const steering = (overrides = {}) => calculateSteeringAngle({
  input: 1,
  steeringLock: 0.56,
  speed: 0,
  maxLateralG: 1.35,
  ...overrides
});

const axleSetup = (overrides = {}) => ({
  axle: 'rear',
  lateralVelocity: 1.5,
  forwardSpeed: 18,
  yawRate: 0.3,
  axlePosition: 1.52,
  trackWidth: 1.6,
  axleForceLimit: 5000,
  corneringStiffness: 40000,
  driveDemand: 0,
  ...overrides
});

test('steering lock scales down smoothly with speed while retaining front tire authority', () => {
  const slow = steering({ speed: 5 });
  const medium = steering({ speed: 20 });
  const fast = steering({ speed: 40 });
  assert.ok(slow > medium && medium > fast);
  assert.ok(fast > 0);
  assert.ok(steering({ speed: 30 }) > 0.06, 'high-speed full input should reach the tire-force limit');
  assert.ok(fast > Math.atan(1.35 * 9.81 * 2.7 / 40 ** 2));
});

test('steering input and reverse direction affect wheel angle predictably', () => {
  assert.equal(steering({ input: 0 }), 0);
  assert.ok(steering({ input: 0.5 }) > 0);
  assert.ok(steering({ direction: -1 }) < 0);
});

test('steering lock and high-speed response settings independently increase steering authority', () => {
  const standardLock = steering({ speed: 0, steeringLock: 0.56 });
  const increasedLock = steering({ speed: 0, steeringLock: 0.78 });
  const standardAtSpeed = steering({ speed: 25, speedSensitivity: 1.8 });
  const responsiveAtSpeed = steering({ speed: 25, speedSensitivity: 3.4 });
  assert.ok(increasedLock > standardLock);
  assert.ok(responsiveAtSpeed > standardAtSpeed);
  assert.ok(steering({ speed: 0, steeringLock: 0.78, toe: 1 }) <= 0.78,
    'toe must not exceed the configured maximum steering lock');
});

test('off-track tire grip fades progressively without removing steering authority', () => {
  const roadGrip = calculateSurfaceGrip(0);
  const edgeGrip = calculateSurfaceGrip(9.25);
  const offTrackGrip = calculateSurfaceGrip(15);
  const narrowRoadShoulderGrip = calculateSurfaceGrip(6, 4.75);
  assert.equal(roadGrip, 1);
  assert.ok(edgeGrip < roadGrip && edgeGrip > offTrackGrip);
  assert.ok(narrowRoadShoulderGrip < 1, 'narrow roads fade grip outside their road edges');
  assert.ok(offTrackGrip >= 0.55);
  assert.ok(steering({ speed: 25 }) > 0, 'steering remains available off the road');
});

test('open differential permits wheel-speed difference and limits torque to the weaker tire', () => {
  const open = calculateAxleForces(axleSetup({ diffType: 'open', driveDemand: 9000 }));
  const lsd = calculateAxleForces(axleSetup({ diffType: 'clutch-lsd', diffLock: 100, driveDemand: 9000 }));
  assert.ok(open.wheelSpeedDifference > 0);
  assert.notEqual(open.wheels[0].localForwardSpeed, open.wheels[1].localForwardSpeed);
  assert.ok(lsd.longitudinalForce > open.longitudinalForce);
  assert.equal(open.differentialYawMoment, 0);
});

test('front and rear differentials both produce distinct driven-axle behavior', () => {
  const frontOpen = calculateAxleForces(axleSetup({
    axle: 'front',
    axlePosition: 1.18,
    steeringAngle: 0.05,
    diffType: 'open',
    driveDemand: 8000
  }));
  const frontTorsen = calculateAxleForces(axleSetup({
    axle: 'front',
    axlePosition: 1.18,
    steeringAngle: 0.05,
    diffType: 'torsen',
    diffLock: 80,
    driveDemand: 8000
  }));
  assert.ok(frontTorsen.longitudinalForce > frontOpen.longitudinalForce);
  assert.ok(frontOpen.lateralForce < 0, 'front steering should generate cornering force');
  assert.ok(calculateDrivetrainSplit('rwd').rear > calculateDrivetrainSplit('rwd').front);
  assert.ok(calculateDrivetrainSplit('fwd').front > calculateDrivetrainSplit('fwd').rear);
  assert.deepEqual(calculateDrivetrainSplit('awd'), { front: 0.5, rear: 0.5 });
});

test('AWD offers rear- and front-biased torque splits through 90:10', () => {
  const expectedSplits = [
    ['awd-rear', 0.4, 0.6],
    ['awd-front-60', 0.6, 0.4],
    ['awd-rear-70', 0.3, 0.7],
    ['awd-front-70', 0.7, 0.3],
    ['awd-rear-80', 0.2, 0.8],
    ['awd-front-80', 0.8, 0.2],
    ['awd-rear-90', 0.1, 0.9],
    ['awd-front-90', 0.9, 0.1]
  ];
  for (const [layout, front, rear] of expectedSplits) {
    const split = calculateDrivetrainSplit(layout);
    assert.deepEqual(split, { front, rear });
    assert.equal(split.front + split.rear, 1);
  }
});

test('welded differential scrub is bounded and does not inject a destabilizing yaw moment', () => {
  const coasting = calculateAxleForces(axleSetup({
    lateralVelocity: 4,
    yawRate: 0.4,
    diffType: 'welded'
  }));
  const powered = calculateAxleForces(axleSetup({
    lateralVelocity: 4,
    yawRate: 0.4,
    diffType: 'welded',
    driveDemand: 9000
  }));
  assert.ok(powered.lateralGrip < 1 && powered.lateralGrip > 0.82);
  assert.ok(Math.abs(powered.lateralForce) < Math.abs(coasting.lateralForce));
  assert.equal(powered.differentialYawMoment, 0);
  assert.equal(powered.wheelSpeedDifference, 0);
});

test('engine power increases available high-speed drive force while tires remain a hard limit', () => {
  const shared = { speed: 80, requestedForce: 30000, tireForceLimit: 30000 };
  const lowPower = calculatePowerLimitedDriveForce({ ...shared, powerHp: 500 });
  const highPower = calculatePowerLimitedDriveForce({ ...shared, powerHp: 1100 });
  const tractionLimited = calculatePowerLimitedDriveForce({
    ...shared,
    powerHp: 1100,
    tireForceLimit: 8000
  });
  assert.ok(highPower > lowPower);
  assert.equal(tractionLimited, 8000);
});

test('invalid steering, drivetrain, and tire values are rejected', () => {
  assert.throws(() => steering({ speed: -1 }), RangeError);
  assert.throws(() => steering({ wheelbase: 0 }), RangeError);
  assert.throws(() => steering({ speedSensitivity: 0 }), RangeError);
  assert.throws(() => calculateSurfaceGrip(Number.NaN), RangeError);
  assert.throws(() => calculateDrivetrainSplit('invalid'), RangeError);
  assert.throws(() => calculateAxleForces(axleSetup({ trackWidth: 0 })), RangeError);
  assert.throws(() => calculatePowerLimitedDriveForce({
    powerHp: -1,
    speed: 10,
    requestedForce: 5000,
    tireForceLimit: 6000
  }), RangeError);
});
