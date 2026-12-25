const element = id => document.getElementById(id);
const names = [
  ['Monthly tourism demand', 'Weather reanalysis', 'Daily COVID-19 deaths', 'Store transactions'],
  ['Building energy use', 'Store transactions', 'Hourly electricity load', 'Building energy shifts']
];
let task = 0;
let sample = 0;
let scale = 2;

function render() {
  const example = examples[task][sample];
  element('sample').textContent = names[task][sample];
  element('count').textContent = `0${sample + 1} / 0${examples[task].length}`;
  element('description').textContent = example.text;
  element('text-label').textContent = task ? 'Input · Text prompt' : 'Output · ISIMUD caption';
  element('signal-label').textContent = task ? 'Output · Generated series' : 'Input · Time series';
  document.querySelector('.pair').classList.toggle('reverse', Boolean(task));
  element('reference').setAttribute('points', task ? example.lines[scale * 2] : '');
  element('trace').setAttribute('points', example.lines[task ? scale * 2 + 1 : 0]);
  element('scales').hidden = !task;
  for (const [group, active] of [['tasks', task], ['scales', scale]]) {
    element(group).querySelectorAll('button').forEach((button, index) => {
      button.setAttribute('aria-pressed', index === active);
    });
  }
}

element('tasks').querySelectorAll('button').forEach((button, index) => {
  button.onclick = () => {
    if (task === index) return;
    task = index;
    sample = 0;
    render();
  };
});
element('scales').querySelectorAll('button').forEach((button, index) => {
  button.onclick = () => { scale = index; render(); };
});
function move(step) {
  const total = examples[task].length;
  sample = (sample + step + total) % total;
  render();
}
element('prev').onclick = () => move(-1);
element('next').onclick = () => move(1);
render();

function bindSelector(selector, onSelect) {
  const buttons = document.querySelectorAll(`${selector} button`);
  buttons.forEach((button, index) => {
    button.onclick = () => {
      buttons.forEach(option => option.setAttribute('aria-pressed', option === button));
      onSelect(index);
    };
  });
}

function showPanel(selector, selected) {
  document.querySelectorAll(selector).forEach((panel, index) => {
    panel.hidden = index !== selected;
  });
}

function updateBenchmarks() {
  const inDomain = element('benchmark-setting').lastElementChild.matches('[aria-pressed=true]');
  const captioning = element('benchmark-task').lastElementChild.matches('[aria-pressed=true]');
  const selected = (inDomain ? 2 : 0) + (captioning ? 1 : 0);
  showPanel('#benchmarks .table-wrap', selected);
  showPanel('#findings p', selected);
}

bindSelector('#benchmark-task', updateBenchmarks);
bindSelector('#benchmark-setting', updateBenchmarks);
bindSelector('.case-filters', index => showPanel('#case-panels figure', index));

element('copy').onclick = async () => {
  try {
    await navigator.clipboard.writeText(element('bib').textContent);
    element('copy').textContent = 'Copied!';
  } catch {
    window.getSelection().selectAllChildren(element('bib'));
    element('copy').textContent = 'Copy selection';
  }
  setTimeout(() => { element('copy').textContent = 'Copy BibTeX'; }, 2500);
};

for (let layer = 0; layer < 13; layer++) {
  const wave = document.createElementNS('http://www.w3.org/2000/svg', 'polyline');
  const points = [];
  for (let pos = -360; pos <= 360; pos += 2) {
    const phase = pos / 34 + layer * 0.16;
    const taper = Math.min(1, (360 - Math.abs(pos)) / 90);
    const height = 84 + taper * (36 * Math.sin(phase) + 17 * Math.sin(phase * 2.4) + layer * 4 - 18);
    points.push(`${pos},${height.toFixed(1)}`);
  }
  wave.setAttribute('points', points.join(' '));
  wave.setAttribute('opacity', 0.2 + layer * 0.038);
  element('waves').append(wave);
}
