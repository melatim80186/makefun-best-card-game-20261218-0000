// LAYANG rendering: kite artwork, cards, lanes, forecast strip, campaign
// ladder, codex and end screens. Input handling lives in main.js.
import { WIND_SUITS, SUIT_ORDER, CARD_CATALOG, CAMPAIGN_RIVALS, cardById } from "./cards.js";
import { currentGust, nextGust, effectiveAttack } from "./engine.js";

const $ = (id) => document.getElementById(id);

// A drawn diamond kite with cross spars, bows and a curling tail.
export function kiteArtwork(suitId, width = 64, rarity = "common") {
  const suit = WIND_SUITS[suitId];
  const trim = rarity === "legendary" ? "#ffd76e" : rarity === "epic" ? "#e6ccff" : suit.light;
  const height = Math.round(width * 1.18);
  return `<svg width="${width}" height="${height}" viewBox="0 0 80 96" aria-hidden="true">
    <path d="M40 4 L72 38 L40 74 L8 38 Z" fill="${suit.color}" stroke="${trim}" stroke-width="3.5" stroke-linejoin="round"/>
    <path d="M40 4 L72 38 L40 38 Z" fill="${suit.light}" opacity="0.85"/>
    <path d="M40 38 L40 74 L8 38 Z" fill="${suit.deep}" opacity="0.8"/>
    <path d="M40 4 L40 74 M8 38 L72 38" stroke="rgba(255,255,255,.75)" stroke-width="2"/>
    <circle cx="40" cy="38" r="6" fill="${trim}" stroke="#fff" stroke-width="2"/>
    <path d="M40 74 Q30 84 40 90 Q50 95 42 96" fill="none" stroke="${trim}" stroke-width="2.5"/>
    <path d="M33 82 l-7 -3 l2 8 Z M47 88 l7 -3 l-2 8 Z" fill="${trim}"/>
    <text x="40" y="30" text-anchor="middle" font-size="15" font-weight="900" fill="#ffffff">${suit.icon}</text>
  </svg>`;
}

function suitGradient(suitId) {
  const suit = WIND_SUITS[suitId];
  return `linear-gradient(165deg, ${suit.color}, ${suit.deep} 78%)`;
}

export function renderTitleKites() {
  $("titleKites").innerHTML = SUIT_ORDER.map((suit, i) =>
    `<span style="position:absolute;left:${i * 34}px;top:${[6, 34, 2, 30][i]}px;transform:rotate(${[-9, 7, -4, 10][i]}deg)">${kiteArtwork(suit, 62, i === 1 ? "legendary" : "rare")}</span>`
  ).join("");
}

// Campaign ladder: 6 rival cards with lock / beaten state.
export function renderCampaignLadder(unlockedCount, beatenIds) {
  $("campaignLadder").innerHTML = CAMPAIGN_RIVALS.map((rival, index) => {
    const locked = index >= unlockedCount;
    const beaten = beatenIds.includes(rival.id);
    return `<button class="rivalCard ${locked ? "locked" : ""}" data-rival="${index}"
      style="background:linear-gradient(165deg, ${rival.color}, ${rival.deep} 80%)">
      ${locked ? `<span class="lockBadge">🔒</span>` : beaten ? `<span class="beatenBadge">★ BEATEN</span>` : ""}
      <div class="rivalFace">${rival.face}</div>
      <h3>${index + 1}. ${rival.name}</h3>
      <div class="rivalEpithet">${rival.epithet}</div>
      <span class="rivalMeta">♥ ${rival.life} · skill ${"◆".repeat(rival.skill)}${"◇".repeat(6 - rival.skill)}</span>
      <div class="rivalTaunt">“${rival.taunt}”</div>
    </button>`;
  }).join("");
}

function handCardHtml(card, index, state, ui) {
  const affordable = state.player.tension >= card.cost && state.phase === "player";
  const tilt = (index - (state.player.hand.length - 1) / 2) * 2.4;
  const stats = card.kind === "kite"
    ? `<span><span class="statBadge atk">⚔${card.atk}</span> <span class="statBadge hp">♥${card.hp}</span></span>`
    : `<span style="font-size:15px">🌀</span>`;
  const gustTag = card.suit === currentGust(state) && card.kind === "kite" ? " 🌬+1" : "";
  return `<button class="handCard rarity-${card.rarity} ${ui.selectedHand === index ? "selected" : ""} ${affordable ? "" : "unaffordable"}"
      data-hand="${index}" style="background:${suitGradient(card.suit)};transform:rotate(${tilt}deg)"
      title="${card.name} — ${card.text}">
    <span class="costOrb">${card.cost}</span>
    <div class="cardName">${card.name}</div>
    <div class="cardArt">${kiteArtwork(card.suit, 33, card.rarity)}</div>
    <div class="cardText">${card.text}</div>
    <div class="cardFoot"><span class="suitTag">${WIND_SUITS[card.suit].icon} ${WIND_SUITS[card.suit].name}${gustTag}</span>${stats}</div>
  </button>`;
}

