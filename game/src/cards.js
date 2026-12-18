// LAYANG card catalogue: 4 wind suits on a counter wheel, 48 original cards,
// and the 6 rival kite-masters of the campaign ladder. All names are original.

export const WIND_SUITS = {
  north: { id: "north", name: "NORTH", icon: "▲", beats: "east", color: "#0e7c86", deep: "#083f4d", light: "#7fe7dc" },
  east: { id: "east", name: "EAST", icon: "▶", beats: "south", color: "#e08a1e", deep: "#7a4305", light: "#ffd98a" },
  south: { id: "south", name: "SOUTH", icon: "▼", beats: "west", color: "#d63a5c", deep: "#6e1229", light: "#ffb3c2" },
  west: { id: "west", name: "WEST", icon: "◀", beats: "north", color: "#6d4ac8", deep: "#311a6e", light: "#cdb8ff" },
};
export const SUIT_ORDER = ["north", "east", "south", "west"];

// Does wind `a` counter wind `b` on the wheel? (North>East>South>West>North)
export function windCounters(a, b) {
  return WIND_SUITS[a] && WIND_SUITS[a].beats === b;
}

const K = (suit, name, cost, atk, hp, rarity, keyword, text) =>
  ({ suit, name, cost, atk, hp, rarity, keyword, text, kind: "kite" });
const M = (suit, name, cost, rarity, effect, text, target) =>
  ({ suit, name, cost, atk: 0, hp: 0, rarity, keyword: "Maneuver", text, kind: "maneuver", effect, target });

// 9 kites + 3 maneuvers per suit = 48 cards. Keywords: Swift (attacks at once),
// Thorns (reflects 1), Lifedrain (heals you 1 on a face hit), Sturdy (takes -1).
const RAW_CARDS = [
  // ---- NORTH: cold rooftop wind, sturdy paper ----
  K("north", "Paper Sparrow", 1, 2, 2, "common", "Swift", "Swift — attacks the turn it launches."),
  K("north", "Roofline Runner", 2, 3, 3, "common", "", "A plain, honest rooftop kite."),
  K("north", "Chill Herald", 2, 2, 5, "common", "Sturdy", "Sturdy — takes 1 less damage."),
  K("north", "Frost-Tail Darter", 3, 4, 4, "rare", "Swift", "Swift — attacks the turn it launches."),
  K("north", "Granite Kite", 3, 3, 7, "rare", "Sturdy", "Sturdy — takes 1 less damage."),
  K("north", "Northwall Guardian", 4, 4, 8, "rare", "Thorns", "Thorns — attackers take 1 back."),
  K("north", "Aurora Serpent", 5, 6, 7, "epic", "Swift", "Swift — attacks the turn it launches."),
  K("north", "The Cold Bell", 6, 7, 9, "epic", "Sturdy", "Sturdy — takes 1 less damage."),
  K("north", "Sovereign of Still Air", 7, 9, 10, "legendary", "Thorns", "Thorns — attackers take 1 back."),
  M("north", "Mend the Paper", 2, "common", "mend", "Restore 5 integrity to your kite.", "none"),
  M("north", "Tailwind Ledger", 2, "common", "draw", "Draw 2 cards.", "none"),
  M("north", "Glacial Gust", 3, "rare", "blast", "Deal 4 damage to an enemy kite.", "enemyKite"),

  // ---- EAST: dawn gusts, fast and hungry ----
  K("east", "Dawn Skimmer", 1, 2, 1, "common", "Swift", "Swift — attacks the turn it launches."),
  K("east", "Marketplace Imp", 2, 3, 2, "common", "Swift", "Swift — attacks the turn it launches."),
  K("east", "Amber Falcon", 2, 3, 4, "common", "", "Painted with crushed marigold."),
  K("east", "Sunrise Lancer", 3, 5, 3, "rare", "Swift", "Swift — attacks the turn it launches."),
  K("east", "Honeywind Drifter", 3, 4, 5, "rare", "Lifedrain", "Lifedrain — face hits heal you 1."),
  K("east", "Copper Monsoon", 4, 5, 6, "rare", "", "Its string hums before rain."),
  K("east", "First-Light Duelist", 5, 7, 5, "epic", "Swift", "Swift — attacks the turn it launches."),
  K("east", "Ember Kite of East", 6, 8, 7, "epic", "Lifedrain", "Lifedrain — face hits heal you 1."),
  K("east", "Matriarch of Dawn", 7, 10, 8, "legendary", "Swift", "Swift — attacks the turn it launches."),
  M("east", "Gust Surge", 2, "common", "surge", "Your kites get +2 attack this turn.", "none"),
  M("east", "Second Breath", 1, "common", "draw", "Draw 2 cards.", "none"),
  M("east", "Dawn Ambush", 3, "rare", "blast", "Deal 4 damage to an enemy kite.", "enemyKite"),

  // ---- SOUTH: hot storm wind, glass-string brawlers ----
  K("south", "Cinder Moth", 1, 3, 1, "common", "", "Fragile, fearless, flammable."),
  K("south", "Glass-String Bully", 2, 4, 3, "common", "Thorns", "Thorns — attackers take 1 back."),
  K("south", "Stormcell Pup", 2, 3, 4, "common", "", "It chases thunder for fun."),
  K("south", "Scarlet Sawtail", 3, 5, 4, "rare", "Thorns", "Thorns — attackers take 1 back."),
  K("south", "Monsoon Bruiser", 4, 5, 7, "rare", "", "Built from sailcloth and spite."),
  K("south", "Vampire of the South", 4, 4, 6, "rare", "Lifedrain", "Lifedrain — face hits heal you 1."),
  K("south", "Typhoon Widow", 5, 7, 6, "epic", "Thorns", "Thorns — attackers take 1 back."),
  K("south", "Crimson Leviathan", 6, 8, 9, "epic", "", "Its shadow cools whole streets."),
  K("south", "Raja of the Red Storm", 7, 10, 10, "legendary", "Lifedrain", "Lifedrain — face hits heal you 1."),
  M("south", "Reel Them In", 3, "rare", "rewind", "Return an enemy kite to its owner's hand.", "enemyKite"),
  M("south", "Patch and Pray", 2, "common", "mend", "Restore 5 integrity to your kite.", "none"),
  M("south", "Storm Surge", 2, "common", "surge", "Your kites get +2 attack this turn.", "none"),

  // ---- WEST: dusk wind, tricksters and night flyers ----
  K("west", "Dusk Wisp", 1, 2, 2, "common", "Lifedrain", "Lifedrain — face hits heal you 1."),
  K("west", "Alley Cat Kite", 2, 3, 3, "common", "Swift", "Swift — attacks the turn it launches."),
  K("west", "Violet Nightjar", 2, 2, 4, "common", "Thorns", "Thorns — attackers take 1 back."),
  K("west", "Twilight Fencer", 3, 4, 5, "rare", "Swift", "Swift — attacks the turn it launches."),
  K("west", "Moonlit Mender", 3, 3, 6, "rare", "Lifedrain", "Lifedrain — face hits heal you 1."),
  K("west", "Indigo Trickster", 4, 5, 5, "rare", "Swift", "Swift — attacks the turn it launches."),
  K("west", "Starless Herald", 5, 6, 8, "epic", "Sturdy", "Sturdy — takes 1 less damage."),
  K("west", "The Violet Eclipse", 6, 8, 8, "epic", "Thorns", "Thorns — attackers take 1 back."),
  K("west", "Empress of Last Light", 7, 9, 11, "legendary", "Lifedrain", "Lifedrain — face hits heal you 1."),
  M("west", "Night Ledger", 2, "common", "draw", "Draw 2 cards.", "none"),
  M("west", "Vanishing Act", 3, "rare", "rewind", "Return an enemy kite to its owner's hand.", "enemyKite"),
  M("west", "Dusk Blessing", 2, "common", "mend", "Restore 5 integrity to your kite.", "none"),
];

