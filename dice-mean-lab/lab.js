import { byId, drawDistribution, percent, playback, seededRandom, updateRows } from '../shared/probability-lab.js';
import { binLabel, createDiceExperiment, exactDistribution, normalApproximation, theoreticalDeviation } from './model.js';

const labels = new Map(Array.from({ length: 6 }, (_, index) => [index * 4, String(index + 1)]));
const referenceTheory = exactDistribution(1);
const sizeInput = byId('size');
const normalInput = byId('normal');
const details = byId('numbers');
let reference;
let selected;
let expected;
let approximation;
let size;

function render() {
  const count = selected.count;
  const observed = selected.bins.map(value => count ? value / count : 0);
  const baseline = reference.bins.map(value => count ? value / count : 0);
  const normal = normalInput.checked && size > 1 ? approximation : undefined;
  const maximum = Math.ceil(Math.max(...observed, ...baseline, ...expected, ...referenceTheory, ...(normal ?? [])) * 5) / 5;
  drawDistribution(byId('baseline'), baseline, referenceTheory, labels, maximum);
  drawDistribution(byId('distribution'), observed, expected, labels, maximum, normal);
  byId('normal-legend').hidden = !normal;
  byId('count').textContent = count.toLocaleString('ko-KR');
  byId('mean').textContent = count ? selected.mean.toFixed(3) : '—';
  byId('deviation').textContent = count ? selected.deviation.toFixed(3) : '—';
  byId('theory-deviation').textContent = theoreticalDeviation(size).toFixed(3);
  byId('latest').textContent = count ? `합계 ${selected.sum} ÷ ${size} = 평균 ${(selected.sum / size).toFixed(2)}` : '아직 뽑은 표본이 없습니다.';
  byId('reference').textContent = count ? '비교 표본 · 주사위 1개의 눈 ' + reference.sum : '';
  byId('faces').replaceChildren(...selected.faces.map(face => {
    const item = document.createElement('li');
    const symbol = document.createElement('span');
    symbol.setAttribute('aria-hidden', 'true');
    symbol.textContent = String.fromCodePoint(0x267f + face);
    const value = document.createElement('span');
    value.className = 'spoken-value';
    value.textContent = String(face);
    item.append(symbol, value);
    return item;
  }));
  if (details.open) updateRows(byId('values'), expected.map((value, bin) => [
    binLabel(bin), count ? percent(baseline[bin]) : '—', percent(referenceTheory[bin]), count ? percent(observed[bin]) : '—', percent(value),
  ]));
}

function sample(amount) {
  reference.sample(amount);
  selected.sample(amount);
  render();
}

const stop = playback(350, () => sample(1));
function reset() {
  stop();
  size = Number(sizeInput.value);
  reference = createDiceExperiment(1, seededRandom(0x38ac90));
  selected = createDiceExperiment(size, seededRandom(0x3709af));
  expected = exactDistribution(size);
  approximation = normalApproximation(size);
  normalInput.disabled = size === 1;
  byId('selected-title').textContent = `주사위 ${size}개의 평균`;
  byId('selected-column').textContent = size + '개';
  render();
}

byId('step').onclick = () => { stop(); sample(1); };
byId('batch').onclick = () => { stop(); sample(100); };
byId('reset').onclick = reset;
sizeInput.onchange = reset;
normalInput.onchange = render;
details.ontoggle = render;
reset();
