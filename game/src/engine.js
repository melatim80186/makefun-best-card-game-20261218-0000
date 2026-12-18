// LAYANG duel engine: lanes, tension, gust forecast, counter wheel,
// cut-the-string gambit, telegraphed rival intent and the rival AI.
// Pure state transitions — rendering lives in render.js, input in main.js.
import { WIND_SUITS, SUIT_ORDER, windCounters, cardById, buildFullDeck, buildRivalDeck, seededRandom } from "./cards.js";

export const LANES_PER_SIDE = 3;
export const HAND_LIMIT = 7;
export const MAX_TENSION = 8;

let kiteSerial = 0;

export function createDuel(rival, seed) {
  const rng = seededRandom(seed || (Date.now() % 2147483647));
  const state = {
    rival,
    rng,
    turn: 1,
    phase: "player", // player | rival | over
    winner: null,
    forecast: [randomWind(rng), randomWind(rng), randomWind(rng)],
    log: `${rival.name} ${rival.epithet}: “${rival.taunt}”`,
    events: [],
    stats: { kitesCut: 0, biggestHit: 0, cardsPlayed: 0, gambitUsed: false },
    player: makeSide(30, buildFullDeck(rng)),
    enemy: makeSide(rival.life, buildRivalDeck(rival, rng)),
    intent: null,
    aiStage: "play",
  };
  // Later masters start with a tension head-start: the ladder bites back.
  state.enemy.maxTension = rival.skill >= 6 ? 2 : rival.skill >= 4 ? 1 : 0;
  drawCards(state, state.player, 5);
  drawCards(state, state.enemy, 5);
  startTurnFor(state, state.player, true);
  state.intent = computeRivalIntent(state);
  return state;
}

function makeSide(life, deck) {
  return {
    life, maxLife: life, deck, hand: [], discard: [],
    lanes: [null, null, null],
    tension: 0, maxTension: 0, surgeBonus: 0, cutUsed: false,
  };
}

export function randomWind(rng) {
  return SUIT_ORDER[Math.floor(rng() * SUIT_ORDER.length)];
}

// The gust blowing right now, and the one forecast after it.
export function currentGust(state) { return state.forecast[0]; }
export function nextGust(state) { return state.forecast[1]; }

function advanceForecast(state) {
  state.forecast.shift();
  state.forecast.push(randomWind(state.rng));
}

export function drawCards(state, side, count) {
  for (let i = 0; i < count; i++) {
    if (side.deck.length === 0) {
      if (side.discard.length === 0) { side.life -= 2; continue; } // fatigue
      side.deck = side.discard.splice(0);
      for (let j = side.deck.length - 1; j > 0; j--) {
        const k = Math.floor(state.rng() * (j + 1));
        [side.deck[j], side.deck[k]] = [side.deck[k], side.deck[j]];
      }
    }
    if (side.hand.length < HAND_LIMIT) side.hand.push(side.deck.pop());
    else side.discard.push(side.deck.pop());
  }
}

function startTurnFor(state, side, isFirstTurn = false) {
  side.maxTension = Math.min(MAX_TENSION, side.maxTension + 1 + (isFirstTurn ? 2 : 0));
  side.tension = side.maxTension;
  side.surgeBonus = 0;
  for (const kite of side.lanes) if (kite) kite.ready = true;
  if (!isFirstTurn) drawCards(state, side, 1);
}

function pushEvent(state, event) { state.events.push(event); }

export function spawnKite(card, owner) {
  return {
    serial: ++kiteSerial, cardId: card.id, name: card.name, suit: card.suit,
    atk: card.atk, hp: card.hp, maxHp: card.hp, rarity: card.rarity,
    keyword: card.keyword, owner, ready: card.keyword === "Swift", justLaunched: true,
  };
}

// Attack value after gust forecast bonus and Gust Surge maneuvers.
export function effectiveAttack(state, side, kite) {
  let value = kite.atk + side.surgeBonus;
  if (kite.suit === currentGust(state)) value += 1;
  return value;
}

export function counterBonus(attackerSuit, defenderSuit) {
  return windCounters(attackerSuit, defenderSuit) ? 2 : 0;
}

export function canAfford(side, card) { return side.tension >= card.cost; }

