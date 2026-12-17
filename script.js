'use strict';

const $ = selector => document.querySelector(selector);
const all = selector => [...document.querySelectorAll(selector)];
const mod = (n, length) => (n + length) % length;

function setIcon(button, symbol, label) {
  button.querySelector('use').setAttribute('href', '#' + symbol);
  button.setAttribute('aria-label', label);
}

function switchGroup(id, onSelect) {
  const buttons = all(id + ' button');
  buttons.forEach((button, i) => button.addEventListener('click', () => {
    buttons.forEach(b => b.setAttribute('aria-pressed', b === button));
    onSelect(i);
  }));
}

// Navigation and theme
const menu = $('#menu-button');
const navigation = $('#navigation');
function setMenu(open) {
  navigation.classList.toggle('open', open);
  menu.setAttribute('aria-expanded', open);
  setIcon(menu, open ? 'close' : 'menu', open ? 'Close navigation' : 'Open navigation');
}
menu.addEventListener('click', () => setMenu(!navigation.classList.contains('open')));
document.addEventListener('click', e => {
  if (navigation.classList.contains('open') && !menu.contains(e.target)) setMenu(false);
});
document.addEventListener('keydown', e => {
  if (e.key === 'Escape' && navigation.classList.contains('open')) {
    setMenu(false);
    menu.focus();
  }
});

const links = all('#navigation a');
const sections = links.map(link => $(link.hash));
function markSection() {
  const nearBottom = scrollY + innerHeight >= document.documentElement.scrollHeight - 4;
  const active = nearBottom ? sections.length - 1 :
    sections.reduce((index, section, i) => section.getBoundingClientRect().top <= innerHeight * .3 ? i : index, 0);
  if (links[active].hasAttribute('aria-current')) return;
  links.forEach(link => link.removeAttribute('aria-current'));
  links[active].setAttribute('aria-current', 'location');
}
window.addEventListener('scroll', markSection, {passive: true});
window.addEventListener('resize', markSection);
markSection();

const root = document.documentElement;
const theme = $('#theme');
function themeLabel() {
  const target = root.dataset.theme === 'dark' ? 'light' : 'dark';
  theme.setAttribute('aria-label', 'Switch to ' + target + ' mode');
}
themeLabel();
theme.addEventListener('click', () => {
  root.dataset.theme = root.dataset.theme === 'dark' ? 'light' : 'dark';
  try { localStorage.setItem('repair-theme', root.dataset.theme); } catch {}
  themeLabel();
  drawWaves();
});

