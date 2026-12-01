'use strict';

const CORE = window.TraversalCore;
const { MODES, PRESETS } = CORE;
const NS = 'http://www.w3.org/2000/svg';

const el = {
  svg: document.getElementById('canvas'),
  msg: document.getElementById('msg'),
  code: document.getElementById('code'),
  stack: document.getElementById('stack'),
  out: document.getElementById('out'),
  counts: document.getElementById('counts'),
  progress: document.getElementById('progress'),
  progressText: document.getElementById('progressText'),
  play: document.getElementById('play'),
  step: document.getElementById('step'),
  reset: document.getElementById('reset'),
  speed: document.getElementById('speed'),
  speedLabel: document.getElementById('speedLabel'),
  modeRule: document.getElementById('modeRule'),
  compare: document.getElementById('compareBody'),
  treeInput: document.getElementById('treeInput'),
  treeLabel: document.getElementById('treeLabel'),
};

let mode = 'pre';
let tree = null;
let events = [];
let evIndex = 0;
let playing = false;
let visited = [];
let stackIds = [];
let nodeEls = {}, ghostEls = {}, edgeEls = {};
let trailG, cursorG, cursorEl;
let cursor = { x: 0, y: 0 };
let speed = 1;

function mk(tag, attrs = {}) {
  const e = document.createElementNS(NS, tag);
  for (const k in attrs) e.setAttribute(k, attrs[k]);
  return e;
}

function nodePos(id) {
  const n = tree.nodes.get(id);
  return { x: n.x, y: n.y };
}

function delay() { return 700 / speed; }

/* ---------- rendering the tree ---------- */

function renderTree() {
  el.svg.innerHTML = '';
  nodeEls = {}; ghostEls = {}; edgeEls = {};

  if (tree.root == null) {
    el.svg.setAttribute('viewBox', '0 0 600 200');
    const t = mk('text', { x: 300, y: 100, 'text-anchor': 'middle', class: 'empty-note' });
    t.textContent = '（空樹：請輸入至少一個節點）';
    el.svg.appendChild(t);
    trailG = mk('g'); cursorG = mk('g'); cursorEl = null;
    el.svg.append(trailG, cursorG);
    return;
  }

  const xs = [...tree.nodes.values()].map(n => n.x);
  const ys = [...tree.nodes.values()].map(n => n.y);
  const minX = Math.min(...xs), maxX = Math.max(...xs), maxY = Math.max(...ys);
  const pad = 70;
  el.svg.setAttribute('viewBox',
    `${minX - pad} ${-pad} ${maxX - minX + pad * 2} ${maxY + pad * 2}`);

  const gEdges = mk('g'), gGhosts = mk('g'), gNodes = mk('g');
  trailG = mk('g', { class: 'trail-g' });
  cursorG = mk('g', { class: 'cursor-g' });
  el.svg.append(gEdges, gGhosts, trailG, gNodes, cursorG);

  for (const n of tree.nodes.values()) {
    for (const side of ['left', 'right']) {
      const cid = n[side];
      if (cid != null) {
        const c = tree.nodes.get(cid);
        const l = mk('line', { x1: n.x, y1: n.y, x2: c.x, y2: c.y, class: 'edge' });
        gEdges.appendChild(l);
        edgeEls[n.id + '-' + side] = l;
      } else {
        const g = CORE.ghostPos(n, side);
        const gg = mk('g', { class: 'ghost', transform: `translate(${g.x},${g.y})` });
        gg.appendChild(mk('circle', { r: 17 }));
        const t = mk('text', { y: 5, 'text-anchor': 'middle', class: 'ghost-t' });
        t.textContent = '∅';
        gg.appendChild(t);
        gGhosts.appendChild(gg);
        ghostEls[n.id + '-' + side] = gg;
      }
    }
  }

  for (const n of tree.nodes.values()) {
    const g = mk('g', { class: 'node', transform: `translate(${n.x},${n.y})` });
    g.appendChild(mk('circle', { r: 24, class: 'node-c' }));
    const t = mk('text', { y: 6, 'text-anchor': 'middle', class: 'node-t' });
    t.textContent = n.value;
    g.appendChild(t);
    const b = mk('g', { class: 'badge', transform: 'translate(23,-23)' });
    b.appendChild(mk('circle', { r: 11, class: 'badge-c' }));
    const bt = mk('text', { y: 4, 'text-anchor': 'middle', class: 'badge-t' });
    b.appendChild(bt);
    g.appendChild(b);
    gNodes.appendChild(g);
    nodeEls[n.id] = g;
  }

  cursorEl = mk('circle', { r: 31, class: 'cursor-ring' });
  cursorG.appendChild(cursorEl);
  const p = nodePos(tree.root);
  cursor = { x: p.x, y: p.y };
  cursorG.setAttribute('transform', `translate(${p.x},${p.y})`);
}