export function playKiteCard(state, side, handIndex, laneIndex) {
  const card = cardById(side.hand[handIndex]);
  if (!card || card.kind !== "kite" || side.lanes[laneIndex] || !canAfford(side, card)) return false;
  side.tension -= card.cost;
  side.hand.splice(handIndex, 1);
  const kite = spawnKite(card, side === state.player ? "player" : "enemy");
  side.lanes[laneIndex] = kite;
  if (side === state.player) state.stats.cardsPlayed++;
  state.log = `${side === state.player ? "You launch" : state.rival.name + " launches"} ${card.name} (${WIND_SUITS[card.suit].name}) into lane ${laneIndex + 1}.`;
  pushEvent(state, { type: "launch", owner: kite.owner, lane: laneIndex });
  return true;
}

export function playManeuverCard(state, side, handIndex, targetLane = -1) {
  const card = cardById(side.hand[handIndex]);
  if (!card || card.kind !== "maneuver" || !canAfford(side, card)) return false;
  const foe = side === state.player ? state.enemy : state.player;
  if (card.target === "enemyKite" && !foe.lanes[targetLane]) return false;
  side.tension -= card.cost;
  side.hand.splice(handIndex, 1);
  side.discard.push(card.id);
  if (side === state.player) state.stats.cardsPlayed++;
  const who = side === state.player ? "You play" : state.rival.name + " plays";
  if (card.effect === "mend") {
    side.life = Math.min(side.maxLife, side.life + 5);
    state.log = `${who} ${card.name}: +5 integrity.`;
    pushEvent(state, { type: "heal", owner: side === state.player ? "player" : "enemy", amount: 5 });
  } else if (card.effect === "draw") {
    drawCards(state, side, 2);
    state.log = `${who} ${card.name}: draws 2 cards.`;
  } else if (card.effect === "surge") {
    side.surgeBonus += 2;
    state.log = `${who} ${card.name}: kites get +2 attack this turn!`;
  } else if (card.effect === "blast") {
    state.log = `${who} ${card.name} on ${foe.lanes[targetLane].name} for 4!`;
    damageKite(state, foe, targetLane, 4, null);
  } else if (card.effect === "rewind") {
    const kite = foe.lanes[targetLane];
    foe.lanes[targetLane] = null;
    if (foe.hand.length < HAND_LIMIT) foe.hand.push(kite.cardId); else foe.discard.push(kite.cardId);
    state.log = `${who} ${card.name}: ${kite.name} is reeled back to hand!`;
  }
  pushEvent(state, { type: "maneuver" });
  checkDuelEnd(state);
  return true;
}

export function damageKite(state, side, laneIndex, amount, attackerKite) {
  const kite = side.lanes[laneIndex];
  if (!kite) return 0;
  let dealt = amount;
  if (kite.keyword === "Sturdy") dealt = Math.max(1, dealt - 1);
  kite.hp -= dealt;
  pushEvent(state, { type: "damage", owner: side === state.player ? "player" : "enemy", lane: laneIndex, amount: dealt });
  if (kite.keyword === "Thorns" && attackerKite) {
    attackerKite.hp -= 1;
    state.log += ` Thorns bite back for 1.`;
  }
  if (kite.hp <= 0) {
    side.lanes[laneIndex] = null;
    side.discard.push(kite.cardId);
    if (side === state.enemy) state.stats.kitesCut++;
    state.log += ` ✂ ${kite.name} is cut from the sky!`;
    pushEvent(state, { type: "cut", owner: side === state.player ? "player" : "enemy", lane: laneIndex });
  }
  return dealt;
}

function cleanupDeadKites(state, side) {
  side.lanes.forEach((kite, lane) => {
    if (kite && kite.hp <= 0) {
      side.lanes[lane] = null;
      side.discard.push(kite.cardId);
      if (side === state.enemy) state.stats.kitesCut++;
      state.log += ` ✂ ${kite.name} falls.`;
    }
  });
}

