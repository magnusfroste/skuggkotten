// THE CONTENT OF THE APP: what the child looks at. app.js is the engine that shows it.
//
// makeRound(activity, level) returns the tasks of one round (APP.roundLength of them). A task is one of:
//   shadow  drag the picture to its shadow (or tap the shadow)
//           { type, say, hint, item: pic, shadows: [pic, …], answer: index }
//   change  look at a little shelf, Kotten pulls the curtain, one thing changes – tap where
//           { type, kind: 'borta'|'farg'|'flytt', say, hint, cells: [pic|null] × 6, after: [pic|null] × 6,
//             answer: [cell, …] }   a pic in `after` may carry `hue` (its new colour)
//   odd     which one does not belong? (shape, colour or kind of thing)
//           { type, say, hint, why, items: [pic, …], answer: index }
// `say`, `hint` and `why` are ids of recorded lines (ljud/<id>.mp3); SAY has their text for the screen.
// A pic is { id, img, alt, hue? } – `hue` turns its colour (CSS hue-rotate, degrees).
//
// Levels 1–3 per activity: up after three right on the first try in a row, down when Kotten had to show.

export const APP = {
  title: 'Skuggor och skillnader med Kotten',
  storageKey: 'skuggkotten', // progress on this device only
  roundLength: 5,
  maxLevel: 3,
};

// The text of every recorded line (the same as ljud/lines.json): shown in Kotten's speech bubble for the adult
export const SAY = {
  hej: 'Hej! Jag är Kotten. Vill du leka med mig? Tryck på en bild.',
  'ratt-1': 'Ja! Precis!',
  'ratt-2': 'Bra tittat!',
  'ratt-3': 'Snyggt! Du har skarpa ögon.',
  'ratt-4': 'Ja, där var den!',
  'ratt-5': 'Oj, vad du tittar noga!',
  visa: 'Titta, här är det. Nu tar vi nästa.',
  klar: 'Hurra! Du klarade hela omgången! Vill du spela en gång till?',
  'klar-2': 'Jippi! Vilken detektiv du är! En gång till?',
  'skugga-1': 'Vems skugga är det? Dra bilden till rätt skugga.',
  'skugga-2': 'Var är skuggan? Dra bilden till skuggan som har samma form.',
  'skugga-3': 'Titta noga. Skuggorna är lika varandra. Vilken skugga passar?',
  'hint-skugga': 'Nästan! Titta på formen. Har skuggan samma form som bilden?',
  titta: 'Titta noga på sakerna och kom ihåg dem. Tryck på ögonen när du är klar.',
  blunda: 'Blunda! Nu trollar Kotten.',
  borta: 'En sak har försvunnit! Tryck där den var.',
  farg: 'En sak har bytt färg! Tryck på den.',
  flytt: 'En sak har flyttat sig! Tryck på den.',
  'hint-borta': 'Nästan! Vilken plats är tom nu? Där stod något förut.',
  'hint-farg': 'Nästan! Vilken sak ser annorlunda ut? Titta på färgerna.',
  'hint-flytt': 'Nästan! Vilken sak står på ett nytt ställe?',
  udda: 'Vilken passar inte ihop med de andra? Tryck på den.',
  'hint-form': 'Nästan! Titta på formerna. Vilken har en annan form?',
  'hint-fargen': 'Nästan! Titta på färgerna. Vilken har en annan färg?',
  'hint-djur': 'Nästan! Tre av dem är djur. Vilken är inte ett djur?',
  'hint-frukt': 'Nästan! Tre av dem är frukter. Vilken är inte en frukt?',
  'hint-klader': 'Nästan! Tre av dem är kläder. Vilken kan man inte ha på sig?',
  'hint-fordon': 'Nästan! Med tre av dem kan man åka. Vilken kan man inte åka med?',
  'varfor-form': 'Ja! Den har en annan form.',
  'varfor-farg': 'Ja! Den har en annan färg.',
  'varfor-djur': 'Ja! Den är inte ett djur.',
  'varfor-frukt': 'Ja! Den är inte en frukt.',
  'varfor-klader': 'Ja! Den kan man inte ha på sig.',
  'varfor-fordon': 'Ja! Den kan man inte åka med.',
};

// The three activities on the start screen (the label is for the adult; the child sees the picture)
export const ACTIVITIES = [
  { id: 'skugga', label: 'Skuggor', trains: 'former' },
  { id: 'andrat', label: 'Vad har ändrats?', trains: 'minne och läge' },
  { id: 'udda', label: 'Vilken passar inte?', trains: 'likt och olikt' },
];

