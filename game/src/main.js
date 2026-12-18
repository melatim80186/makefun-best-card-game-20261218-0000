// LAYANG main: screen flow, campaign progression, mouse/keyboard input,
// animated rival turns, wind particles, screenshot scenes and play-test hooks.
import { CAMPAIGN_RIVALS, CARD_CATALOG, cardById } from "./cards.js";
import {
  createDuel, playKiteCard, playManeuverCard, attackWithKite, cutTheString,
  endPlayerTurn, beginNextPlayerTurn, rivalTakeOneAction, spawnKite,
  computeRivalIntent, simulateDuel, greedyPlayerTakeOneAction,
} from "./engine.js";
import {
  renderTitleKites, renderCampaignLadder, renderDuelTable, renderCodex,
  renderEndScreen, showScreen, showToast, spawnFloatNumber,
} from "./render.js";
import { soundKit, setMuted, isMuted } from "./audio.js";

const $ = (id) => document.getElementById(id);
const ui = { selectedHand: -1, selectedLane: -1, cutArmed: false, cutOwnLane: -1, hitSerials: new Set() };
let state = null;
let currentRivalIndex = 0;
let rivalTimer = null;

// ---------- campaign progression (localStorage) ----------
function loadProgress() {
  try {
    const raw = JSON.parse(localStorage.getItem("layang-progress") || "{}");
    return { unlocked: Math.min(6, Math.max(1, raw.unlocked || 1)), beaten: raw.beaten || [] };
  } catch { return { unlocked: 1, beaten: [] }; }
}
function saveProgress(progress) {
  try { localStorage.setItem("layang-progress", JSON.stringify(progress)); } catch { /* private mode */ }
}
let progress = loadProgress();

// ---------- stage scaling: design size 1280x480, fit any desktop window ----------
function fitStageToWindow() {
  const scale = Math.min(window.innerWidth / 1280, window.innerHeight / 480);
  $("stage").style.transform = `scale(${scale})`;
}
window.addEventListener("resize", fitStageToWindow);

// ---------- drifting wind streaks over the dusk sky ----------
function animateWindParticles() {
  const canvas = $("windCanvas");
  const ctx = canvas.getContext("2d");
  const streaks = Array.from({ length: 42 }, () => ({
    x: Math.random() * 1280, y: Math.random() * 430,
    len: 26 + Math.random() * 70, speed: 1.2 + Math.random() * 3.2,
  }));
  (function frame() {
    ctx.clearRect(0, 0, 1280, 480);
    ctx.strokeStyle = "rgba(255,240,215,0.34)";
    ctx.lineWidth = 2;
    ctx.lineCap = "round";
    for (const s of streaks) {
      ctx.beginPath();
      ctx.moveTo(s.x, s.y);
      ctx.quadraticCurveTo(s.x + s.len / 2, s.y - 5, s.x + s.len, s.y);
      ctx.stroke();
      s.x += s.speed;
      s.y += Math.sin(s.x / 90) * 0.35;
      if (s.x > 1320) { s.x = -90; s.y = Math.random() * 430; }
    }
    requestAnimationFrame(frame);
  })();
}

// ---------- screen flow ----------
function goToTitle() {
  clearTimeout(rivalTimer);
  state = null;
  renderCampaignLadder(progress.unlocked, progress.beaten);
  showScreen("titleScreen");
}

function startDuel(rivalIndex, seed) {
  currentRivalIndex = rivalIndex;
  state = createDuel(CAMPAIGN_RIVALS[rivalIndex], seed);
  resetSelection();
  showScreen("duelScreen");
  renderDuelTable(state, ui);
  showToast(`🪁 ${state.rival.name} ${state.rival.epithet} — ♥ ${state.rival.life}`);
  soundKit.gust();
}

function resetSelection() {
  ui.selectedHand = -1; ui.selectedLane = -1; ui.cutArmed = false; ui.cutOwnLane = -1;
}

function refresh() {
  if (!state) return;
  renderDuelTable(state, ui);
  drainEvents();
  if (state.phase === "over") finishDuel();
}

