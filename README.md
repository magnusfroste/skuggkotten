# Skuggor och skillnader med Kotten – titta noga

A Skolappar app for förskolan (3–5 years): visual perception with Kotten. Plain HTML, CSS and
JavaScript, no build step, no packages, no server. Built on Skolappar's "grund" starter
(`app.js` is its engine, extended with three kinds of play and drag-or-tap; the content is `tasks.js`).

## What the child does
Three pictures on the start screen, each a round of five tasks, then Kotten cheers and asks
"en gång till?":

1. **Skuggor** – a picture above, its shadow among others below (the shadows are the same SVG
   filled dark). Drag the picture to its shadow, or tap the shadow; it flies in and the shadow
   fills with colour. Level 1: two very different shadows · 2: three · 3: four shapes that are
   alike (animals, bottles and jars, round things, hats, furniture).
2. **Vad har ändrats?** – a shelf with six places. The child looks as long as it likes and taps
   the eyes; Kotten pulls a curtain ("Blunda! Nu trollar Kotten.") and one thing changes: it is
   gone, it changed colour or it moved. The child taps where. Kotten then puts it back as it was.
   Level 1: three things, one gone · 2: four things, gone or colour · 3: five things, gone,
   colour or moved (the moved thing or the place it left both count).
3. **Vilken passar inte?** – three or four pictures, tap the one that does not belong: another
   shape, another colour, or another kind of thing (djur, frukt, kläder, saker man åker med).
   Kotten says why afterwards ("Ja! Den är inte ett djur."). From level 3 the shapes have
   different colours – look at the shape, not the colour.

Every instruction is a recorded line (Kotten says it; the speech bubble shows the text for the
adult; 🗣️ repeats it). A wrong try: a soft sound, the thing wiggles, a spoken hint. After two
tries Kotten shows the answer. No timer (the child decides how long to look), nothing to lose.
Levels 1–3 per activity go up after three right on the first try in a row and down when Kotten had
to show. Tasks are drawn at random, so rounds differ.

## Lpfö 18 (förskolan's curriculum – no centralt innehåll, so `curriculum.json` is `[]`)
- Förskolan ska ge varje barn förutsättningar att utveckla sin förmåga att urskilja, uttrycka,
  undersöka och använda matematiska begrepp och sambanden mellan dem – här form, läge och
  rumsuppfattning (var stod saken?), sortering och jämförelse.
- … förmåga att föra och följa resonemang (varför passar den inte?).
- … förmåga att iaktta och reflektera, och koncentration (titta noga, komma ihåg).
- … ett nyanserat talspråk och ordförråd: ord för former, färger och sorters saker.

## Files
- `tasks.js` – the tasks (and `SAY`, the text of each line) · `app.js` – the engine · `style.css`
- `ljud/` – 34 recorded lines (Shipholm `speak`, voice `omni`), texts in `ljud/lines.json`
- `bilder/` – the pictures. Drawn for this app with Shipholm `draw`: päron, apelsin, jordgubbe
  (on the shelf), druvor, tröja, vante, buss, hund, fisk. Copied from earlier Skolappar förskola
  apps (all Shipholm-drawn or hand-made SVG in the same style): Rimma med Kotten, Sortera med
  Kotten, Kotten i trafiken, Kotten städar, Årstiderna, Sinnena.
- `kotten/` – Skolappar's official Kotten pictures (skolappar.org/kotten/<mood>.svg)

## Play data
Through Skolappar's snippet (`window.skolappar?.event`): `round_start`, `round_done` (percent right on
the first try), `hint` (every wrong try), `sound_off`, and `level` as one number per activity and
level: skuggor 1–3, vad har ändrats 4–6, vilken passar inte 7–9.

Nothing is saved except levels, best stars, today's rounds (for "I dag" in För vuxna) and the sound
setting, in `localStorage` on the device. The voice `omni` needs its attribution line (it is in
"För vuxna" and under it).