// ---- the pictures (bilder/<id>.svg) and their names for a screen reader ----
const NAMES = {
  apple: 'ett äpple', banan: 'en banan', bat: 'en båt', bil: 'en bil', cykel: 'en cykel', elefant: 'en elefant',
  hatt: 'en hatt', hus: 'ett hus', katt: 'en katt', ko: 'en ko', krokodil: 'en krokodil', mossa: 'en mössa',
  mus: 'en mus', nyckel: 'en nyckel', paraply: 'ett paraply', sko: 'en sko', soffa: 'en soffa', sol: 'en sol',
  stol: 'en stol', strumpa: 'en strumpa', trumma: 'en trumma', boll: 'en boll', hjalm: 'en hjälm',
  kastrull: 'en kastrull', nalle: 'en nalle', krona: 'en krona', pall: 'en pall', dricka: 'ett glas',
  fjaril: 'en fjäril', snogubbe: 'en snögubbe', glasflaska: 'en flaska', kikare: 'en kikare', kotte: 'en kotte',
  sten: 'en sten', burk: 'en burk', mjolkpaket: 'ett mjölkpaket', plastflaska: 'en flaska med pump',
  glasburk: 'en glasburk', cone: 'en kotte', paron: 'ett päron', apelsin: 'en apelsin', druvor: 'vindruvor',
  jordgubbe: 'en jordgubbe', vante: 'en vante', troja: 'en tröja', buss: 'en buss', hund: 'en hund', fisk: 'en fisk',
  'ball-red': 'en röd boll', 'ball-blue': 'en blå boll', 'ball-yellow': 'en gul boll',
  'shape-circle': 'en cirkel', 'shape-square': 'en kvadrat', 'shape-triangle': 'en triangel',
};
// the pictures that are in bilder/ (a drawing that did not come out well is simply left out here)
export const HAVE = new Set(Object.keys(NAMES));
const pic = (id, hue) => ({ id, img: `bilder/${id}.svg`, alt: NAMES[id], ...(hue ? { hue } : {}) });

const random = (n) => Math.floor(Math.random() * n);
const shuffle = (list) => list.map((v) => [Math.random(), v]).sort((a, b) => a[0] - b[0]).map(([, v]) => v);
const pickN = (list, n) => shuffle(list).slice(0, n);
const only = (ids) => ids.filter((id) => HAVE.has(id));

// ---- shadows ----
// clear outlines that never look alike
const SHAPES = only(['apple', 'banan', 'bil', 'cykel', 'elefant', 'hatt', 'hus', 'katt', 'ko', 'krokodil', 'mossa',
  'mus', 'nyckel', 'paraply', 'sko', 'stol', 'strumpa', 'trumma', 'nalle', 'krona', 'fjaril', 'snogubbe',
  'glasflaska', 'kikare', 'sol', 'soffa', 'bat', 'paron', 'vante', 'fisk', 'hund', 'buss', 'druvor']);
// shapes that are alike: level 3 asks to tell them apart
const ALIKE = [
  ['katt', 'ko', 'mus', 'elefant', 'nalle', 'hund'],
  ['glasflaska', 'plastflaska', 'glasburk', 'burk', 'dricka', 'mjolkpaket'],
  ['apple', 'boll', 'sten', 'kotte', 'paron', 'apelsin'],
  ['hatt', 'mossa', 'hjalm', 'krona'],
  ['stol', 'pall', 'soffa', 'kastrull'],
].map(only).filter((g) => g.length >= 4);

function shadowTask(level, used) {
  let options;
  if (level >= 3) {
    const group = ALIKE[random(ALIKE.length)];
    options = pickN(group.filter((id) => !used.has(id)).length >= 4 ? group.filter((id) => !used.has(id)) : group, 4);
  } else {
    options = pickN(SHAPES.filter((id) => !used.has(id)), level === 1 ? 2 : 3);
  }
  const answer = random(options.length);
  used.add(options[answer]);
  return {
    type: 'shadow',
    say: level >= 3 ? 'skugga-3' : level === 2 ? 'skugga-2' : 'skugga-1',
    hint: 'hint-skugga',
    item: pic(options[answer]),
    shadows: options.map((id) => pic(id)),
    answer,
  };
}

// ---- what changed? ----
// things that sit well on a shelf; COLOURFUL can change colour and still be the same thing
const SHELF = only(['apple', 'banan', 'bil', 'boll', 'trumma', 'nalle', 'krona', 'sko', 'mossa', 'kotte', 'kikare',
  'glasflaska', 'paraply', 'hatt', 'nyckel', 'kastrull', 'paron', 'vante', 'fisk', 'druvor', 'fjaril', 'snogubbe', 'jordgubbe']);
const COLOURFUL = new Set(only(['apple', 'bil', 'boll', 'trumma', 'krona', 'sko', 'mossa', 'paraply', 'vante', 'fisk', 'fjaril']));
export const CELLS = 6;