export const CARD_CATALOG = RAW_CARDS.map((card, index) => ({ ...card, id: `card-${index}` }));

export function cardById(id) {
  return CARD_CATALOG.find((card) => card.id === id);
}

// A full 48-card deck: one copy of every card in the catalogue.
export function buildFullDeck(rng) {
  const deck = CARD_CATALOG.map((card) => card.id);
  shuffleInPlace(deck, rng);
  return deck;
}

// Later rivals fly richer decks: extra copies of rare/epic/legendary kites
// replace some commons, so the ladder genuinely gets harder.
export function buildRivalDeck(rival, rng) {
  const deck = CARD_CATALOG.map((card) => card.id);
  const premium = CARD_CATALOG.filter((c) => c.kind === "kite" && c.rarity !== "common").map((c) => c.id);
  for (let i = 0; i < rival.premiumSwaps; i++) {
    const slot = Math.floor(rng() * deck.length);
    deck[slot] = premium[Math.floor(rng() * premium.length)];
  }
  shuffleInPlace(deck, rng);
  return deck;
}

export function shuffleInPlace(list, rng) {
  for (let i = list.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [list[i], list[j]] = [list[j], list[i]];
  }
  return list;
}

// Deterministic RNG so screenshot scenes and simulations are reproducible.
export function seededRandom(seed) {
  let state = (seed >>> 0) || 1;
  return function nextRandom() {
    state = (state * 1664525 + 1013904223) >>> 0;
    return state / 4294967296;
  };
}

export const CAMPAIGN_RIVALS = [
  { id: "darma", name: "Darma", epithet: "the Rooftop Elder", face: "🧓", life: 24, skill: 1, premiumSwaps: 0, color: "#0e7c86", deep: "#083f4d", taunt: "Mind the tiles, young flyer." },
  { id: "sinta", name: "Sinta", epithet: "of the East Gust", face: "🌅", life: 27, skill: 2, premiumSwaps: 3, color: "#e08a1e", deep: "#7a4305", taunt: "Catch the dawn if you can." },
  { id: "bara", name: "Bara", epithet: "Glass-String Brawler", face: "🔥", life: 30, skill: 3, premiumSwaps: 6, color: "#d63a5c", deep: "#6e1229", taunt: "My string cuts first. Always." },
  { id: "laras", name: "Laras", epithet: "the Night Flyer", face: "🌙", life: 33, skill: 4, premiumSwaps: 9, color: "#6d4ac8", deep: "#311a6e", taunt: "You cannot cut what you cannot see." },
  { id: "wira", name: "Wira", epithet: "Storm-Caller of the Straits", face: "⛈️", life: 36, skill: 5, premiumSwaps: 12, color: "#274b8f", deep: "#12234d", taunt: "The monsoon flies for me." },
  { id: "ratna", name: "Ratna", epithet: "Queen of the Monsoon", face: "👑", life: 40, skill: 6, premiumSwaps: 16, color: "#8e2de2", deep: "#3d0a63", taunt: "Every wind in this sky is mine." },
];
