// The engine: rounds, feedback, rising difficulty, sound, recorded speech, Kotten's moods, reward and
// progress kept on the device. Built on Skolappar's "grund" starter; extended with three kinds of play
// (shadow, change, odd) and drag-or-tap. The content is in tasks.js.
import { APP, SAY, ACTIVITIES, CELLS, makeRound } from './tasks.js';

const $ = (id) => document.getElementById(id);
const screens = ['start', 'task', 'done'];
const show = (name) => {
  screens.forEach((s) => { $(s).hidden = s !== name; });
  $('home').hidden = name === 'start';
  $('progress').hidden = name === 'start';
};
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const calm = matchMedia('(prefers-reduced-motion: reduce)');

// ---- progress, on this device only (no account, nothing leaves the device) ----
const store = {
  read() {
    try { return JSON.parse(localStorage.getItem(APP.storageKey)) || {}; } catch { return {}; }
  },
  write(patch) {
    try { localStorage.setItem(APP.storageKey, JSON.stringify({ ...this.read(), ...patch })); } catch { /* private mode: play without saving */ }
  },
};

// ---- what the maker learns: anonymous counts through skolappar's snippet (kotten.js), if it is loaded ----
const report = (name, value) => window.skolappar?.event(name, value);

// ---- the revision: from skolappar:version and skolappar:updated in <head>, shown on the start screen ----
(() => {
  const meta = (name) => document.querySelector(`meta[name="skolappar:${name}"]`)?.content?.trim();
  const at = $('version');
  if (at && meta('version')) at.textContent = `Version ${meta('version')}${meta('updated') ? ` · uppdaterad ${meta('updated')}` : ''}`;
})();

// ---- sound effects: made in the browser, so there are no files to load or license ----
let soundOn = store.read().sound !== false;
let audio;
function tone(notes, type = 'sine') {
  if (!soundOn) return;
  try {
    audio ||= new (window.AudioContext || window.webkitAudioContext)();
    let at = audio.currentTime;
    for (const [hz, seconds] of notes) {
      const osc = audio.createOscillator();
      const gain = audio.createGain();
      osc.type = type;
      osc.frequency.value = hz;
      gain.gain.setValueAtTime(0.12, at);
      gain.gain.exponentialRampToValueAtTime(0.001, at + seconds);
      osc.connect(gain).connect(audio.destination);
      osc.start(at);
      osc.stop(at + seconds);
      at += seconds * 0.8;
    }
  } catch { /* no sound on this device: the app works without it */ }
}
const sounds = {
  pop: () => tone([[520, 0.08], [780, 0.12]]),
  right: () => tone([[660, 0.1], [880, 0.1], [1175, 0.2]]),
  wrong: () => tone([[260, 0.18]]),
  swish: () => tone([[900, 0.06], [700, 0.06], [500, 0.06], [350, 0.1]], 'triangle'),
  magic: () => tone([[1047, 0.07], [1319, 0.07], [1568, 0.07], [2093, 0.15]], 'triangle'),
  done: () => tone([[523, 0.12], [659, 0.12], [784, 0.12], [1047, 0.3]]),
};
function paintSound() {
  $('sound').textContent = soundOn ? '🔊' : '🔇';
  $('sound').setAttribute('aria-pressed', String(soundOn));
  $('sound').setAttribute('aria-label', soundOn ? 'Ljud på' : 'Ljud av');
}