// Turn engine events into floating numbers and sound.
function drainEvents() {
  if (!state) return;
  for (const event of state.events.splice(0)) {
    if (event.type === "damage" || event.type === "cut" || event.type === "gambit") {
      const laneEl = document.querySelector(`[data-lane="${event.owner}:${event.lane}"]`);
      spawnFloatNumber(laneEl, event.type === "damage" ? `-${event.amount}` : "✂ CUT!");
      if (event.type === "gambit") soundKit.cutString(); else soundKit.hit();
    } else if (event.type === "faceDamage") {
      spawnFloatNumber($(event.owner === "enemy" ? "rivalLife" : "playerLife"), `-${event.amount} ♥`);
      soundKit.hit();
    } else if (event.type === "heal") {
      spawnFloatNumber($(event.owner === "enemy" ? "rivalLife" : "playerLife"), `+${event.amount} ♥`, "#8affb0");
      soundKit.heal();
    } else if (event.type === "launch") soundKit.launchKite();
    else if (event.type === "maneuver") soundKit.maneuver();
    else if (event.type === "attack") soundKit.attack();
    else if (event.type === "gust") soundKit.gust();
  }
}

function finishDuel() {
  const won = state.winner === "player";
  let unlockedNext = false;
  if (won) {
    if (!progress.beaten.includes(state.rival.id)) progress.beaten.push(state.rival.id);
    if (currentRivalIndex + 1 < CAMPAIGN_RIVALS.length && progress.unlocked < currentRivalIndex + 2) {
      progress.unlocked = currentRivalIndex + 2;
      unlockedNext = true;
    }
    saveProgress(progress);
  }
  setTimeout(() => {
    renderEndScreen(state, unlockedNext || (won && currentRivalIndex + 1 < CAMPAIGN_RIVALS.length));
    showScreen("endScreen");
    if (won) soundKit.victory(); else soundKit.defeat();
  }, 900);
}

// ---------- rival turn animation ----------
function runRivalTurn() {
  const step = () => {
    if (!state || state.phase !== "rival") return;
    const acted = rivalTakeOneAction(state);
    refresh();
    if (state.phase === "over") return;
    if (acted) {
      rivalTimer = setTimeout(step, 820);
    } else {
      beginNextPlayerTurn(state);
      resetSelection();
      refresh();
      soundKit.turnStart();
      showToast(`🌬 Turn ${state.turn} — your wind!`);
    }
  };
  rivalTimer = setTimeout(step, 650);
}

function playerEndTurn() {
  if (!state || state.phase !== "player") return;
  resetSelection();
  endPlayerTurn(state);
  refresh();
  runRivalTurn();
}

// ---------- input: hand, lanes, kites, gambit ----------
function onHandCardClicked(index) {
  if (!state || state.phase !== "player") return;
  const card = cardById(state.player.hand[index]);
  if (!card) return;
  if (state.player.tension < card.cost) {
    showToast(`🧵 Need ${card.cost} tension — you have ${state.player.tension}`);
    soundKit.error();
    return;
  }
  ui.selectedLane = -1; ui.cutArmed = false; ui.cutOwnLane = -1;
  if (card.kind === "maneuver" && card.target === "none") {
    ui.selectedHand = -1;
    playManeuverCard(state, state.player, index);
    refresh();
    return;
  }
  ui.selectedHand = ui.selectedHand === index ? -1 : index;
  soundKit.select();
  refresh();
  if (ui.selectedHand >= 0) {
    showToast(card.kind === "kite" ? `🪁 Pick a glowing lane for ${card.name}` : `🌀 Pick an enemy kite for ${card.name}`);
  }
}

function onPlayerLaneClicked(lane) {
  if (!state || state.phase !== "player") return;
  const kite = state.player.lanes[lane];
  if (ui.cutArmed && kite) {
    ui.cutOwnLane = lane;
    soundKit.select();
    refresh();
    showToast(`✂ ${kite.name} will dive — now pick the enemy kite to destroy`);
    return;
  }
  if (!kite && ui.selectedHand >= 0) {
    const card = cardById(state.player.hand[ui.selectedHand]);
    if (card && card.kind === "kite" && playKiteCard(state, state.player, ui.selectedHand, lane)) {
      ui.selectedHand = -1;
      refresh();
    }
    return;
  }
  if (kite) {
    if (!kite.ready) {
      showToast(`🪁 ${kite.name} is catching its breath — ready next turn`);
      soundKit.error();
      return;
    }
    ui.selectedLane = ui.selectedLane === lane ? -1 : lane;
    ui.selectedHand = -1;
    soundKit.select();
    refresh();
    if (ui.selectedLane >= 0) showToast(`⚔ ${kite.name} ready — click an enemy kite, or the rival ♥ to dive direct`);
  }
}

