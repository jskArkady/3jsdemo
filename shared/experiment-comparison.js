export function setupComparison(plot) {
  const panel = document.querySelector('.experiment-comparison');
  const input = document.getElementById(panel.dataset.control);
  const baseline = input.valueAsNumber;
  let increment = Number(panel.dataset.increment);
  const format = new Intl.NumberFormat('ko-KR', { maximumFractionDigits: 4 });
  const unit = panel.dataset.unit;
  const measure = value => format.format(value) + (unit ? ' ' + unit : '');

  const readings = document.createElement('dl');
  function reading(label) {
    const group = document.createElement('div');
    const name = document.createElement('dt');
    const value = document.createElement('dd');
    name.textContent = label;
    group.append(name, value);
    readings.append(group);
    return value;
  }
  reading('기본값').textContent = measure(baseline);
  const current = reading('현재값');
  const delta = reading('변화량');

  const stepLabel = document.createElement('label');
  stepLabel.className = 'comparison-step';
  stepLabel.textContent = '한 번에 바꿀 양' + (unit ? ' (' + unit + ')' : '');
  const stepInput = document.createElement('input');
  stepInput.type = 'number';
  stepInput.step = input.step || '1';
  stepInput.min = stepInput.step;
  stepInput.max = String(+input.max - +input.min);
  stepInput.value = String(increment);
  stepLabel.append(stepInput);

  const actions = document.createElement('div');
  actions.className = 'comparison-actions';
  function action(label, getValue) {
    const button = document.createElement('button');
    button.type = 'button';
    button.textContent = label;
    button.addEventListener('click', () => {
      input.valueAsNumber = Number(Math.min(+input.max, Math.max(+input.min, getValue())).toFixed(8));
      input.dispatchEvent(new Event('input', { bubbles: true }));
      input.dispatchEvent(new Event('change', { bubbles: true }));
    });
    actions.append(button);
    return button;
  }
  const decrease = action('−' + format.format(increment), () => input.valueAsNumber - increment);
  const restore = action('기본값 복원', () => baseline);
  const increase = action('+' + format.format(increment), () => input.valueAsNumber + increment);
  stepInput.addEventListener('input', () => {
    if (stepInput.value && stepInput.validity.valid) increment = stepInput.valueAsNumber;
    refresh();
  });
  const layout = document.createElement('div');
  layout.className = 'comparison-layout';
  const observation = document.createElement('div');
  const controls = document.createElement('div');
  controls.className = 'comparison-controls';
  controls.append(stepLabel, actions, panel.querySelector('p'));
  observation.append(readings);
  const draw = comparisonPlot(observation, plot, baseline);
  layout.append(observation, controls);
  panel.append(layout);
  panel.hidden = false;

  function refresh() {
    const value = input.valueAsNumber;
    draw(value);
    const difference = value - baseline;
    current.textContent = measure(value);
    delta.textContent = (difference > 0 ? '+' : '') + measure(difference);
    const invalidStep = !stepInput.value || !stepInput.validity.valid;
    decrease.textContent = '−' + format.format(increment);
    increase.textContent = '+' + format.format(increment);
    decrease.disabled = invalidStep || value <= +input.min;
    restore.disabled = value === baseline;
    increase.disabled = invalidStep || value >= +input.max;
  }
  refresh();
  return refresh;
}

function comparisonPlot(panel, plot, baseline) {
  const figure = document.createElement('figure');
  figure.className = 'comparison-plot';
  figure.innerHTML = `<figcaption></figcaption>
    <svg viewBox="0 0 300 150" role="img">
      <path class="gridline" d="M40 12H288 M40 60H288 M40 108H288 M40 12V108"/>
      <polyline class="current-line"/><polyline class="default-line"/>
      <g text-anchor="end"><text x="37" y="15"></text><text x="37" y="111"></text></g>
      <text x="40" y="123"></text><text x="288" y="123" text-anchor="end"></text>
      <text x="164" y="144" text-anchor="middle"></text>
    </svg>
    <div class="comparison-key"><span>기본값</span><span>현재값</span></div>`;
  figure.querySelector('figcaption').textContent = plot.title;
  const resultNote = document.createElement('small');
  figure.append(resultNote);
  const svg = figure.querySelector('svg');
  const [upper, lower, left, right, axis] = svg.querySelectorAll('text');
  axis.textContent = plot.xLabel;
  panel.append(figure);
  const tick = new Intl.NumberFormat('ko-KR', { maximumSignificantDigits: 3 });
  let last;
  return value => {
    const deps = plot.dependencies();
    if (last && deps.every((item, i) => Object.is(item, last[i]))) return;
    last = deps;
    const reference = plot.series(baseline);
    const current = value === baseline ? reference : plot.series(value);
    const points = reference.concat(current);
    const xs = points.map(point => point[0]);
    const ys = points.map(point => point[1]);
    const xmin = Math.min(...xs), xmax = Math.max(...xs);
    let ymin = Math.min(...ys), ymax = Math.max(...ys);
    const pad = (ymax - ymin) * .05 || Math.max(Math.abs(ymax) * .01, .01);
    ymin -= pad;
    ymax += pad;
    const project = ([x, y]) => [
      (40 + 248 * (x - xmin) / (xmax - xmin || 1)).toFixed(2),
      (108 - 96 * (y - ymin) / (ymax - ymin)).toFixed(2)
    ].join(',');
    const refPath = reference.map(project).join(' ');
    const currentPath = current.map(project).join(' ');
    svg.querySelector('.default-line').setAttribute('points', refPath);
    svg.querySelector('.current-line').setAttribute('points', currentPath);
    upper.textContent = tick.format(ymax);
    lower.textContent = tick.format(ymin);
    left.textContent = tick.format(xmin);
    right.textContent = tick.format(xmax);
    resultNote.textContent = refPath === currentPath ? '두 결과가 겹칩니다.' : '';
    svg.setAttribute('aria-label', plot.title + ', ' + plot.xLabel + '. ' +
      (refPath === currentPath ? '두 결과가 겹칩니다.' : '기본값은 점선, 현재값은 실선입니다.'));
  };
}
