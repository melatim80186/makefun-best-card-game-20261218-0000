# 🪁 LAYANG — Monsoon Kite-Fighting Card Duel

[![make.fun](https://make.fun/badge/best-card-game-20261218-0000.svg)](https://make.fun/bounty/best-card-game-20261218-0000)
[![rank](https://make.fun/badge/best-card-game-20261218-0000/melatim80186/makefun-best-card-game-20261218-0000/rank.svg)](https://make.fun/bounty/best-card-game-20261218-0000)
[![reward](https://make.fun/badge/best-card-game-20261218-0000/melatim80186/makefun-best-card-game-20261218-0000/reward.svg)](https://make.fun/bounty/best-card-game-20261218-0000)

**48 kite cards · 4 winds on a counter wheel · 6 rival kite-masters · gust forecasts and cut-the-string gambits.**

LAYANG is a 1v1 card duel inspired by Indonesian *layangan aduan* (kite fighting):
two kite-masters face off over monsoon rooftops at dusk, launching paper kites
into three sky lanes and trying to cut each other's string before their own kite
falls. Original names, artwork (drawn SVG kites) and rules throughout.

## How to play

- Each duelist has kite **integrity** (life) and a hand of 5 from a **48-card deck**.
- **String tension** is your energy: it grows by 1 every turn (3 → 8) and pays card costs.
- Play kite cards into your **3 sky lanes**. Click a ready (glowing) kite, then an
  enemy kite — or dive straight at the rival. Defenders strike back.
- **Counter wheel:** North beats East, East beats South, South beats West, West
  beats North. A countering kite deals **+2 damage**.
- **Gust forecast (the hook):** the next two winds are forecast face-up. Kites
  matching the current gust attack for **+1** — plan this turn and set up the next.
- **Cut the string (the gambit):** once per duel, sacrifice one of your kites to
  destroy any enemy kite, deal 3 damage to the rival and draw a card.
- **Telegraphed intent:** every rival shows their next plan at the top of the table.
- Keywords: **Swift** (attacks at once), **Sturdy** (−1 damage taken),
  **Thorns** (reflects 1), **Lifedrain** (face hits heal you 1).
- Maneuvers mend integrity, draw cards, surge attack, blast enemy kites, or reel
  them back to hand.

## Content

- **48 cards**: 4 wind suits (North ▲ / East ▶ / South ▼ / West ◀), 9 kites +
  3 maneuvers each, across common / rare / epic / legendary rarities.
- **6 rival kite-masters** in a campaign ladder — Darma the Rooftop Elder, Sinta
  of the East Gust, Bara the Glass-String Brawler, Laras the Night Flyer, Wira
  Storm-Caller of the Straits, and Ratna, Queen of the Monsoon — with rising
  integrity (24 → 40), richer decks and smarter AI. Progress saves in localStorage.
- **Quick Duel** mode, a **Codex** listing all 48 cards, and a How-to-Play panel.
- Animated rival turns, floating damage numbers, drifting wind particles, and a
  generated WebAudio sound kit (no audio files) with a mute toggle.

## Controls

- Mouse for everything: cards, lanes, kites, the rival's ♥ (direct dive), buttons.
- Keys **1–5** select a hand card, **Enter / Space** ends the turn, **Esc** = menu.

## Run it

Static, offline, no dependencies. Serve the `game/` folder with any static
server (or `node serve.ts`) and open it in desktop Chrome. Screenshot scenes:
`?shot=title`, `?shot=table`, `?shot=win`, `?shot=loss`.

## Layout

- `game/index.html` — screens: title/campaign, duel table, codex, how-to, end.
- `game/src/cards.js` — 4 wind suits, the 48-card catalogue, 6 campaign rivals.
- `game/src/engine.js` — lanes, tension, gust forecast, counter wheel,
  cut-the-string gambit, rival intent and AI, duel simulator.
- `game/src/render.js` — drawn kite artwork, cards, lanes, ladder, codex, end.
- `game/src/main.js` — input, screen flow, animated rival turns, shot scenes.
- `game/src/audio.js` — generated WebAudio blips.
- `game/src/style.css` — the dusk monsoon table (designed at 1280×480, scaled).

MIT licensed. Built for the make.fun "Make the best card game" competition.
