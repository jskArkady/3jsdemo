const assert = require('node:assert/strict');
const { seededRandom } = require('../shared/probability-lab.js');
const { createDiceExperiment, exactDistribution, normalApproximation, theoreticalDeviation } = require('../dice-mean-lab/model.js');
const { createDetector, exponentialGap, poissonProbabilities, tail } = require('../poisson-detector/model.js');

const sum = values => values.reduce((total, value) => total + value, 0);
const near = (actual, expected, tolerance = 1e-12) => {
  assert(Math.abs(actual - expected) <= tolerance, `Expected ${actual} within ${tolerance} of ${expected}`);
};

assert.deepEqual(exactDistribution(1).filter(Boolean), Array(6).fill(1 / 6));
exactDistribution(2).filter(Boolean).forEach((mass, index) => near(mass, (6 - Math.abs(5 - index)) / 36));
for (const size of [1, 2, 5, 30]) {
  near(sum(exactDistribution(size)), 1);
  const step = createDiceExperiment(size, seededRandom(42));
  const batch = createDiceExperiment(size, seededRandom(42));
  for (let index = 0; index < 100; index++) step.sample(1);
  batch.sample(100);
  assert.deepEqual(step.bins, batch.bins);
  assert.deepEqual(step.faces, batch.faces);
  assert.equal(step.mean, batch.mean);
  assert.equal(sum(batch.bins), 100);
}
near(sum(normalApproximation(30)), 1, 1e-6);
const dice = createDiceExperiment(30, seededRandom(80));
dice.sample(10000);
near(dice.mean, 3.5, 0.02);
near(dice.deviation, theoreticalDeviation(30), 0.01);

for (const mean of [0.25, 0.5, 2, 10]) {
  const expected = poissonProbabilities(mean);
  near(sum(expected), 1);
  near(expected[0], Math.exp(-mean));
  near(expected[1], mean * expected[0]);
}
assert(exponentialGap(5, () => 0) > 0);
const boundary = createDetector(1, () => 2);
boundary.finish(2);
assert.deepEqual(boundary.history, [0, 0]);
assert.equal(boundary.current, 1);
boundary.finish(1);
assert.deepEqual(boundary.history, [0, 0, 1]);

const crowded = createDetector(1, () => 1 / 32);
crowded.finish(1);
assert.equal(crowded.bins[tail], 1);
assert.equal(crowded.total, 31);

const detector = () => {
  const random = seededRandom(93);
  return createDetector(1, () => exponentialGap(2, random));
};
const step = detector();
const batch = detector();
step.advance(0.35);
for (let index = 0; index < 100; index++) step.finish(1);
batch.finish(100);
assert.deepEqual(step.bins, batch.bins);
assert.deepEqual(step.arrivals, batch.arrivals);
batch.finish(9900);
assert.equal(sum(batch.bins), 10000);
near(batch.total / batch.windows, 2, 0.05);
near(batch.bins[0] / batch.windows, Math.exp(-2), 0.02);
console.log('PASS probability models: distributions, sampling, window boundaries, and batching');