function boardKiteHtml(state, side, kite, lane, ui) {
  const isPlayer = side === state.player;
  const attackNow = effectiveAttack(state, side, kite);
  const boosted = kite.suit === currentGust(state) || side.surgeBonus > 0;
  const classes = [
    "boardKite", `rarity-${kite.rarity}`,
    isPlayer && kite.ready && state.phase === "player" ? "ready" : "",
    isPlayer && !kite.ready ? "exhausted" : "",
    ui.selectedLane === lane && isPlayer ? "selected" : "",
    kite.suit === currentGust(state) ? "gustBoosted" : "",
    kite.justLaunched ? "launched" : "",
    ui.hitSerials && ui.hitSerials.has(kite.serial) ? "hit" : "",
  ].join(" ");
  return `<button class="${classes}" data-kite="${isPlayer ? "player" : "enemy"}:${lane}"
      style="background:${suitGradient(kite.suit)}" title="${kite.name} — ${kite.keyword || "kite"}">
    <span class="kiteArt">${kiteArtwork(kite.suit, 58, kite.rarity)}</span>
    <span class="kiteInfo">
      <span class="kiteName">${kite.name}</span><br>
      <span class="kiteSuit">${WIND_SUITS[kite.suit].icon} ${WIND_SUITS[kite.suit].name} · ${kite.rarity.toUpperCase()}</span><br>
      <span class="kiteKeyword">${kite.keyword ? "✦ " + kite.keyword : "✦ Sky kite"}${boosted ? " · 🌬+1" : ""}${isPlayer && kite.ready && state.phase === "player" ? " · READY" : ""}</span>
    </span>
    <span class="statBadges"><span class="statBadge atk">⚔${attackNow}</span><span class="statBadge hp">♥${kite.hp}</span></span>
  </button>`;
}

function laneRowHtml(state, side, ui) {
  const isPlayer = side === state.player;
  const selectedCard = ui.selectedHand >= 0 ? cardById(state.player.hand[ui.selectedHand]) : null;
  return side.lanes.map((kite, lane) => {
    let laneClass = "lane";
    if (isPlayer && selectedCard && selectedCard.kind === "kite" && !kite) laneClass += " playable";
    if (!isPlayer && kite && (ui.selectedLane >= 0 || (selectedCard && selectedCard.target === "enemyKite") || ui.cutOwnLane >= 0)) laneClass += " targetable";
    if (isPlayer && kite && ui.cutArmed) laneClass += " playable";
    const label = `${isPlayer ? "YOUR" : "RIVAL"} LANE ${lane + 1}`;
    const inner = kite
      ? boardKiteHtml(state, side, kite, lane, ui)
      : `<span class="emptyLane">🪁</span>`;
    return `<div class="${laneClass}" data-lane="${isPlayer ? "player" : "enemy"}:${lane}">
      <span class="laneLabel">${label}</span>${inner}</div>`;
  }).join("");
}

// Full duel table repaint from engine state + transient UI selection.
export function renderDuelTable(state, ui) {
  $("rivalPortrait").textContent = state.rival.face;
  $("rivalName").textContent = `${state.rival.name} ${state.rival.epithet}`;
  $("rivalTitle").textContent = `Skill ${"◆".repeat(state.rival.skill)}${"◇".repeat(6 - state.rival.skill)} · deck ${state.enemy.deck.length}`;
  $("rivalLife").textContent = `♥ ${Math.max(0, state.enemy.life)}`;
  $("playerLife").textContent = `♥ ${Math.max(0, state.player.life)}`;
  $("turnBadge").textContent = state.phase === "rival" ? "RIVAL TURN" : `TURN ${state.turn}`;
  $("enemyHand").innerHTML = state.enemy.hand.map(() => `<span class="cardBack">🪁</span>`).join("");
  const gust = WIND_SUITS[currentGust(state)];
  const next = WIND_SUITS[nextGust(state)];
  $("forecastChips").innerHTML =
    `<span class="forecastChip" style="background:${gust.color}"><small>NOW · +1 ATK</small>${gust.icon} ${gust.name}</span>
     <span class="forecastChip next" style="background:${next.color}"><small>NEXT</small>${next.icon} ${next.name}</span>`;
  $("intentText").textContent = state.intent ? `${state.intent.icon} ${state.intent.text}` : "—";
  $("gustDividerText").textContent =
    `🌬 ${gust.name} GUST — ${gust.name} kites +1 attack · next: ${next.name} · counter wheel pays +2`;
  $("tensionPips").innerHTML = Array.from({ length: 8 }, (_, i) =>
    `<span class="tensionPip ${i < state.player.tension ? "full" : ""}">${i < state.player.maxTension ? "🧵" : ""}</span>`).join("");
  $("deckCounts").textContent =
    `Tension ${state.player.tension}/${state.player.maxTension} · Deck ${state.player.deck.length} · Discard ${state.player.discard.length}`;
  $("counterWheel").innerHTML = SUIT_ORDER.map((suit) =>
    `<span class="wheelSuit" style="background:${WIND_SUITS[suit].color}">${WIND_SUITS[suit].icon} ${WIND_SUITS[suit].name.slice(0, 1)}</span>`).join("<span>›</span>") + "<span>›</span>";
  $("enemyLanes").innerHTML = laneRowHtml(state, state.enemy, ui);
  $("playerLanes").innerHTML = laneRowHtml(state, state.player, ui);
  $("playerHand").innerHTML = state.player.hand.map((id, i) => handCardHtml(cardById(id), i, state, ui)).join("");
  $("logLine").textContent = state.log;
  const cutButton = $("cutStringButton");
  cutButton.disabled = state.player.cutUsed || state.phase !== "player";
  cutButton.classList.toggle("armed", ui.cutArmed);
  cutButton.innerHTML = state.player.cutUsed
    ? "✂ STRING CUT<br><small>gambit spent</small>"
    : ui.cutArmed
      ? (ui.cutOwnLane >= 0 ? "✂ NOW PICK THE<br><small>enemy kite to destroy</small>" : "✂ PICK YOUR KITE<br><small>to sacrifice</small>")
      : "✂ CUT THE STRING<br><small>once per duel gambit</small>";
  $("endTurnButton").disabled = state.phase !== "player";
  $("endTurnButton").textContent = state.phase === "rival" ? "RIVAL FLYING…" : "END TURN ⏎";
}

