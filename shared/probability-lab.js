// Mulberry32, as used by the Galton board.
export function seededRandom(seed) {
  return () => {
    seed = (seed + 0x6d2b79f5) | 0;
    let value = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    value ^= value + Math.imul(value ^ (value >>> 7), 61 | value);
    return ((value ^ (value >>> 14)) >>> 0) / 4294967296;
  };
}

export const byId = id => document.getElementById(id);
export const percent = probability => (100 * probability).toFixed(1) + '%';

export function playback(period, update) {
  const button = byId('play');
  let running = false;
  let timer;
  function schedule() {
    clearInterval(timer);
    if (running && !document.hidden) timer = setInterval(update, period);
  }
  function setRunning(value) {
    running = value;
    button.textContent = running ? '일시정지' : '자동 실행';
    button.setAttribute('aria-pressed', String(running));
    schedule();
  }
  button.onclick = () => setRunning(!running);
  document.addEventListener('visibilitychange', schedule);
  window.addEventListener('pagehide', () => clearInterval(timer));
  window.addEventListener('pageshow', schedule);
  return () => setRunning(false);
}

export function svgNode(tag, attributes = {}, label = '') {
  const node = document.createElementNS('http://www.w3.org/2000/svg', tag);
  for (const [key, value] of Object.entries(attributes)) node.setAttribute(key, value);
  node.textContent = label;
  return node;
}

export function drawDistribution(svg, observed, expected, labels, maximum, approximation) {
  const width = 420;
  const left = 47;
  const base = 178;
  const height = 152;
  const step = (width - left - 13) / observed.length;
  const y = probability => base - probability * height / maximum;
  const nodes = [];
  for (let tick = 0; tick <= 4; tick++) {
    const value = maximum * tick / 4;
    nodes.push(svgNode('line', { x1: left, x2: width - 13, y1: y(value), y2: y(value), class: 'gridline' }));
    nodes.push(svgNode('text', { x: left - 6, y: y(value) + 4, 'text-anchor': 'end' }, percent(value)));
  }
  const points = [];
  observed.forEach((value, bin) => {
    const x = left + step * (bin + 0.5);
    nodes.push(svgNode('rect', { x: x - step * 0.39, y: y(value), width: step * 0.78, height: base - y(value), class: 'observed' }));
    nodes.push(svgNode('circle', { cx: x, cy: y(expected[bin]), r: 2.5, class: 'expected' }));
    if (labels.has(bin)) nodes.push(svgNode('text', { x, y: base + 19, 'text-anchor': 'middle' }, labels.get(bin)));
    if (approximation) points.push(x + ',' + y(approximation[bin]));
  });
  if (approximation) nodes.push(svgNode('polyline', { points: points.join(' '), class: 'approximation' }));
  svg.replaceChildren(...nodes);
}

export function updateRows(body, rows) {
  body.replaceChildren(...rows.map(values => {
    const row = document.createElement('tr');
    for (const value of values) row.insertCell().textContent = value;
    return row;
  }));
}