function highlightLine(line) {
  [...el.code.children].forEach((d, i) => d.classList.toggle('active', i === line));
}

function renderCode() {
  el.code.innerHTML = '';
  MODES[mode].code.forEach(l => {
    const d = document.createElement('div');
    d.className = 'cl';
    d.textContent = l;
    el.code.appendChild(d);
  });
}

function renderCompare() {
  el.compare.innerHTML = ['pre', 'in', 'post'].map(m => {
    const seq = CORE.traverse(tree, m).join(' → ') || '（空樹）';
    return `<tr class="${m === mode ? 'active-row' : ''}"><td>${MODES[m].label}</td><td class="seq">${seq}</td></tr>`;
  }).join('');
}

function renderStack() {
  el.stack.innerHTML = '';
  if (stackIds.length === 0) {
    const li = document.createElement('li');
    li.className = 'empty';
    li.textContent = '（呼叫堆疊為空）';
    el.stack.appendChild(li);
    return;
  }
  const fn = MODES[mode].fn;
  [...stackIds].reverse().forEach((id, i) => {
    const li = document.createElement('li');
    li.textContent = `${fn}(${tree.nodes.get(id).value})`;
    if (i === 0) li.className = 'top';
    el.stack.appendChild(li);
  });
}

function addChip(id) {
  const s = document.createElement('span');
  s.className = 'chip pop';
  s.textContent = visited.length + '. ' + tree.nodes.get(id).value;
  el.out.appendChild(s);
  el.out.scrollLeft = el.out.scrollWidth;
}

function setMsg(text, tone) {
  el.msg.textContent = text;
  el.msg.className = 'msgbar ' + tone;
}

function updateProgress() {
  const total = events.length;
  const pct = total ? (evIndex / total * 100) : 0;
  el.progress.style.width = pct + '%';
  el.progressText.textContent = `${evIndex} / ${total} 步驟`;
}

function updateCounts() {
  el.counts.textContent = `已拜訪 ${visited.length} / ${tree ? tree.nodes.size : 0} 節點`;
}

function updatePlayBtn() {
  el.play.textContent = playing ? '暫停 Pause'
    : (evIndex >= events.length ? '重播 Replay' : '播放 Play');
  el.play.className = 'btn btn-sm ' + (playing ? 'btn-warning' : 'btn-success');
}

/* ---------- animation primitives ---------- */

function moveCursorTo(x, y, dur) {
  return new Promise(res => {
    const sx = cursor.x, sy = cursor.y;
    trailG.appendChild(mk('line', { x1: sx, y1: sy, x2: x, y2: y, class: 'trail' }));
    if (dur <= 0 || !cursorEl) {
      cursor = { x, y };
      if (cursorG) cursorG.setAttribute('transform', `translate(${x},${y})`);
      res();
      return;
    }
    const t0 = performance.now();
    (function frame(now) {
      const k = Math.min(1, (now - t0) / dur);
      const e = k < 0.5 ? 2 * k * k : 1 - Math.pow(-2 * k + 2, 2) / 2;
      cursor = { x: sx + (x - sx) * e, y: sy + (y - sy) * e };
      cursorG.setAttribute('transform', `translate(${cursor.x},${cursor.y})`);
      if (k < 1) requestAnimationFrame(frame); else res();
    })(performance.now());
  });
}