// ---- speech: recorded lines (ljud/<id>.mp3), the same voice on every device and offline too. No browser
// speech, not even as a fallback: without the file the line is simply not heard – Kotten's bubble shows it. ----
let playing = null;
let stopPlaying = null;
let current = 'hej';
function speak(id) {
  if (stopPlaying) stopPlaying();
  return new Promise((resolve) => {
    if (!soundOn || !id) { resolve(); return; }
    const line = new Audio(`ljud/${id}.mp3`);
    playing = line;
    const end = () => {
      if (playing === line) { playing = null; stopPlaying = null; }
      resolve();
    };
    stopPlaying = () => { line.pause(); end(); };
    line.addEventListener('ended', end);
    line.addEventListener('error', end);
    line.play().catch(end);
  });
}
// Kotten says a line: the bubble shows it (for the adult), the recording plays (for the child)
function say(id, mood) {
  current = id;
  $('prompt').textContent = SAY[id] || '';
  if (mood) setMood(mood);
  return speak(id);
}
// wait for a line, but never longer than `ms` (a line that cannot play must not stop the game)
const sayAndWait = (id, mood, ms = 6000) => Promise.race([say(id, mood), wait(ms)]);
function setMood(mood) {
  const k = $('kotten');
  k.src = `kotten/${mood}.svg`;
  k.classList.remove('hop');
  void k.offsetWidth;
  if (mood === 'godkand' || mood === 'gillar' || mood === 'jublar') k.classList.add('hop');
}

// ---- levels, one per activity ----
const levels = { ...(store.read().levels || {}) };
const levelOf = (activity) => Math.min(levels[activity] || 1, APP.maxLevel);
// for the snippet: one number per activity and level (skuggor 1–3, vad har ändrats 4–6, passar inte 7–9)
const levelCode = (activity) => ACTIVITIES.findIndex((a) => a.id === activity) * APP.maxLevel + levelOf(activity);

// ---- today, for the adult: rounds played per activity, on this device ----
const today = () => new Date().toLocaleDateString('sv-SE');
function countRound(activity) {
  const t = store.read().today || {};
  const day = t.day === today() ? t : { day: today(), rounds: {} };
  day.rounds[activity] = (day.rounds[activity] || 0) + 1;
  store.write({ today: day });
}
function paintToday() {
  const t = store.read().today;
  const el = $('today');
  if (!t || t.day !== today() || !Object.keys(t.rounds).length) {
    el.textContent = 'I dag: inga omgångar än på den här enheten.';
    return;
  }
  const parts = ACTIVITIES.filter((a) => t.rounds[a.id]).map((a) => `${a.label} ${t.rounds[a.id]} ${t.rounds[a.id] === 1 ? 'omgång' : 'omgångar'} (${a.trains})`);
  const total = Object.values(t.rounds).reduce((s, n) => s + n, 0);
  el.textContent = `I dag: ${total} ${total === 1 ? 'omgång' : 'omgångar'} – ${parts.join(', ')}.`;
}

// ---- a round ----
let round; // { activity, tasks, index, firstTry, streak }
let task; // the task on the screen; task.tries counts wrong tries, task.shown when Kotten showed the answer
let busy = false;
let token = 0; // a new task or going home makes older timers harmless

function paintProgress() {
  const bar = $('progress');
  bar.replaceChildren();
  for (let i = 0; i < APP.roundLength; i++) {
    const pip = document.createElement('span');
    pip.className = i < round.index ? 'pip done' : i === round.index ? 'pip now' : 'pip';
    bar.append(pip);
  }
  bar.setAttribute('aria-valuenow', String(round.index));
  bar.setAttribute('aria-valuemax', String(APP.roundLength));
}

function start(activity) {
  round = { activity, tasks: makeRound(activity, levelOf(activity)), index: 0, firstTry: 0, streak: 0 };
  show('task');
  report('round_start');
  report('level', levelCode(activity));
  nextTask();
}

function nextTask() {
  busy = false;
  token += 1;
  task = round.tasks[round.index];
  task.tries = 0;
  paintProgress();
  const stage = $('stage');
  stage.replaceChildren();
  stage.className = `stage ${task.type}`;
  stage.dataset.n = String(round.index);
  ({ shadow: renderShadow, change: renderChange, odd: renderOdd })[task.type](stage);
}

// a wrong try: a gentle sound, the thing wiggles, Kotten looks encouraging. The caller says the hint or shows.
function wrong(el) {
  task.tries += 1;
  report('hint');
  sounds.wrong();
  setMood('forsok');
  if (el) {
    el.classList.remove('wiggle');
    void el.offsetWidth; // restart the animation
    el.classList.add('wiggle');
  }
}

