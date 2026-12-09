export const tail = 20;
export const timelineWindows = 6;

export function poissonProbabilities(mean) {
  const values = [Math.exp(-mean)];
  let total = values[0];
  for (let k = 1; k < tail; k++) {
    values[k] = values[k - 1] * mean / k;
    total += values[k];
  }
  values.push(Math.max(0, 1 - total));
  return values;
}

export function exponentialGap(rate, random) {
  // The generator returns values in [0, 1). Use the midpoint of its draw
  // interval so even a zero draw yields a positive waiting time.
  return -Math.log1p(-(random() * (1 - 2 ** -32) + 2 ** -33)) / rate;
}

export function createDetector(duration, nextGap) {
  const bins = Array(tail + 1).fill(0);
  let time = 0;
  let windows = 0;
  let total = 0;
  let current = 0;
  let nextArrival = nextGap();
  let history = [];
  let arrivals = [];
  function advanceTo(target) {
    let end = (windows + 1) * duration;
    while (Math.min(nextArrival, end) <= target) {
      if (nextArrival < end) {
        arrivals.push(nextArrival);
        current++;
        nextArrival += nextGap();
      } else {
        bins[Math.min(current, tail)]++;
        history.push(current);
        if (history.length > timelineWindows) history.shift();
        windows++;
        total += current;
        current = 0;
        arrivals = arrivals.filter(arrival => arrival >= (windows - timelineWindows + 1) * duration);
        end = (windows + 1) * duration;
      }
    }
    time = target;
  }
  return {
    bins,
    get time() { return time; },
    get windows() { return windows; },
    get total() { return total; },
    get current() { return current; },
    get history() { return history; },
    get arrivals() { return arrivals; },
    advance(seconds) { advanceTo(time + seconds); },
    finish(amount) { advanceTo((windows + amount) * duration); },
  };
}