function onEnemyLaneClicked(lane) {
  if (!state || state.phase !== "player") return;
  const kite = state.enemy.lanes[lane];
  if (ui.cutOwnLane >= 0 && kite) {
    const own = ui.cutOwnLane;
    resetSelection();
    cutTheString(state, state.player, own, lane);
    refresh();
    return;
  }
  if (ui.selectedHand >= 0 && kite) {
    const card = cardById(state.player.hand[ui.selectedHand]);
    if (card && card.kind === "maneuver" && card.target === "enemyKite") {
      const handIndex = ui.selectedHand;
      ui.selectedHand = -1;
      playManeuverCard(state, state.player, handIndex, lane);
      refresh();
      return;
    }
  }
  if (ui.selectedLane >= 0 && kite) {
    const attacker = ui.selectedLane;
    ui.selectedLane = -1;
    attackWithKite(state, state.player, attacker, lane);
    refresh();
  }
}

function onRivalFaceClicked() {
  if (!state || state.phase !== "player" || ui.selectedLane < 0) return;
  if (state.enemy.lanes[ui.selectedLane]) {
    showToast(`🛡 Lane ${ui.selectedLane + 1} is guarded — cut that kite first, or dive through an empty lane`);
    soundKit.error();
    return;
  }
  const attacker = ui.selectedLane;
  ui.selectedLane = -1;
  attackWithKite(state, state.player, attacker, -1);
  refresh();
}

function wireInput() {
  document.addEventListener("click", (event) => {
    const handEl = event.target.closest("[data-hand]");
    if (handEl) { onHandCardClicked(Number(handEl.dataset.hand)); return; }
    const rivalEl = event.target.closest("[data-rival]");
    if (rivalEl) {
      const index = Number(rivalEl.dataset.rival);
      if (index >= progress.unlocked) {
        showToast("🔒 Beat the previous kite-master to unlock this rival");
        soundKit.error();
      } else startDuel(index);
      return;
    }
    const laneEl = event.target.closest("[data-lane]");
    if (laneEl) {
      const [side, lane] = laneEl.dataset.lane.split(":");
      if (side === "player") onPlayerLaneClicked(Number(lane));
      else onEnemyLaneClicked(Number(lane));
      return;
    }
    if (event.target.closest("#rivalLife") || event.target.closest("#rivalBadge")) onRivalFaceClicked();
  });

  $("quickDuelButton").addEventListener("click", () => {
    const pool = Math.max(1, progress.unlocked);
    startDuel(Math.floor(Math.random() * pool));
  });
  $("codexButton").addEventListener("click", () => { renderCodex(); showScreen("codexScreen"); });
  $("howToButton").addEventListener("click", () => showScreen("howScreen"));
  document.querySelectorAll("[data-back]").forEach((btn) => btn.addEventListener("click", goToTitle));
  $("menuButton").addEventListener("click", goToTitle);
  $("endMenuButton").addEventListener("click", goToTitle);
  $("rematchButton").addEventListener("click", () => startDuel(currentRivalIndex));
  $("nextRivalButton").addEventListener("click", () =>
    startDuel(Math.min(CAMPAIGN_RIVALS.length - 1, currentRivalIndex + 1)));
  $("endTurnButton").addEventListener("click", playerEndTurn);
  $("cutStringButton").addEventListener("click", () => {
    if (!state || state.phase !== "player" || state.player.cutUsed) return;
    if (!state.player.lanes.some(Boolean)) { showToast("✂ You need a kite in the sky to sacrifice"); return; }
    if (!state.enemy.lanes.some(Boolean)) { showToast("✂ No enemy kite to cut yet"); return; }
    ui.cutArmed = !ui.cutArmed;
    ui.cutOwnLane = -1; ui.selectedHand = -1; ui.selectedLane = -1;
    soundKit.select();
    refresh();
    if (ui.cutArmed) showToast("✂ Cut the string: pick YOUR kite to sacrifice");
  });
  const toggleMute = () => {
    setMuted(!isMuted());
    $("muteButton").textContent = isMuted() ? "✕" : "♪";
    $("muteButtonTitle").textContent = isMuted() ? "♪ SOUND OFF" : "♪ SOUND ON";
  };
  $("muteButton").addEventListener("click", toggleMute);
  $("muteButtonTitle").addEventListener("click", toggleMute);

  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape") { goToTitle(); return; }
    if (!state || state.phase !== "player") return;
    if (event.key >= "1" && event.key <= "5") onHandCardClicked(Number(event.key) - 1);
    else if (event.key === "Enter" || event.key === " ") { event.preventDefault(); playerEndTurn(); }
  });
}