// Kotten shows the answer (after two tries), then the next task
async function showAnswer(reveal) {
  busy = true;
  task.shown = true;
  const mine = token;
  reveal();
  await sayAndWait('visa', 'granskar', 5000);
  await wait(soundOn ? 600 : 2200);
  if (mine === token) solved();
}

// sparkles where something went right
function sparkle(el) {
  if (calm.matches || !el) return;
  const r = el.getBoundingClientRect();
  const box = document.createElement('div');
  box.className = 'sparkle';
  box.setAttribute('aria-hidden', 'true');
  box.style.left = `${r.left + r.width / 2}px`;
  box.style.top = `${r.top + r.height / 2}px`;
  ['✨', '⭐', '✨', '🌟', '✨', '⭐'].forEach((s, i, all) => {
    const span = document.createElement('span');
    const angle = (i / all.length) * Math.PI * 2;
    span.textContent = s;
    span.style.setProperty('--dx', `${Math.cos(angle) * Math.max(60, r.width * 0.55)}px`);
    span.style.setProperty('--dy', `${Math.sin(angle) * Math.max(60, r.height * 0.55)}px`);
    box.append(span);
  });
  document.body.append(box);
  setTimeout(() => box.remove(), 1000);
}

let praise = 0;
async function solved(line) {
  busy = true;
  const mine = token;
  const firstTry = task.tries === 0 && !task.shown;
  if (firstTry) { round.firstTry += 1; round.streak += 1; } else round.streak = 0;
  const { activity } = round;
  // difficulty: up after three right on the first try in a row, down when Kotten had to show the answer
  if (round.streak >= 3 && levelOf(activity) < APP.maxLevel) {
    levels[activity] = levelOf(activity) + 1;
    round.streak = 0;
    report('level', levelCode(activity));
  } else if (task.shown && levelOf(activity) > 1) levels[activity] = levelOf(activity) - 1;
  store.write({ levels });
  round.index += 1;
  paintProgress();
  if (!task.shown) {
    sounds.right();
    praise = (praise % 5) + 1;
    await Promise.all([sayAndWait(line || `ratt-${praise}`, praise % 2 ? 'godkand' : 'gillar', 3500), wait(1200)]);
  }
  await wait(300);
  if (mine !== token) return;
  if (round.index >= APP.roundLength) finish(); else nextTask();
}

function starCount(n) { return n >= APP.roundLength ? 3 : n >= APP.roundLength * 0.6 ? 2 : 1; }
const starText = (got) => '★'.repeat(got) + '☆'.repeat(3 - got);

let cheers = 0;
function finish() {
  const got = starCount(round.firstTry);
  const best = store.read().best || {};
  best[round.activity] = Math.max(best[round.activity] || 0, got);
  store.write({ best, levels });
  countRound(round.activity);
  report('round_done', Math.round((round.firstTry / APP.roundLength) * 100));
  $('result').innerHTML = `<span class="big-stars" aria-hidden="true">${starText(got)}</span><span class="small">${round.firstTry} av ${APP.roundLength} på första försöket</span>`;
  const reward = $('reward');
  reward.replaceChildren();
  ['⭐', '🔍', '✨', '🌟', '🎈', '⭐', '✨', '👀'].forEach((symbol, i, all) => {
    const span = document.createElement('span');
    const angle = (i / all.length) * Math.PI * 2;
    span.textContent = symbol;
    span.style.setProperty('--dx', `${Math.cos(angle) * 4.2}em`);
    span.style.setProperty('--dy', `${Math.sin(angle) * 3.4}em`);
    reward.append(span);
  });
  show('done');
  sounds.done();
  cheers += 1;
  current = cheers % 2 ? 'klar' : 'klar-2';
  const line = current;
  setTimeout(() => { if (!$('done').hidden) speak(line); }, 500);
}

// ---- pictures ----
function picture(item, cls = 'thing') {
  const img = document.createElement('img');
  img.src = item.img;
  img.alt = item.alt;
  img.className = cls;
  img.draggable = false;
  if (item.hue) img.style.filter = `hue-rotate(${item.hue}deg) saturate(1.2)`;
  return img;
}
function tick(el) {
  el.querySelector('.tick')?.remove();
  const mark = document.createElement('span');
  mark.className = 'tick';
  mark.textContent = '✓';
  mark.setAttribute('aria-hidden', 'true');
  el.append(mark);
}