function nap(ms) {
  return new Promise(res => {
    const t0 = performance.now();
    (function chk() {
      if (!playing || performance.now() - t0 >= ms) res();
      else requestAnimationFrame(chk);
    })();
  });
}

function setCurrent(id) {
  if (nodeEls[id]) {
    nodeEls[id].classList.add('current');
  }
}

function markVisited(id) {
  visited.push(id);
  const g = nodeEls[id];
  if (g) {
    g.classList.add('visited');
    g.classList.remove('current');
    g.querySelector('.badge-t').textContent = visited.length;
  }
  addChip(id);
  updateCounts();
}

function pulseEdge(parentId, side) {
  const l = edgeEls[parentId + '-' + side];
  if (!l) return;
  l.classList.add('active');
  setTimeout(() => l.classList.remove('active'), Math.min(500, delay()));
}

function flashGhost(parentId, side) {
  const g = ghostEls[parentId + '-' + side];
  if (!g) return;
  g.classList.add('flash');
  setTimeout(() => g.classList.remove('flash'), Math.min(500, delay()));
}

/* ---------- one event ---------- */

async function runEvent(ev) {
  const d = delay();
  highlightLine(ev.line);

  if (ev.type === 'call') {
    const p = nodePos(ev.node);
    await moveCursorTo(p.x, p.y, d * 0.5);
    stackIds.push(ev.node);
    renderStack();
    setCurrent(ev.node);
    setMsg(`呼叫 ${MODES[mode].fn}(${tree.nodes.get(ev.node).value}) — 進入這個節點`, 'info');
    await nap(d * 0.5);

  } else if (ev.type === 'recur') {
    pulseEdge(ev.node, ev.side);
    setMsg(`進入${ev.side === 'left' ? '左' : '右'}子樹（${tree.nodes.get(ev.node).value} 的 ${ev.side} 孩子）`, 'info');
    await nap(d * 0.35);

  } else if (ev.type === 'null') {
    setMsg(`遇到 null 空分支 → 立刻回傳（什麼都不記錄）`, 'warn');
    flashGhost(ev.parent, ev.side);
    const g = CORE.ghostPos(tree.nodes.get(ev.parent), ev.side);
    await moveCursorTo(g.x, g.y, d * 0.4);
    await nap(d * 0.3);
    const p = nodePos(ev.parent);
    await moveCursorTo(p.x, p.y, d * 0.4);

  } else if (ev.type === 'visit') {
    markVisited(ev.node);
    setMsg(`拜訪 ${tree.nodes.get(ev.node).value}：記錄到輸出（第 ${visited.length} 個）`, 'ok');
    await nap(d * 0.6);

  } else if (ev.type === 'return') {
    stackIds.pop();
    renderStack();
    setMsg(`${tree.nodes.get(ev.node).value} 處理完毕 → 回傳給父節點`, 'dim');
    const parent = tree.nodes.get(ev.node).parent;
    if (parent != null) {
      const p = nodePos(parent);
      await moveCursorTo(p.x, p.y, d * 0.4);
    }
  }
}

/* ---------- play / step / reset ---------- */

async function play() {
  if (tree.root == null) { setMsg('樹是空的：請輸入節點。', 'warn'); return; }
  if (evIndex >= events.length) resetAnim();
  playing = true;
  updatePlayBtn();
  while (playing && evIndex < events.length) {
    const ev = events[evIndex++];
    await runEvent(ev);
    updateProgress();
  }
  if (playing) {
    playing = false;
    updatePlayBtn();
    const seq = visited.map(id => tree.nodes.get(id).value).join(' → ');
    setMsg(`完成！${MODES[mode].label}：${seq}（共 ${visited.length} 個節點）`, 'ok');
  }
}