// Draw the two fields only while the paper heading is visible.
const waves = $('#waves');
const motion = matchMedia('(prefers-reduced-motion: reduce)');
const hero = $('.hero');
let heroVisible = false;
let frame, lastFrame = 0;
function drawWaves(time = 0) {
  const ctx = waves.getContext('2d');
  if (!ctx) return;
  const width = waves.clientWidth, height = waves.clientHeight;
  const dpr = Math.min(devicePixelRatio || 1, 1.5);
  if (waves.width !== Math.floor(width * dpr) || waves.height !== Math.floor(height * dpr)) {
    waves.width = width * dpr;
    waves.height = height * dpr;
  }
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.clearRect(0, 0, width, height);
  const span = Math.max(width * .21, Math.min(width * .36, (width - 635) * .57));
  const amplitude = Math.min(1, Math.max(.55, span / 345));
  ctx.translate(0, height * (1 - amplitude) * .48);
  ctx.scale(1, amplitude);
  const dark = root.dataset.theme === 'dark';
  for (const side of [0, 1]) {
    ctx.save();
    if (side) { ctx.translate(width, 0); ctx.scale(-1, 1); }
    const color = side ? (dark ? '78,239,208' : '13,172,162') : (dark ? '149,140,255' : '99,80,225');
    const ink = ctx.createLinearGradient(0, 0, span, 0);
    ink.addColorStop(0, 'rgba(' + color + ',.43)');
    ink.addColorStop(.4, 'rgba(' + color + ',.29)');
    ink.addColorStop(.74, 'rgba(' + color + ',.10)');
    ink.addColorStop(1, 'rgba(' + color + ',0)');
    ctx.strokeStyle = ink;
    const count = Math.round(36 * amplitude);
    const phase = time * .00062 + side * 2.7;
    for (let i = 0; i <= count; i++) {
      const t = i / count;
      const curve = Math.sin(t * Math.PI);
      const wobble = .062 * Math.sin(phase + t * 3);
      const x1 = .22 + .11 * curve + .055 * Math.sin(phase);
      const x2 = .31 - .06 * curve;
      const y0 = .20 + .59 * t + wobble;
      const y1 = .14 + .98 * t + .09 * Math.cos(phase - t * 4);
      const y2 = 1.23 - 1.17 * t + wobble;
      const y3 = .57 - .1 * t + .095 * Math.cos(phase + t * 3);
      ctx.beginPath();
      ctx.moveTo(0, height * y0);
      ctx.bezierCurveTo(span * x1, height * y1, span * x2, height * y2, span * .71, height * y3);
      ctx.bezierCurveTo(span * .86, height * (y3 + .4 * (y3 - y2)), span * .91, height * (.47 + .53 * t), span, height * (.39 + .55 * t));
      ctx.lineWidth = i % 9 === 0 ? 1.35 : .77;
      ctx.stroke();

      // Trace a few points along the very same cubic curves as the lines.
      if (i % 4 === 0) {
        let u = (i * .379 + time * .000083) % 1;
        if (side) u = 1 - u;
        const v = 1 - u;
        const x = span * (3 * v * v * u * x1 + 3 * v * u * u * x2 + u ** 3 * .71);
        const y = height * (v ** 3 * y0 + 3 * v * v * u * y1 + 3 * v * u * u * y2 + u ** 3 * y3);
        const intensity = Math.sin(u * Math.PI);
        ctx.fillStyle = 'rgba(' + color + ',' + (.78 * intensity) + ')';
        ctx.beginPath();
        ctx.arc(x, y, i % 8 === 0 ? 2.5 : 1.6, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    ctx.restore();
  }
}
function animateHero(time) {
  if (time - lastFrame >= 1000 / 24) {
    drawWaves(time);
    lastFrame = time;
  }
  frame = requestAnimationFrame(animateHero);
}
function updateMotion() {
  cancelAnimationFrame(frame);
  if (heroVisible && !document.hidden && !motion.matches) frame = requestAnimationFrame(animateHero);
  else drawWaves();
}
new ResizeObserver(() => drawWaves(motion.matches ? 0 : performance.now())).observe(waves);
new IntersectionObserver(([entry]) => {
  heroVisible = entry.isIntersecting;
  updateMotion();
}).observe(hero);
motion.addEventListener('change', updateMotion);
document.addEventListener('visibilitychange', updateMotion);

// Both layers use the same column of the complete, rendered Figure 1.
const posters = all('.poster');
const posterDetails = [
  ['Shape in Balance', 'The model in ivory holds a black portfolio. Seven ivory books sit on a red bench. The footer reads “THE SHAPE EXHIBITION”.'],
  ['Orbits After Dark', 'The observer holds the eyepiece with both hands. The case contains five silver eyepieces, and the clock shows 11:02.'],
  ['The City Observer', 'Check the date “18 JULY 2026”, the heading “01 / THE BUILDING” and the sentence “A repair club meets on Wednesdays.”'],
  ['Sugar & Precision', 'Two continuous chocolate ribbons cross. The tray holds eight tartlets, and the plate holds four macarons in pink, green, yellow and brown.']
];
const teaser = $('.teaser');
const dividers = all('.scrub');
const posterPairs = posters.map(poster => {
  const repair = poster.querySelector('.poster-cell');
  const base = repair.cloneNode(true);
  base.classList.add('base-layer');
  base.querySelector('img').alt = '';
  repair.after(base);
  return {base, repair};
});
function setDivider(position) {
  teaser.style.setProperty('--split', position + '%');
  dividers.forEach(slider => {
    slider.value = position;
    slider.setAttribute('aria-valuetext', 'Base model ' + position + '%, RePair ' + (100 - position) + '%');
  });
}
function setPosterMode(index) {
  teaser.classList.remove('reveal');
  const compare = index === 1;
  teaser.classList.toggle('comparing', compare);
  dividers.forEach(slider => { slider.hidden = !compare; });
  setDivider([100, 50, 0][index]);
}
switchGroup('#poster-mode', setPosterMode);
dividers.forEach(slider => slider.addEventListener('input', () => setDivider(Number(slider.value))));
if (!motion.matches) {
  teaser.classList.add('reveal');
  posters.at(-1).querySelector('.base-layer').addEventListener('animationend', () => {
    teaser.classList.remove('reveal');
  }, {once: true});
}
posters.forEach((poster, i) => {
  poster.querySelector('a').addEventListener('click', e => {
    e.preventDefault();
    showPosters(i);
  });
  poster.addEventListener('pointermove', e => {
    if (e.pointerType !== 'mouse' || motion.matches || teaser.classList.contains('comparing')) return;
    const [x, y] = relativePosition(poster, e);
    poster.style.setProperty('--rx', (0.5 - y) * 8 + 'deg');
    poster.style.setProperty('--ry', (x - 0.5) * 8 + 'deg');
  });
});

const methodFigures = all('#method-figures figure');
function showMethod(active) {
  methodFigures.forEach((el, i) => { el.hidden = i !== active; });
}
switchGroup('#method-views', showMethod);
showMethod(0);

// Figures 5, 6 and 8. Crop each cell in CSS so the full figure and all five methods
// share a single file. Coordinates refer to the supplied pixel dimensions.
const models = ['Base model', 'SFT', 'Vanilla DPO', 'BiDPO', 'RePair'];
const figures = {
  5: {width: 3419, side: 540, xs: [120, 670, 1220, 1770, 2320, 2871], ys: [108, 656, 1208, 1757, 2310]},
  6: {width: 3113, side: 582, xs: [131, 721, 1310, 1899, 2488], ys: [116, 953, 1676, 2390]},
  8: {width: 5946, side: 1172, xs: [18, 1199, 2379, 3559, 4739], ys: [142]}
};
const examples = [
  [5, 0, 'Text rendering', 'Check the spelling of “piece” on the computer screen.'],
  [5, 1, 'Local structure', 'Look at the hand holding the phone as the woman takes a selfie.'],
  [5, 2, 'Local structure', 'Compare the surfer’s pose and how the feet meet the board.'],
  [5, 3, 'Attribute binding', 'The banana in the foreground should be separate from the elephant’s tusks.'],
  [5, 4, 'Counting', 'Count the individual rowboats on the water.'],
  [5, 5, 'Spatial relation', 'Compare the position of the knife relative to the sandwich.'],
  [6, 0, 'Text rendering', 'Check the headline “Style Your Space” and the small print in the home decor advertisement.'],
  [6, 1, 'Spatial relation', 'Two small white balls should sit to the left of the red triangle on the green mat.'],
  [6, 2, 'Physical consistency', 'A transporter truck carries colorful sedans under a clear blue sky. Look at how the cars sit on each deck.'],
  [6, 3, 'Reasoning', 'Follow the arrows linking producers, consumers and predators in the food chain.'],
  [8, 0, 'Living Archive', 'The greenhouse poster calls for three people, ten terracotta pots, visible scissors and a book standing upright on the table. Check the title and clothing colors, too.']
];
const fluxCount = examples.findIndex(example => example[0] === 8);
const samples = $('#samples');
const baseline = $('#baseline');
const grid = $('#comparison-grid');
const fullComparison = $('#full-comparison');
let currentCase = 0;
let lastFlux = 0;

function sceneImage(example, method) {
  const [fig, cell, label] = examples[example];
  const {xs, ys, width, side} = figures[fig];
  const column = fig === 5 ? cell : method;
  const row = fig === 5 ? method : cell;
  const crop = document.createElement('span');
  crop.className = 'scene';
  const img = new Image();
  img.loading = 'lazy';
  img.src = 'assets/figures/figure-' + fig + '.webp';
  img.alt = label + ' · ' + models[method];
  img.style.width = (100 * width / side) + '%';
  img.style.left = (-100 * xs[column] / side) + '%';
  img.style.top = (-100 * ys[row] / side) + '%';
  crop.append(img);
  return crop;
}

function updateBaseline() {
  [...grid.children].forEach((el, i) => el.classList.toggle('current', i === baseline.selectedIndex));
}
baseline.addEventListener('change', updateBaseline);

function centerSample() {
  if (samples.hidden || samples.scrollWidth <= samples.clientWidth) return;
  const sample = samples.children[currentCase];
  const offset = sample.getBoundingClientRect().left - samples.getBoundingClientRect().left;
  samples.scrollLeft += offset - (samples.clientWidth - sample.offsetWidth) / 2;
}

function showCase(index) {
  currentCase = index;
  const [fig, , label, description] = examples[index];
  const isFlux = index < fluxCount;
  if (isFlux) lastFlux = index;
  samples.hidden = $('#case-nav').hidden = !isFlux;
  if (isFlux) {
    [...samples.children].forEach((el, i) => el.setAttribute('aria-pressed', i === index));
    centerSample();
  }
  $('#case-title').textContent = label;
  $('#case-text').textContent = description;
  $('#case-number').textContent = (index + 1) + ' / ' + fluxCount;
  const source = 'Figure ' + fig + ' · ' + (isFlux ? 'FLUX.2-klein-base-9B' : 'Ideogram 4');
  $('#figure-info').textContent = source;
  fullComparison.href = 'assets/figures/figure-' + fig + '.webp';
  fullComparison.dataset.figure = source;
  grid.replaceChildren();
  models.forEach((model, i) => {
    const figure = document.createElement('figure');
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'scene-btn';
    button.setAttribute('aria-label', i === 4 ? 'Enlarge RePair comparison' : 'Compare ' + model + ' with RePair');
    button.append(sceneImage(index, i), $('.poster .expand').cloneNode(true));
    button.addEventListener('click', () => showBaseline(i === 4 ? baseline.selectedIndex : i));
    const caption = document.createElement('figcaption');
    if (i === 4) {
      caption.className = 'repair-label';
      caption.append($('#poster-mode [data-mode="repair"] .ico').cloneNode(true));
    }
    caption.append(model);
    figure.append(button, caption);
    grid.append(figure);
  });
  updateBaseline();
}

examples.slice(0, fluxCount).forEach((example, i) => {
  const sample = document.createElement('button');
  sample.type = 'button';
  sample.className = 'sample';
  sample.title = example[2] + ' · ' + example[3];
  sample.setAttribute('aria-label', 'Example ' + (i + 1) + '. ' + sample.title);
  sample.style.backgroundSize = (fluxCount * 100) + '% 100%';
  sample.style.backgroundPositionX = (100 * i / (fluxCount - 1)) + '%';
  sample.addEventListener('click', () => showCase(i));
  samples.append(sample);
});
$('#prev-case').addEventListener('click', () => showCase(mod(currentCase - 1, fluxCount)));
$('#next-case').addEventListener('click', () => showCase(mod(currentCase + 1, fluxCount)));
switchGroup('#comparison-model', i => showCase(i === 0 ? lastFlux : fluxCount));
showCase(0);
new ResizeObserver(centerSample).observe(samples);

// Derive gains and visual scales directly from the paper's reported scores.
for (const table of all('.tables table')) {
  const base = table.tBodies[0].rows[0];
  const ours = table.querySelector('.ours');
  for (const cell of [...ours.cells].slice(1)) {
    const precision = cell.textContent.split('.')[1].length;
    const gain = Number(cell.textContent) - Number(base.cells[cell.cellIndex].textContent);
    const delta = document.createElement('small');
    delta.className = 'gain';
    delta.textContent = (gain > 0 ? '+' : '') + gain.toFixed(precision);
    cell.append(delta);
  }
}

const scores = $('#model-scores');
const scoreBody = scores.tBodies[0];
const rows = [...scoreBody.rows];
const scoreHeaders = [...scores.tHead.rows[0].cells].slice(1);
const scaleMax = [1, 100, 1];
scoreHeaders.forEach((th, index) => {
  const value = row => Number(row.cells[index + 1].textContent);
  const best = Math.max(...rows.map(value));
  for (const row of rows) {
    const cell = row.cells[index + 1];
    const score = value(row);
    const bar = document.createElement('span');
    bar.className = 'score-bar';
    bar.setAttribute('aria-hidden', 'true');
    bar.style.setProperty('--score', (100 * score / scaleMax[index]) + '%');
    cell.prepend(bar);
    if (score === best) {
      cell.classList.add('best');
      const icon = $('#poster-mode [data-mode="repair"] svg').cloneNode(true);
      icon.setAttribute('aria-label', 'Best score');
      icon.setAttribute('role', 'img');
      cell.prepend(icon);
    }
  }
  const sort = document.createElement('button');
  sort.type = 'button';
  sort.textContent = th.textContent;
  sort.title = 'Sort by ' + sort.textContent;
  const arrow = $('.back svg').cloneNode(true);
  arrow.setAttribute('aria-hidden', 'true');
  sort.append(arrow);
  th.replaceChildren(sort);
  sort.addEventListener('click', () => {
    const order = th.getAttribute('aria-sort');
    scoreHeaders.forEach(header => header.removeAttribute('aria-sort'));
    let ranked = rows;
    if (order !== 'ascending') {
      const descending = order !== 'descending';
      th.setAttribute('aria-sort', descending ? 'descending' : 'ascending');
      ranked = rows.slice().sort((a, b) => (value(b) - value(a)) * (descending ? 1 : -1));
    }
    scoreBody.append(...ranked);
  });
});

// Shared, keyboard-accessible image viewer
const viewer = $('#viewer');
const viewport = $('.viewer-viewport');
const content = $('#view-content');
const zoom = $('#zoom');
let stepView;
let focusX = .5, focusY = .5;

// Both images use the same relative position, including on stacked phone layouts.
function focusPair(x, y) {
  focusX = Math.min(1, Math.max(0, x));
  focusY = Math.min(1, Math.max(0, y));
  content.style.setProperty('--focus-x', focusX * 100 + '%');
  content.style.setProperty('--focus-y', focusY * 100 + '%');
}
function relativePosition(element, point) {
  if (!element || !point) return [.5, .5];
  const rect = element.getBoundingClientRect();
  return [(point.clientX - rect.left) / rect.width, (point.clientY - rect.top) / rect.height];
}
function setZoom(enlarged, point) {
  const area = stepView ? point?.target.closest('.detail') : content;
  const [x, y] = relativePosition(area, point);
  viewer.classList.toggle('zoomed', enlarged);
  setIcon(zoom, enlarged ? 'zoom-out' : 'zoom-in', enlarged ? 'Zoom out' : 'Zoom in');
  if (stepView) {
    focusPair(x, y);
    if (!enlarged) viewport.scrollTop = 0;
    return;
  }
  viewport.scrollLeft = enlarged ? content.offsetWidth * x - viewport.clientWidth / 2 : 0;
  viewport.scrollTop = enlarged ? content.offsetHeight * y - viewport.clientHeight / 2 : 0;
}
function view(title, elements, caption, step) {
  stepView = step;
  $('#view-title').textContent = title;
  $('#view-caption').textContent = caption;
  viewer.classList.toggle('full', !step);
  content.classList.toggle('paired', Boolean(step));
  content.replaceChildren(...elements);
  if (!viewer.open) viewer.showModal();
  setZoom(false);
}
function side(label, image) {
  const figure = document.createElement('figure');
  const caption = document.createElement('figcaption');
  caption.className = 'side-label';
  caption.textContent = label;
  const detail = document.createElement('div');
  detail.className = 'detail';
  detail.append(image);
  figure.append(caption, detail);
  return figure;
}
function showPosters(index) {
  const [title, prompt] = posterDetails[index];
  const elements = ['base', 'repair'].map(model => {
    const label = model === 'base' ? 'Base model' : 'RePair';
    const cell = posterPairs[index][model].cloneNode(true);
    cell.querySelector('img').alt = title + ' · ' + label;
    return side(label, cell);
  });
  view(title + ' · Ideogram 4', elements, prompt, delta => showPosters(mod(index + delta, posters.length)));
}
function showBaseline(method) {
  const [, , label, text] = examples[currentCase];
  const elements = [method, 4].map(i => side(models[i], sceneImage(currentCase, i)));
  view(label + ' · ' + (currentCase < fluxCount ? 'FLUX.2' : 'Ideogram 4'), elements, text,
    delta => showBaseline(mod(method + delta, 4)));
}
all('[data-figure]').forEach(link => link.addEventListener('click', e => {
  e.preventDefault();
  const img = new Image();
  img.src = link.href;
  img.alt = link.querySelector('img')?.alt || link.dataset.figure;
  view(link.dataset.figure, [img], '', null);
}));
$('#close-view').addEventListener('click', () => viewer.close());
$('#prev-view').addEventListener('click', () => stepView(-1));
$('#next-view').addEventListener('click', () => stepView(1));
zoom.addEventListener('click', () => setZoom(!viewer.classList.contains('zoomed')));
let dragStart, dragged;
content.addEventListener('pointerdown', e => {
  dragged = false;
  if (!viewer.classList.contains('zoomed')) return;
  if (stepView || e.pointerType === 'mouse') {
    dragStart = {x: e.clientX, y: e.clientY, left: viewport.scrollLeft, top: viewport.scrollTop};
    e.target.setPointerCapture(e.pointerId);
  }
});
content.addEventListener('pointermove', e => {
  if (!viewer.classList.contains('zoomed')) return;
  if (dragStart) {
    const dx = e.clientX - dragStart.x, dy = e.clientY - dragStart.y;
    if (Math.hypot(dx, dy) > 5) dragged = true;
    if (!stepView) {
      viewport.scrollLeft = dragStart.left - dx;
      viewport.scrollTop = dragStart.top - dy;
    }
  }
  const detail = e.target.closest('.detail');
  if (detail) focusPair(...relativePosition(detail, e));
});
for (const type of ['pointerup', 'pointercancel']) {
  content.addEventListener(type, () => { dragStart = null; });
}
content.addEventListener('click', e => {
  if (!dragged) setZoom(!viewer.classList.contains('zoomed'), e);
});
viewer.addEventListener('keydown', e => {
  if (!stepView) return;
  if (viewer.classList.contains('zoomed')) {
    const offsets = {ArrowLeft: [-.1, 0], ArrowRight: [.1, 0], ArrowUp: [0, -.1], ArrowDown: [0, .1]};
    if (offsets[e.key]) {
      e.preventDefault();
      const [dx, dy] = offsets[e.key];
      focusPair(focusX + dx, focusY + dy);
    }
    return;
  }
  if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
    e.preventDefault();
    stepView(e.key === 'ArrowLeft' ? -1 : 1);
  }
});
viewer.addEventListener('click', e => {
  if (e.target !== viewer) return;
  const box = viewer.getBoundingClientRect();
  if (e.clientY < box.top || e.clientY > box.bottom || e.clientX < box.left || e.clientX > box.right) viewer.close();
});
viewer.addEventListener('close', () => {
  content.replaceChildren();
  stepView = null;
});

// Use a text selection when clipboard access is unavailable on file://.
const copy = $('#copy-bibtex');
let resetCopy;
copy.addEventListener('click', async () => {
  const citation = $('#bibtex');
  let ok = false;
  try {
    await navigator.clipboard.writeText(citation.textContent);
    ok = true;
  } catch {
    const selection = window.getSelection();
    const range = document.createRange();
    range.selectNodeContents(citation);
    selection.removeAllRanges();
    selection.addRange(range);
    try { ok = document.execCommand('copy'); } catch {}
    if (ok) selection.removeAllRanges();
  }
  clearTimeout(resetCopy);
  copy.classList.toggle('done', ok);
  copy.querySelector('span').textContent = ok ? 'Copied' : 'Select and copy';
  copy.querySelector('use').setAttribute('href', ok ? '#check' : '#copy');
  resetCopy = setTimeout(() => {
    copy.classList.remove('done');
    copy.querySelector('span').textContent = 'Copy';
    copy.querySelector('use').setAttribute('href', '#copy');
  }, 2200);
});
