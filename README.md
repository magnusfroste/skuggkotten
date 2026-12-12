# Skuggor och skillnader med Kotten

Titta noga med Kotten: dra bilden till rätt skugga, hitta vad som ändrats bakom gardinen och tryck på den som inte passar ihop. För 3–5 år.

![Skuggor och skillnader med Kotten](https://www.skolappar.org/images/16c3b59ccdbc1df71b4cf9f5a8e87ac8.png)

**Spela:** https://skuggkotten.skolappar.org · **På Skolappar:** [skolappar.org/app/skuggkotten](https://www.skolappar.org/app/skuggkotten) · öppen källkod (MIT)

## Om appen

Tre lekar som tränar att titta noga. I Skuggor drar barnet bilden till skuggan med samma form – först två helt olika skuggor, till sist fyra som liknar varandra. I Vad har ändrats? tittar barnet på en hylla så länge det vill, Kotten drar för gardinen och en sak försvinner, byter färg eller flyttar sig – barnet trycker där. I Vilken passar inte? hittar barnet den som har en annan form, en annan färg eller inte är samma sorts sak, och Kotten säger varför. Allt läses upp, inget behöver läsas, och svårigheten följer barnet i små steg. Gratis, ingen reklam och inga köp.

## Läroplanen

Skuggor och skillnader med Kotten är gjord för förskolan och utgår från förskolans läroplan, Lpfö 18.

- Förskolan ska ge varje barn förutsättningar att utveckla sin förmåga att urskilja, uttrycka,
  undersöka och använda matematiska begrepp och sambanden mellan dem – här form, läge och
  rumsuppfattning (var stod saken?), sortering och jämförelse.
- … förmåga att föra och följa resonemang (varför passar den inte?).
- … förmåga att iaktta och reflektera, och koncentration (titta noga, komma ihåg).
- … ett nyanserat talspråk och ordförråd: ord för former, färger och sorters saker.

## Om Skolappar

Skuggor och skillnader med Kotten är en av apparna på [Skolappar](https://www.skolappar.org) – enkla pedagogiska appar som föräldrar bygger för att göra lärande tillgängligt för alla barn. Apparna följer svensk läroplan (Lpfö 18 för förskolan, Lgr22 för grundskolan), är gratis att använda och är öppen källkod. Skuggor och skillnader med Kotten körs på [Shipholm](https://shipholm.com), som driftar appar på servrar i EU.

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

## Bygg en egen app

Koppla din AI-agent (Claude, ChatGPT, Cursor med flera) till `https://www.skolappar.org/mcp`. Agenten får byggguiden, färdiga startmallar, maskoten Kotten och kontrollerna, och den skickar in den färdiga appen för granskning.

Appen kan publiceras var som helst med en publik https-adress. [Shipholm](https://shipholm.com) är gjort för det: agenten publicerar i ett steg, varje push till `main` blir en ny version och appen körs i Europa.

## Licens

Koden är öppen källkod under MIT-licensen – se [LICENSE](LICENSE).
