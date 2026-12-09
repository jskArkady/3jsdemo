import { byId, drawDistribution, percent, playback, seededRandom, svgNode, updateRows } from '../shared/probability-lab.js';
import { createDetector, exponentialGap, poissonProbabilities, tail, timelineWindows } from './model.js';

const rateInput = byId('rate');
const durationInput = byId('duration');
const details = byId('numbers');
const labels = new Map([[0, '0'], [5, '5'], [10, '10'], [15, '15'], [tail, '20+']]);
let model;
let duration;
let expected;
let lastRenderedCount;

function renderTimeline() {
  const first = Math.max(0, model.windows - timelineWindows + 1);
  const x = (windowPosition) => 20 + (windowPosition - first) * 380 / timelineWindows;
  const nodes = [svgNode('line', { x1: 20, x2: 400, y1: 57, y2: 57, class: 'gridline' })];
  for (let windowIndex = first; windowIndex <= first + timelineWindows; windowIndex++) {
    const position = x(windowIndex);
    nodes.push(svgNode('line', { x1: position, x2: position, y1: 34, y2: 76, class: 'gridline' }));
    if (windowIndex === first || windowIndex === first + timelineWindows) {
      nodes.push(svgNode('text', { x: position, y: 98, 'text-anchor': windowIndex === first ? 'start' : 'end' }, windowIndex * duration + '초'));
    }
    if (windowIndex < model.windows) {
      const count = model.history[windowIndex - (model.windows - model.history.length)];
      nodes.push(svgNode('text', { x: x(windowIndex + 0.5), y: 23, 'text-anchor': 'middle' }, String(count)));
    }
  }
  const cursor = x(model.time / duration);
  nodes.push(svgNode('line', { x1: cursor, x2: cursor, y1: 37, y2: 75, class: 'cursor' }));
  for (const arrival of model.arrivals) {
    nodes.push(svgNode('circle', { cx: x(arrival / duration), cy: 57, r: 3.5, class: 'observed' }));
  }
  byId('timeline').replaceChildren(...nodes);
  byId('current').textContent = '진행 중인 구간 · ' + model.current + '개';
  byId('recent').textContent = model.history.length ? '최근 완료 구간 · ' + model.history.join('개 · ') + '개' : '';
}

function renderDistribution() {
  const count = model.windows;
  const observed = model.bins.map(value => count ? value / count : 0);
  const maximum = Math.ceil(Math.max(...observed, ...expected) * 5) / 5;
  drawDistribution(byId('distribution'), observed, expected, labels, maximum);
  byId('count').textContent = count.toLocaleString('ko-KR');
  byId('mean').textContent = count ? (model.total / count).toFixed(3) : '—';
  byId('zero').textContent = (count ? percent(observed[0]) : '—') + ' / ' + percent(expected[0]);
  if (details.open) updateRows(byId('values'), expected.map((value, bin) => [
    bin === tail ? '20 이상' : bin, model.bins[bin], count ? percent(observed[bin]) : '—', percent(value),
  ]));
  lastRenderedCount = count;
}

function render() {
  renderTimeline();
  if (lastRenderedCount !== model.windows) renderDistribution();
}

const stepSeconds = 0.05;
const stop = playback(stepSeconds * 1000, () => { model.advance(stepSeconds); render(); });

function reset() {
  stop();
  const rate = Number(rateInput.value);
  duration = Number(durationInput.value);
  const random = seededRandom(0x837952);
  model = createDetector(duration, () => exponentialGap(rate, random));
  expected = poissonProbabilities(rate * duration);
  byId('theory-mean').textContent = String(rate * duration);
  lastRenderedCount = -1;
  render();
}

byId('step').onclick = () => { stop(); model.finish(1); render(); };
byId('batch').onclick = () => { stop(); model.finish(100); render(); };
byId('reset').onclick = reset;
rateInput.onchange = reset;
durationInput.onchange = reset;
details.ontoggle = renderDistribution;
reset();