// Attack with the kite in `laneIndex`: targetLane >= 0 hits that enemy kite,
// targetLane === -1 dives straight at the opposing kite-master.
export function attackWithKite(state, side, laneIndex, targetLane) {
  const foe = side === state.player ? state.enemy : state.player;
  const kite = side.lanes[laneIndex];
  if (!kite || !kite.ready || state.phase === "over") return false;
  // Lane blocking: a kite guarding the opposing lane must be fought first —
  // direct dives only fly through an empty lane.
  if (targetLane < 0 && foe.lanes[laneIndex]) return false;
  kite.ready = false;
  kite.justLaunched = false;
  const base = effectiveAttack(state, side, kite);
  const gustNote = kite.suit === currentGust(state) ? " (gust +1)" : "";
  if (targetLane >= 0 && foe.lanes[targetLane]) {
    const defender = foe.lanes[targetLane];
    const bonus = counterBonus(kite.suit, defender.suit);
    const total = base + bonus;
    state.log = `${kite.name} dives at ${defender.name} for ${total}${bonus ? " (counter +2)" : ""}${gustNote}!`;
    if (side === state.player) state.stats.biggestHit = Math.max(state.stats.biggestHit, total);
    pushEvent(state, { type: "attack", owner: kite.owner, lane: laneIndex, targetLane });
    damageKite(state, foe, targetLane, total, kite);
    if (foe.lanes[targetLane]) {
      const retaliation = Math.ceil(effectiveAttack(state, foe, defender) / 2);
      kite.hp -= retaliation;
      state.log += ` ${defender.name} strikes back for ${retaliation}.`;
      pushEvent(state, { type: "damage", owner: kite.owner, lane: laneIndex, amount: retaliation });
    }
    cleanupDeadKites(state, side);
  } else {
    foe.life -= base;
    if (side === state.player) state.stats.biggestHit = Math.max(state.stats.biggestHit, base);
    state.log = `${kite.name} slashes ${side === state.player ? state.rival.name : "your kite"} for ${base}${gustNote}!`;
    pushEvent(state, { type: "faceDamage", owner: foe === state.player ? "player" : "enemy", amount: base });
    if (kite.keyword === "Lifedrain") {
      side.life = Math.min(side.maxLife, side.life + 1);
      state.log += " Lifedrain mends 1.";
    }
  }
  checkDuelEnd(state);
  return true;
}

// THE GAMBIT: sacrifice your kite to destroy any enemy kite, deal 3, draw 1.
export function cutTheString(state, side, ownLane, enemyLane) {
  const foe = side === state.player ? state.enemy : state.player;
  const own = side.lanes[ownLane];
  const target = foe.lanes[enemyLane];
  if (!own || !target || side.cutUsed || state.phase === "over") return false;
  side.cutUsed = true;
  side.lanes[ownLane] = null;
  side.discard.push(own.cardId);
  foe.lanes[enemyLane] = null;
  foe.discard.push(target.cardId);
  foe.life -= 3;
  if (side === state.player) { state.stats.kitesCut++; state.stats.gambitUsed = true; state.stats.biggestHit = Math.max(state.stats.biggestHit, 3); }
  drawCards(state, side, 1);
  state.log = `✂ CUT THE STRING! ${own.name} dives, ${target.name} is destroyed, ${foe === state.enemy ? state.rival.name : "you"} take 3!`;
  pushEvent(state, { type: "gambit", owner: side === state.player ? "player" : "enemy", lane: enemyLane });
  checkDuelEnd(state);
  return true;
}

export function checkDuelEnd(state) {
  if (state.phase === "over") return true;
  if (state.enemy.life <= 0 || state.player.life <= 0) {
    state.phase = "over";
    state.winner = state.enemy.life <= 0 ? "player" : "enemy";
    state.log = state.winner === "player"
      ? `${state.rival.name}'s kite spirals into the rooftops. VICTORY!`
      : "Your kite tumbles from the monsoon sky…";
    pushEvent(state, { type: "end", winner: state.winner });
    return true;
  }
  return false;
}

export function endPlayerTurn(state) {
  if (state.phase !== "player") return;
  for (const kite of state.player.lanes) if (kite) kite.justLaunched = false;
  state.phase = "rival";
  state.aiStage = "play";
  startTurnFor(state, state.enemy);
  state.log = `${state.rival.name} takes the wind…`;
}

// After the rival finishes: new round, forecast advances, intent refreshes.
export function beginNextPlayerTurn(state) {
  if (state.phase === "over") return;
  for (const kite of state.enemy.lanes) if (kite) kite.justLaunched = false;
  advanceForecast(state);
  state.turn++;
  state.phase = "player";
  startTurnFor(state, state.player);
  state.intent = computeRivalIntent(state);
  state.log = `Turn ${state.turn}. 🌬 ${WIND_SUITS[currentGust(state)].name} gust — ${WIND_SUITS[currentGust(state)].name} kites attack for +1.`;
  pushEvent(state, { type: "gust" });
}