function changeTask(level, last) {
  const count = level === 1 ? 3 : level === 2 ? 4 : 5;
  const kinds = level === 1 ? ['borta'] : level === 2 ? ['borta', 'farg'] : ['borta', 'farg', 'flytt'];
  // a different kind of change from the last one when there is a choice: variety
  const kind = shuffle(kinds.filter((k) => k !== last.kind || kinds.length === 1))[0];
  last.kind = kind;
  let things = pickN(SHELF, count);
  if (kind === 'farg' && !things.some((id) => COLOURFUL.has(id))) things[0] = pickN([...COLOURFUL].filter((id) => !things.includes(id)), 1)[0];
  const places = pickN([...Array(CELLS).keys()], count);
  const cells = Array(CELLS).fill(null);
  things.forEach((id, k) => { cells[places[k]] = pic(id); });
  const after = cells.slice();
  let answer;
  if (kind === 'borta') {
    const at = places[random(count)];
    after[at] = null;
    answer = [at];
  } else if (kind === 'farg') {
    const can = places.filter((p) => COLOURFUL.has(cells[p].id));
    const at = can[random(can.length)];
    after[at] = { ...cells[at], hue: [120, 180, 240][random(3)] };
    answer = [at];
  } else {
    const from = places[random(count)];
    const free = [...Array(CELLS).keys()].filter((c) => !cells[c]);
    const to = free[random(free.length)];
    after[to] = cells[from];
    after[from] = null;
    answer = [to, from]; // the thing, or the place it left – both count
  }
  return { type: 'change', kind, say: kind, hint: `hint-${kind}`, cells, after, answer };
}

// ---- which one does not belong? ----
const KINDS = {
  djur: only(['katt', 'ko', 'mus', 'elefant', 'krokodil', 'hund', 'fisk', 'fjaril']),
  frukt: only(['apple', 'banan', 'paron', 'apelsin', 'druvor']),
  klader: only(['mossa', 'sko', 'strumpa', 'hatt', 'vante', 'troja']),
  fordon: only(['bil', 'cykel', 'bat', 'buss']),
};
const OTHER = only(['stol', 'nyckel', 'trumma', 'kastrull', 'sol', 'hus', 'paraply', 'kikare']);
const BALLS = ['ball-red', 'ball-blue', 'ball-yellow'];
const FORMS = ['shape-circle', 'shape-square', 'shape-triangle'];

function oddTask(level, last) {
  const n = level === 1 ? 3 : 4;
  const kinds = Object.keys(KINDS).filter((k) => KINDS[k].length >= 3);
  const options = level === 1 ? ['form', 'farg'] : level === 2 ? ['form', 'farg', 'kind'] : ['form', 'kind', 'kind'];
  const what = shuffle(options.filter((o) => o !== last.odd || o === 'kind'))[0];
  last.odd = what;
  let same;
  let odd;
  let hint;
  let why;
  if (what === 'form') {
    // the same shape, and one other; from level 3 the colours differ too – look at the shape, not the colour
    const [a, b] = pickN(FORMS, 2);
    const hues = level >= 3 ? shuffle([0, 120, 200, 300]) : Array(4).fill(level === 2 ? [0, 160, 260][random(3)] : 0);
    same = Array.from({ length: n - 1 }, (_, k) => pic(a, hues[k]));
    odd = pic(b, hues[n - 1]);
    hint = 'hint-form';
    why = 'varfor-form';
  } else if (what === 'farg') {
    if (Math.random() < 0.6) {
      const [a, b] = pickN(BALLS, 2);
      same = Array.from({ length: n - 1 }, () => pic(a));
      odd = pic(b);
    } else {
      // the same thing in another colour
      const thing = pickN(['apple', 'bil', 'mossa', 'sko', 'paraply', 'trumma'].filter((id) => HAVE.has(id)), 1)[0];
      same = Array.from({ length: n - 1 }, () => pic(thing));
      odd = pic(thing, [120, 200][random(2)]);
    }
    hint = 'hint-fargen';
    why = 'varfor-farg';
  } else {
    const kind = kinds[random(kinds.length)];
    same = pickN(KINDS[kind], n - 1).map((id) => pic(id));
    const elsewhere = [...OTHER, ...kinds.filter((k) => k !== kind).flatMap((k) => KINDS[k])];
    odd = pic(pickN(elsewhere, 1)[0]);
    hint = `hint-${kind}`;
    why = `varfor-${kind}`;
  }
  const items = shuffle([...same, odd]);
  return { type: 'odd', say: 'udda', hint, why, items, answer: items.indexOf(odd) };
}

export function makeRound(activity, level) {
  const used = new Set();
  const last = {};
  return Array.from({ length: APP.roundLength }, () => {
    if (activity === 'skugga') return shadowTask(level, used);
    if (activity === 'andrat') return changeTask(level, last);
    return oddTask(level, last);
  });
}