// ---------- screenshot scenes (?shot=title|table|win|loss) ----------
function cardIdByName(name) {
  return CARD_CATALOG.find((card) => card.name === name).id;
}
function placeKite(side, lane, name, hp, ready) {
  const kite = spawnKite(cardById(cardIdByName(name)), side === state.player ? "player" : "enemy");
  kite.hp = hp; kite.ready = ready; kite.justLaunched = false;
  side.lanes[lane] = kite;
}

function buildTableShot() {
  currentRivalIndex = 2;
  state = createDuel(CAMPAIGN_RIVALS[2], 20261218);
  state.turn = 5;
  state.forecast = ["east", "south", "west"];
  state.player.life = 24; state.enemy.life = 19;
  state.player.maxTension = 6; state.player.tension = 5;
  state.enemy.maxTension = 6; state.enemy.tension = 0;
  placeKite(state.enemy, 0, "Glass-String Bully", 3, true);
  placeKite(state.enemy, 1, "Copper Monsoon", 5, true);
  placeKite(state.enemy, 2, "Scarlet Sawtail", 4, true);
  placeKite(state.player, 0, "Frost-Tail Darter", 4, true);
  placeKite(state.player, 1, "Sunrise Lancer", 3, true);
  placeKite(state.player, 2, "Moonlit Mender", 6, false);
  state.player.hand = ["Matriarch of Dawn", "Gust Surge", "Granite Kite", "Reel Them In", "Paper Sparrow"].map(cardIdByName);
  state.enemy.hand = state.enemy.hand.slice(0, 4);
  state.intent = computeRivalIntent(state);
  state.log = "🌬 EAST gust! Your Sunrise Lancer counters Bara's SOUTH kites for +2 — and the forecast turns SOUTH next.";
  showScreen("duelScreen");
  renderDuelTable(state, ui);
}

function buildEndShot(won) {
  currentRivalIndex = 2;
  state = createDuel(CAMPAIGN_RIVALS[2], 777);
  state.turn = 9;
  state.phase = "over";
  state.winner = won ? "player" : "enemy";
  state.player.life = won ? 14 : 0;
  state.enemy.life = won ? 0 : 11;
  state.stats = { kitesCut: won ? 7 : 4, biggestHit: 11, cardsPlayed: 16, gambitUsed: true };
  renderEndScreen(state, won);
  showScreen("endScreen");
}

function applyShotMode() {
  const shot = new URLSearchParams(location.search).get("shot");
  if (shot === "table") buildTableShot();
  else if (shot === "win") buildEndShot(true);
  else if (shot === "loss") buildEndShot(false);
  else if (shot === "codex") { renderCodex(); showScreen("codexScreen"); }
  else if (shot === "title") {
    progress = { unlocked: 4, beaten: ["darma", "sinta", "bara"] };
    goToTitle();
  } else goToTitle();
  return shot;
}

// Play-test hook: headless drivers can run full duels and inspect state.
window.__layang = {
  simulateDuel,
  rivals: CAMPAIGN_RIVALS,
  catalogSize: CARD_CATALOG.length,
  startDuel,
  getState: () => state,
  greedyStep: () => (state ? greedyPlayerTakeOneAction(state) : null),
  endTurn: playerEndTurn,
};

fitStageToWindow();
renderTitleKites();
wireInput();
animateWindParticles();
applyShotMode();