// ---- drag OR tap: pointer events, so a finger, a pen and a mouse all work. A short press is a tap. ----
function dragOrTap(el, { onTap, onDrop, targets }) {
  el.addEventListener('click', (e) => { if (e.detail === 0 && !busy && !el.dataset.done) onTap(); }); // keyboard
  el.addEventListener('pointerdown', (e) => {
    if (busy || el.dataset.done || e.button > 0) return;
    e.preventDefault();
    const sx = e.clientX;
    const sy = e.clientY;
    let dragging = false;
    let over = null;
    try { el.setPointerCapture(e.pointerId); } catch { /* fine */ }
    const under = (x, y) => targets().find((t) => {
      const r = t.getBoundingClientRect();
      return x >= r.left - 12 && x <= r.right + 12 && y >= r.top - 12 && y <= r.bottom + 12;
    }) || null;
    const move = (ev) => {
      const dx = ev.clientX - sx;
      const dy = ev.clientY - sy;
      if (!dragging && Math.hypot(dx, dy) > 12) { dragging = true; el.classList.add('dragging'); }
      if (!dragging) return;
      el.style.transform = `translate(${dx}px, ${dy}px) scale(0.8)`;
      const now = under(ev.clientX, ev.clientY);
      if (now !== over) { over?.classList.remove('over'); now?.classList.add('over'); over = now; }
    };
    const end = (ev, cancelled) => {
      el.removeEventListener('pointermove', move);
      el.removeEventListener('pointerup', up);
      el.removeEventListener('pointercancel', cancel);
      over?.classList.remove('over');
      el.classList.remove('dragging');
      if (!dragging) { el.style.transform = ''; if (!cancelled && !busy) onTap(); return; }
      const target = cancelled ? null : under(ev.clientX, ev.clientY);
      const ok = target && !busy ? onDrop(target) : false;
      if (!ok) {
        el.style.transform = '';
        el.classList.add('back');
        setTimeout(() => el.classList.remove('back'), 300);
      }
    };
    const up = (ev) => end(ev, false);
    const cancel = (ev) => end(ev, true);
    el.addEventListener('pointermove', move);
    el.addEventListener('pointerup', up);
    el.addEventListener('pointercancel', cancel);
  });
}

// move `el` (with a transition) so that its centre is over `to`'s centre
function flyTo(el, to) {
  const a = el.getBoundingClientRect();
  const b = to.getBoundingClientRect();
  const s = Math.min(b.width / a.width, b.height / a.height, 1);
  el.classList.add('fly');
  el.style.transform = `translate(${b.left + b.width / 2 - (a.left + a.width / 2) + (parseFloat(el.dataset.dx) || 0)}px, ${b.top + b.height / 2 - (a.top + a.height / 2)}px) scale(${s})`;
}