// Codex: every one of the 48 cards, grouped by suit order in the catalogue.
export function renderCodex() {
  $("codexGrid").innerHTML = CARD_CATALOG.map((card) => `
    <div class="codexCard rarity-${card.rarity}" style="background:${suitGradient(card.suit)}">
      <span class="costOrb">${card.cost}</span>
      <div class="cardName">${card.name}</div>
      <div class="cardArt">${kiteArtwork(card.suit, 34, card.rarity)}</div>
      <div class="cardText">${card.text}</div>
      <div class="cardFoot"><span>${WIND_SUITS[card.suit].icon} ${WIND_SUITS[card.suit].name}</span>
      <span>${card.kind === "kite" ? `⚔${card.atk} ♥${card.hp}` : "🌀"}</span></div>
    </div>`).join("");
}

export function renderEndScreen(state, isCampaignWin) {
  const won = state.winner === "player";
  $("endScreen").classList.toggle("loss", !won);
  $("endKite").textContent = won ? "🏆🪁" : "🪁💨";
  $("endTitle").textContent = won ? "VICTORY!" : "KITE DOWN";
  $("endSubtitle").textContent = won
    ? `${state.rival.name} ${state.rival.epithet} spirals into the rooftops. The monsoon is yours${isCampaignWin ? " — next rival unlocked!" : "."}`
    : `${state.rival.name} ${state.rival.epithet} cuts your string. Reel in, re-tie, fly again.`;
  $("endStats").innerHTML = [
    [state.turn, "TURNS FLOWN"],
    [state.stats.kitesCut, "KITES CUT ✂"],
    [state.stats.biggestHit, "BIGGEST HIT ⚔"],
    [Math.max(0, state.player.life), "YOUR INTEGRITY ♥"],
    [state.stats.gambitUsed ? "YES ✂" : "NO", "GAMBIT USED"],
  ].map(([value, label]) => `<div class="endStat"><b>${value}</b><span>${label}</span></div>`).join("");
  $("nextRivalButton").style.display = won && isCampaignWin ? "" : "none";
}

let toastTimer = null;
export function showToast(text) {
  const toast = $("toast");
  toast.textContent = text;
  toast.classList.remove("hidden");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toast.classList.add("hidden"), 1900);
}

// Floating damage / heal numbers anchored to a table element.
export function spawnFloatNumber(anchorElement, text, color = "#ffdf6b") {
  if (!anchorElement) return;
  const stage = $("stage").getBoundingClientRect();
  const rect = anchorElement.getBoundingClientRect();
  const scale = stage.width / 1280;
  const node = document.createElement("div");
  node.className = "floatNumber";
  node.textContent = text;
  node.style.color = color;
  node.style.left = `${(rect.left - stage.left) / scale + rect.width / scale / 2 - 24}px`;
  node.style.top = `${(rect.top - stage.top) / scale + 6}px`;
  $("floatLayer").appendChild(node);
  setTimeout(() => node.remove(), 1100);
}

export function showScreen(screenId) {
  for (const id of ["titleScreen", "duelScreen", "codexScreen", "howScreen", "endScreen"]) {
    $(id).classList.toggle("hidden", id !== screenId);
  }
}