async function step() {
  if (tree.root == null) return;
  if (evIndex >= events.length) { setMsg('已走完全部步驟。', 'ok'); return; }
  playing = true;
  const ev = events[evIndex++];
  await runEvent(ev);
  playing = false;
  updatePlayBtn();
  updateProgress();
  if (evIndex >= events.length) {
    const seq = visited.map(id => tree.nodes.get(id).value).join(' → ');
    setMsg(`完成！${MODES[mode].label}：${seq}`, 'ok');
  }
}

function resetAnim() {
  playing = false;
  evIndex = 0;
  visited = [];
  stackIds = [];
  for (const id in nodeEls) {
    const g = nodeEls[id];
    g.classList.remove('visited', 'current');
    g.querySelector('.badge-t').textContent = '';
  }
  if (trailG) trailG.innerHTML = '';
  el.out.innerHTML = '';
  renderStack();
  updateProgress();
  updateCounts();
  updatePlayBtn();
  if (tree.root != null) {
    const p = nodePos(tree.root);
    cursor = { x: p.x, y: p.y };
    if (cursorG) cursorG.setAttribute('transform', `translate(${p.x},${p.y})`);
    setCurrent(tree.root);
  }
  setMsg(`準備好。按「播放」或「單步」開始「${MODES[mode].label}」。`, 'info');
}

function setMode(m) {
  mode = m;
  events = CORE.buildEvents(tree, m);
  renderCode();
  renderCompare();
  el.modeRule.innerHTML = `<b>${MODES[m].rule}</b><br>${MODES[m].hint}`;
  resetAnim();
}

function loadTree(tokens, label) {
  tree = CORE.buildTree(tokens);
  el.treeLabel.textContent = `目前樹：${label}（${tree.nodes.size} 節點）`;
  el.treeInput.value = tokens.join(' ');
  renderTree();
  renderCompare();
  events = CORE.buildEvents(tree, mode);
  resetAnim();
}

/* ---------- wiring ---------- */

document.querySelectorAll('input[name=mode]').forEach(r =>
  r.addEventListener('change', () => setMode(r.value)));

el.play.addEventListener('click', () => {
  if (playing) { playing = false; updatePlayBtn(); setMsg('已暫停於當前步驟。', 'info'); }
  else play();
});

el.step.addEventListener('click', step);
el.reset.addEventListener('click', () => { resetAnim(); });

el.speed.addEventListener('input', () => {
  speed = parseFloat(el.speed.value);
  el.speedLabel.textContent = speed.toFixed(1) + '×';
});

document.querySelectorAll('[data-preset]').forEach(b =>
  b.addEventListener('click', () => {
    const p = PRESETS[b.dataset.preset];
    loadTree(p.tokens.slice(), p.label);
  }));

el.treeInput.addEventListener('keydown', e => { if (e.key === 'Enter') el.load?.click(); });

document.getElementById('load').addEventListener('click', () => {
  const tokens = el.treeInput.value.split(/[,\s]+/).filter(s => s.length);
  loadTree(tokens, '自訂樹');
});

document.addEventListener('keydown', e => {
  if (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA') return;
  if (e.code === 'Space') { e.preventDefault(); el.play.click(); }
  else if (e.code === 'ArrowRight') { e.preventDefault(); el.step.click(); }
  else if (e.key.toLowerCase() === 'r') { resetAnim(); }
});

/* ---------- init ---------- */

document.querySelector('input[name=mode][value=pre]').checked = true;
el.modeRule.innerHTML = `<b>${MODES[mode].rule}</b><br>${MODES[mode].hint}`;
renderCode();
loadTree(PRESETS.balanced.tokens.slice(), PRESETS.balanced.label);