// ---- shadow: drag the picture to its shadow ----
function renderShadow(stage) {
  const top = document.createElement('div');
  top.className = 'source';
  const card = document.createElement('button');
  card.type = 'button';
  card.className = 'item source-item';
  card.setAttribute('aria-label', `${task.item.alt} – dra den till rätt skugga`);
  card.append(picture(task.item));
  top.append(card);
  const row = document.createElement('div');
  row.className = `shadows n${task.shadows.length}`;
  const shadowEls = task.shadows.map((s, i) => {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'shade';
    b.dataset.i = String(i);
    b.setAttribute('aria-label', `Skugga ${i + 1}`);
    const sh = picture({ ...s, alt: '' }, 'thing silhouette');
    const full = picture({ ...s, alt: '' }, 'thing filled-pic');
    b.append(sh, full);
    b.addEventListener('click', () => { if (!busy) tryShadow(i, card, shadowEls); });
    row.append(b);
    return b;
  });
  dragOrTap(card, {
    targets: () => shadowEls,
    onTap: () => {
      // a tap on the picture: it hops and Kotten says the line again
      card.classList.remove('hop'); void card.offsetWidth; card.classList.add('hop');
      sounds.pop();
      say(task.say, 'vantar');
    },
    onDrop: (shade) => tryShadow(Number(shade.dataset.i), card, shadowEls),
  });
  stage.append(top, row);
  say(task.say, 'vantar');
}
function tryShadow(i, card, shadowEls) {
  if (i === task.answer) {
    busy = true;
    flyTo(card, shadowEls[i]);
    setTimeout(() => {
      card.classList.add('gone');
      shadowEls[i].classList.add('filled');
      tick(shadowEls[i]);
      sparkle(shadowEls[i]);
    }, calm.matches ? 0 : 320);
    solved();
    return true;
  }
  wrong(shadowEls[i]);
  if (task.tries >= 2) {
    showAnswer(() => {
      const right = shadowEls[task.answer];
      right.classList.add('shown');
      flyTo(card, right);
      setTimeout(() => { card.classList.add('gone'); right.classList.add('filled'); tick(right); }, calm.matches ? 0 : 320);
    });
  } else say(task.hint, 'forsok');
  return false;
}

// ---- change: look, Kotten pulls the curtain, one thing changes, tap where ----
function renderChange(stage) {
  const board = document.createElement('div');
  board.className = 'board';
  const shelf = document.createElement('div');
  shelf.className = 'shelf';
  const cellEls = [];
  for (let c = 0; c < CELLS; c++) {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'spot';
    b.dataset.c = String(c);
    b.disabled = true;
    b.addEventListener('click', () => onSpot(c, b));
    shelf.append(b);
    cellEls.push(b);
  }
  const curtain = document.createElement('div');
  curtain.className = 'curtain';
  curtain.setAttribute('aria-hidden', 'true');
  const peek = document.createElement('img');
  peek.src = 'kotten/sover.svg';
  peek.alt = '';
  peek.className = 'curtain-kotten';
  curtain.append(peek);
  board.append(shelf, curtain);
  const ready = document.createElement('button');
  ready.type = 'button';
  ready.className = 'ready';
  ready.setAttribute('aria-label', 'Jag har tittat – dra för gardinen');
  ready.innerHTML = '<span aria-hidden="true">👀</span>';
  stage.append(board, ready);
  task.cellEls = cellEls;
  task.board = board;
  fillShelf(task.cells);
  say('titta', 'granskar');
  ready.addEventListener('click', async () => {
    if (busy) return;
    busy = true;
    const mine = token;
    ready.classList.add('used');
    ready.disabled = true;
    sounds.swish();
    board.classList.add('covered');
    await wait(calm.matches ? 200 : 600);
    if (mine !== token) return;
    const said = sayAndWait('blunda', 'sover', 3500);
    await Promise.all([said, wait(1800)]);
    if (mine !== token) return;
    fillShelf(task.after);
    sounds.magic();
    board.classList.remove('covered');
    await wait(calm.matches ? 100 : 500);
    if (mine !== token) return;
    ready.hidden = true;
    for (const b of cellEls) b.disabled = false;
    busy = false;
    say(task.say, 'vantar');
  });
}
function fillShelf(cells) {
  task.cellEls.forEach((b, c) => {
    b.replaceChildren();
    const item = cells[c];
    b.classList.toggle('empty', !item);
    b.setAttribute('aria-label', item ? item.alt : 'tom plats');
    if (item) b.append(picture(item));
  });
}
function onSpot(c, b) {
  if (busy) return;
  if (task.answer.includes(c)) {
    busy = true;
    for (const el of task.cellEls) el.disabled = true;
    fixChange(true);
    sparkle(b);
    solved();
    return;
  }
  wrong(b);
  if (task.tries >= 2) {
    for (const el of task.cellEls) el.disabled = true;
    showAnswer(() => fixChange(false));
  } else say(task.hint, 'forsok');
}
// Kotten puts it back as it was: the gone thing pops back, the colour turns back, the moved thing goes home
function fixChange(byChild) {
  const { kind, cellEls, cells } = task;
  const at = task.answer[kind === 'flytt' ? 1 : 0];
  const spot = cellEls[at];
  spot.classList.add(byChild ? 'chosen' : 'shown');
  if (kind === 'flytt') cellEls[task.answer[0]].classList.add(byChild ? 'chosen' : 'shown');
  setTimeout(() => {
    fillShelf(cells);
    const back = cellEls[at].querySelector('.thing');
    back?.classList.add('placed');
    tick(cellEls[at]);
  }, calm.matches ? 0 : 450);
}

