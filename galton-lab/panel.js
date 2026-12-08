const byId = id => document.getElementById(id);
const requested = Number(new URLSearchParams(location.search).get('mode'));
export const rows = [12, 14, 23].includes(requested) ? requested : 12;
export const total = rows === 14 ? 640 : 1000;

document.querySelector(`[data-mode="${rows}"]`).setAttribute('aria-current', 'page');
byId('total').textContent = total.toLocaleString('ko-KR');
byId('last-slot').textContent = rows;
byId('progress').max = total;

const svg = byId('chart');
function svgElement(tag, attributes) {
  const node = document.createElementNS(svg.namespaceURI, tag);
  for (const [key, value] of Object.entries(attributes)) node.setAttribute(key, value);
  svg.append(node);
  return node;
}
const yMaximum = svgElement('text', {x:0, y:10, fill:'#49576d', 'font-size':10});
const width = 300 / (rows + 1);
const slots = [];
let probability = 2 ** -rows;
for (let k = 0; k <= rows; k++) {
  const bar = svgElement('rect', {x:k * width + 1, width:width - 2, fill:'#2457e4'});
  const tr = byId('values').insertRow();
  tr.insertCell().textContent = k;
  slots.push({probability, bar, observed:tr.insertCell(), expected:tr.insertCell()});
  probability *= (rows - k) / (k + 1);
}
const curve = svgElement('polyline', {fill:'none', stroke:'#cd3240', 'stroke-width':2, 'stroke-dasharray':'4 3'});

let previousCount = -1;
export function observe(stats) {
  const count = stats.settled;
  if (byId('seed').textContent !== String(stats.seed)) byId('seed').textContent = stats.seed;
  if (count === previousCount) return;
  previousCount = count;
  byId('count').textContent = count.toLocaleString('ko-KR');
  byId('progress').value = count;
  const peak = Math.max(1, ...stats.bins, ...slots.map(slot => slot.probability * count));
  const maximum = Math.ceil(peak);
  yMaximum.textContent = maximum + '개';
  const height = value => 150 * value / maximum;
  const points = [];
  let sum = 0;
  slots.forEach((slot, k) => {
    const value = stats.bins[k];
    const expected = count * slot.probability;
    sum += k * value;
    slot.observed.textContent = value;
    slot.expected.textContent = expected.toFixed(2);
    slot.bar.setAttribute('y', 162 - height(value));
    slot.bar.setAttribute('height', height(value));
    points.push(`${(k + 0.5) * width},${162 - height(expected)}`);
  });
  curve.setAttribute('points', points.join(' '));
  stats.mean = count ? sum / count : 0;
  stats.variance = count ? stats.bins.reduce((v, n, k) => v + n * (k - stats.mean) ** 2, 0) / count : 0;
  byId('mean').textContent = count ? stats.mean.toFixed(2) : '—';
}

export function playback(reset) {
  const pause = byId('pause');
  const speed = byId('speed');
  const speeds = [0.5, 1, 2];
  let index = 1;
  const state = {paused:false, speed:1};
  pause.onclick = () => {
    state.paused = !state.paused;
    pause.textContent = state.paused ? '재개' : '일시정지';
    pause.setAttribute('aria-pressed', String(state.paused));
    byId('run-state').textContent = state.paused ? '일시정지' : '진행 중';
  };
  speed.onclick = () => {
    index = (index + 1) % speeds.length;
    state.speed = speeds[index];
    speed.textContent = state.speed + '×';
    speed.setAttribute('aria-label', '재생 속도 ' + state.speed + '배');
  };
  byId('reset').onclick = () => {
    state.paused = false;
    pause.textContent = '일시정지';
    pause.setAttribute('aria-pressed', 'false');
    reset();
  };
  window.addEventListener('keydown', event => {
    if (event.repeat || event.ctrlKey || event.altKey || event.metaKey ||
        event.target.closest('button,a,summary,input,select')) return;
    const control = {Space:pause, KeyR:byId('reset'), KeyS:speed}[event.code];
    if (control) { event.preventDefault(); control.click(); }
  });
  return state;
}
export function showState(label, locked = false, lost = false) {
  byId('run-state').textContent = label;
  byId('pause').disabled = byId('speed').disabled = locked;
  byId('reset').disabled = lost;
}