// Telegraphed intent: an honest read of the rival's hand and board.
export function computeRivalIntent(state) {
  const enemy = state.enemy;
  const playableNext = enemy.hand.map(cardById).filter((c) => c.cost <= enemy.maxTension + 1);
  const legend = playableNext.find((c) => c.rarity === "legendary" || c.rarity === "epic");
  const emptyLanes = enemy.lanes.filter((k) => !k).length;
  const readyThreat = enemy.lanes.reduce((sum, k, lane) =>
    sum + (k && !state.player.lanes[lane] ? effectiveAttack(state, enemy, k) : 0), 0);
  if (legend && emptyLanes > 0) return { icon: "👑", text: `Saving tension for ${legend.name} (${legend.cost}🧵)` };
  if (readyThreat >= 9) return { icon: "⚔", text: `Will dive at your kite for ~${readyThreat}` };
  const counter = playableNext.find((c) => c.kind === "kite" && state.player.lanes.some((k) => k && windCounters(c.suit, k.suit)));
  if (counter) return { icon: WIND_SUITS[counter.suit].icon, text: `Hunting ${WIND_SUITS[WIND_SUITS[counter.suit].beats].name} kites (${WIND_SUITS[counter.suit].name} counter +2)` };
  if (emptyLanes === 0) return { icon: "🌀", text: "Lanes full — will attack and maneuver" };
  const biggest = playableNext.filter((c) => c.kind === "kite").sort((a, b) => b.cost - a.cost)[0];
  if (biggest) return { icon: "🪁", text: `Plans to launch a ${biggest.cost}-tension ${WIND_SUITS[biggest.suit].name} kite` };
  return { icon: "🌬", text: "Reading the forecast, gathering tension" };
}

// ---- Rival AI: one visible action per call so main.js can animate the turn ----
export function rivalTakeOneAction(state) {
  if (state.phase !== "rival") return null;
  const enemy = state.enemy;
  const skill = state.rival.skill;
  if (state.aiStage === "play") {
    const move = bestCardPlay(state, enemy, skill);
    if (move) {
      if (move.kind === "kite") playKiteCard(state, enemy, move.handIndex, move.lane);
      else playManeuverCard(state, enemy, move.handIndex, move.lane);
      return state.log;
    }
    state.aiStage = "gambit";
  }
  if (state.aiStage === "gambit") {
    state.aiStage = "attack";
    if (skill >= 3 && !enemy.cutUsed) {
      const ownWeak = weakestKiteLane(enemy);
      const foeStrong = strongestKiteLane(state.player);
      if (ownWeak >= 0 && foeStrong >= 0 &&
          state.player.lanes[foeStrong].atk + state.player.lanes[foeStrong].hp >= 11 &&
          enemy.lanes[ownWeak].atk <= 3) {
        cutTheString(state, enemy, ownWeak, foeStrong);
        return state.log;
      }
    }
  }
  if (state.aiStage === "attack") {
    const attack = bestAttack(state, enemy, skill);
    if (attack) {
      attackWithKite(state, enemy, attack.lane, attack.targetLane);
      return state.log;
    }
    state.aiStage = "done";
  }
  return null;
}

function weakestKiteLane(side) {
  let best = -1, score = 1e9;
  side.lanes.forEach((kite, lane) => {
    if (kite && kite.atk + kite.hp < score) { score = kite.atk + kite.hp; best = lane; }
  });
  return best;
}
function strongestKiteLane(side) {
  let best = -1, score = -1;
  side.lanes.forEach((kite, lane) => {
    if (kite && kite.atk + kite.hp > score) { score = kite.atk + kite.hp; best = lane; }
  });
  return best;
}