// ---- odd: which one does not belong? ----
function renderOdd(stage) {
  const row = document.createElement('div');
  row.className = `odds n${task.items.length}`;
  task.items.forEach((item, i) => {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'item odd-item';
    b.setAttribute('aria-label', item.alt);
    b.append(picture(item));
    b.addEventListener('click', () => onOdd(b, i));
    row.append(b);
  });
  stage.append(row);
  say(task.say, 'vantar');
}
function onOdd(b, i) {
  if (busy) return;
  const all = [...$('stage').querySelectorAll('.odd-item')];
  if (i === task.answer) {
    b.classList.add('chosen', 'jump');
    tick(b);
    all.forEach((el, k) => { if (k !== i) el.classList.add('together'); });
    sparkle(b);
    solved(task.why);
    return;
  }
  wrong(b);
  if (task.tries >= 2) {
    showAnswer(() => {
      all[task.answer].classList.add('shown');
      tick(all[task.answer]);
      all.forEach((el, k) => { if (k !== task.answer) el.classList.add('together'); });
    });
  } else say(task.hint, 'forsok');
}

// ---- the start screen: three pictures ----
function cardPicture(id) {
  const pic = document.createElement('span');
  pic.className = `pic pic-${id}`;
  const add = (name, cls = 'thing', hue) => pic.append(picture({ img: `bilder/${name}.svg`, alt: '', hue }, cls));
  if (id === 'skugga') { add('katt'); add('katt', 'thing silhouette'); }
  if (id === 'andrat') {
    const mini = document.createElement('span');
    mini.className = 'mini-shelf';
    for (const n of ['boll', 'nalle', 'apple']) mini.append(picture({ img: `bilder/${n}.svg`, alt: '' }, 'thing'));
    const c = document.createElement('span');
    c.className = 'mini-curtain';
    pic.append(mini, c);
  }
  if (id === 'udda') { add('shape-circle'); add('shape-circle'); add('shape-triangle'); }
  return pic;
}
function paintMenu() {
  const menu = $('menu');
  menu.replaceChildren();
  const best = store.read().best || {};
  for (const a of ACTIVITIES) {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'card';
    b.dataset.activity = a.id;
    b.setAttribute('aria-label', a.label);
    const label = document.createElement('span');
    label.className = 'label';
    label.textContent = a.label;
    const stars = document.createElement('span');
    stars.className = 'card-stars';
    stars.setAttribute('aria-hidden', 'true');
    stars.textContent = best[a.id] ? starText(best[a.id]) : '';
    b.append(cardPicture(a.id), label, stars);
    b.addEventListener('click', () => start(a.id));
    menu.append(b);
  }
  paintToday();
}

function home() {
  if (stopPlaying) stopPlaying();
  busy = false;
  token += 1;
  current = 'hej';
  paintMenu();
  show('start');
}

// ---- wiring ----
paintSound();
paintMenu();
show('start');
$('hello').addEventListener('click', () => { current = 'hej'; speak('hej'); });
$('home').addEventListener('click', home);
$('back').addEventListener('click', home);
$('again').addEventListener('click', () => start(round.activity));
$('speak').addEventListener('click', () => {
  if (!$('task').hidden && task) say(current, null);
  else speak(current);
});
$('sound').addEventListener('click', () => {
  soundOn = !soundOn;
  store.write({ sound: soundOn });
  if (!soundOn && stopPlaying) stopPlaying();
  if (!soundOn) report('sound_off');
  paintSound();
});
