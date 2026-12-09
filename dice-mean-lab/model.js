export const binCount = 21;
export const binLabel = bin => (1 + bin / 4).toFixed(2);
const binFor = (sum, size) => Math.floor((8 * sum - 7 * size) / (2 * size));

export function exactDistribution(size) {
  let sums = [1];
  for (let roll = 0; roll < size; roll++) {
    const next = Array(sums.length + 6).fill(0);
    sums.forEach((probability, sum) => {
      for (let face = 1; face <= 6; face++) next[sum + face] += probability / 6;
    });
    sums = next;
  }
  const bins = Array(binCount).fill(0);
  for (let sum = size; sum <= 6 * size; sum++) bins[binFor(sum, size)] += sums[sum];
  return bins;
}

export const theoreticalDeviation = size => Math.sqrt(35 / (12 * size));

export function normalApproximation(size) {
  const deviation = theoreticalDeviation(size);
  // Five-point Simpson integration of the normal density within each displayed bin.
  return Array.from({ length: binCount }, (_, bin) => {
    const start = 0.875 + bin / 4;
    const step = 0.25 / 4;
    const weights = [1, 4, 2, 4, 1];
    return weights.reduce((sum, weight, index) => {
      const z = (start + index * step - 3.5) / deviation;
      return sum + weight * Math.exp(-z * z / 2) / (deviation * Math.sqrt(2 * Math.PI));
    }, 0) * step / 3;
  });
}

export function createDiceExperiment(size, random) {
  const bins = Array(binCount).fill(0);
  let count = 0;
  let mean = 0;
  let squaredDeviation = 0;
  let faces = [];
  let sum = 0;
  return {
    bins,
    get count() { return count; },
    get mean() { return mean; },
    get deviation() { return count ? Math.sqrt(squaredDeviation / count) : 0; },
    get faces() { return faces; },
    get sum() { return sum; },
    sample(amount) {
      for (let trial = 0; trial < amount; trial++) {
        faces = Array.from({ length: size }, () => 1 + Math.floor(6 * random()));
        sum = faces.reduce((total, face) => total + face, 0);
        bins[binFor(sum, size)]++;
        count++;
        const average = sum / size;
        const difference = average - mean;
        mean += difference / count;
        squaredDeviation += difference * (average - mean);
      }
    },
  };
}