// Score every legal card play; smarter rivals value counters, gusts and legends.
export function bestCardPlay(state, side, skill) {
  const foe = side === state.player ? state.enemy : state.player;
  let best = null, bestScore = 0.5;
  side.hand.forEach((cardId, handIndex) => {
    const card = cardById(cardId);
    if (!canAfford(side, card)) return;
    if (card.kind === "kite") {
      side.lanes.forEach((occupant, lane) => {
        if (occupant) return;
        let score = card.atk + card.hp + card.cost * 0.6;
        const opposing = foe.lanes[lane];
        if (opposing && windCounters(card.suit, opposing.suit)) score += skill >= 2 ? 4 : 1;
        if (opposing && windCounters(opposing.suit, card.suit)) score -= skill >= 3 ? 3 : 0;
        if (card.suit === currentGust(state)) score += 2;
        if (card.suit === nextGust(state)) score += 1.2;
        if (card.keyword === "Swift") score += 1.5;
        if (!opposing) score += 1;
        if (score > bestScore) { bestScore = score; best = { kind: "kite", handIndex, lane }; }
      });
    } else if (card.effect === "mend") {
      const missing = side.maxLife - side.life;
      if (missing >= 4 && 3 + missing * 0.3 > bestScore) { bestScore = 3 + missing * 0.3; best = { kind: "maneuver", handIndex, lane: -1 }; }
    } else if (card.effect === "draw") {
      if (side.hand.length <= 4 && 4 > bestScore) { bestScore = 4; best = { kind: "maneuver", handIndex, lane: -1 }; }
    } else if (card.effect === "surge") {
      const ready = side.lanes.filter((k) => k && k.ready).length;
      if (ready >= 2 && ready * 2.4 > bestScore) { bestScore = ready * 2.4; best = { kind: "maneuver", handIndex, lane: -1 }; }
    } else if (card.effect === "blast" || card.effect === "rewind") {
      const lane = strongestKiteLane(foe);
      if (lane >= 0) {
        const target = foe.lanes[lane];
        const kills = card.effect === "blast" && target.hp <= 4;
        const score = kills ? 9 : card.effect === "rewind" ? target.atk + target.hp - 2 : 3;
        if (score > bestScore) { bestScore = score; best = { kind: "maneuver", handIndex, lane }; }
      }
    }
  });
  return best;
}

export function bestAttack(state, side, skill) {
  const foe = side === state.player ? state.enemy : state.player;
  let best = null, bestScore = -1e9;
  side.lanes.forEach((kite, lane) => {
    if (!kite || !kite.ready) return;
    const base = effectiveAttack(state, side, kite);
    // Face dive only through an empty opposing lane (lane blocking).
    if (!foe.lanes[lane]) {
      let faceScore = base * 1.15 + (foe.life <= base ? 100 : 0);
      if (foe.lanes.every((k) => !k)) faceScore += 2;
      if (faceScore > bestScore) { bestScore = faceScore; best = { lane, targetLane: -1 }; }
    }
    foe.lanes.forEach((defender, targetLane) => {
      if (!defender) return;
      const total = base + counterBonus(kite.suit, defender.suit);
      const kills = total >= defender.hp + (defender.keyword === "Sturdy" ? 1 : 0);
      const retaliation = kills ? 0 : Math.ceil(effectiveAttack(state, foe, defender) / 2);
      const dies = retaliation + (defender.keyword === "Thorns" ? 1 : 0) >= kite.hp;
      let score = kills ? 6 + defender.atk : total * 0.8;
      if (dies && !kills) score -= skill >= 2 ? 6 : 1;
      if (dies && kills && defender.atk <= kite.atk) score -= 3;
      if (score > bestScore) { bestScore = score; best = { lane, targetLane }; }
    });
  });
  return best;
}

// Greedy autopilot used by the headless play-test simulation.
export function greedyPlayerTakeOneAction(state) {
  if (state.phase !== "player") return null;
  const move = bestCardPlay(state, state.player, 4);
  if (move) {
    if (move.kind === "kite") playKiteCard(state, state.player, move.handIndex, move.lane);
    else playManeuverCard(state, state.player, move.handIndex, move.lane);
    return state.log;
  }
  const attack = bestAttack(state, state.player, 4);
  if (attack) {
    attackWithKite(state, state.player, attack.lane, attack.targetLane);
    return state.log;
  }
  return null;
}

// Full AI-vs-AI duel for balance/playability proof. Returns a summary.
export function simulateDuel(rival, seed) {
  const state = createDuel(rival, seed);
  let guard = 0;
  while (state.phase !== "over" && guard++ < 600) {
    if (state.phase === "player") {
      let inner = 0;
      while (greedyPlayerTakeOneAction(state) && state.phase === "player" && inner++ < 40) { /* play out */ }
      if (state.phase === "player") endPlayerTurn(state);
    } else if (state.phase === "rival") {
      let inner = 0;
      while (rivalTakeOneAction(state) && state.phase === "rival" && inner++ < 40) { /* play out */ }
      if (state.phase === "rival") beginNextPlayerTurn(state);
    }
  }
  return {
    winner: state.winner, turns: state.turn,
    playerLife: state.player.life, rivalLife: state.enemy.life,
    kitesCut: state.stats.kitesCut, biggestHit: state.stats.biggestHit,
  };
}
