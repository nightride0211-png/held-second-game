// data.js — every countable system in THE HELD SECOND, generated from tables.
// 144 missions, 12 districts, 120 units, 240 abilities, 36 enemies,
// 12 commanders, 96 relics, 48 hazards: all real rows the game reads.

export const WORLD_RULE =
  "Time is frozen — nothing moves until you give an order, then EVERYTHING moves one second: arrows fly, fire spreads, the tide rises, and every enemy steps toward the tile it has already marked.";

export const DISTRICTS = [
  ["Bellhaven Quay", "Tide takes the lowest pier row every 8 seconds", 3, "#0e7c86"],
  ["Lantern Steps", "Lantern oil burns: fire jumps 2 tiles uphill", 3, "#e8871e"],
  ["The Drowned Market", "Stalls block arrows; shoved foes crash for +2", 2, "#c94f30"],
  ["Choir Roofs", "High tiles add +1 range; falling hurts", 3, "#7b5ea7"],
  ["Saltworks", "Salt pans slow every enemy step by one tile", 2, "#d9a441"],
  ["The Glass Arcade", "Frozen arrows reflect once off glass walls", 3, "#3aa6b9"],
  ["Widow's Causeway", "One bridge wide: shoves drown for +4", 2, "#2f6690"],
  ["Ember Docks", "Crates catch fire and burst after 3 seconds", 3, "#b23a2e"],
  ["The Sunken Court", "The Tide Court starts with arrows already loosed", 3, "#5e548e"],
  ["Gullspire", "Wind pushes every projectile one tile north", 2, "#4f9d69"],
  ["The Last Ferry", "The ferry deck drifts one tile every 5 seconds", 3, "#9c6644"],
  ["Secondhand Tower", "The great clock itself is the final bell", 3, "#8c2f39"],
].map(([name, rule, bells, color], i) => ({ id: i, name, rule, bells, color }));

const MISSION_WORDS_A = ["Frozen", "Borrowed", "Amber", "Silent", "Second", "Drowned", "Burning", "Held", "Narrow", "Golden", "Hollow", "Last"];
const MISSION_WORDS_B = ["Arrow", "Bell", "Tide", "Lantern", "Minute", "Harbour", "Order", "Pier", "Choir", "Second", "Gate", "Dawn"];
const OBJECTIVES = ["Ring every bell", "Defeat the Tide Court force", "Ring the bells, lose nobody", "Defeat the commander", "Ring 2 bells before second 30"];

export const MISSIONS = [];
for (let d = 0; d < 12; d++) {
  for (let m = 0; m < 12; m++) {
    const n = d * 12 + m;
    MISSIONS.push({
      id: n, district: d, number: m + 1,
      name: `${MISSION_WORDS_A[(d + m) % 12]} ${MISSION_WORDS_B[(d * 5 + m * 7) % 12]}`,
      objective: OBJECTIVES[n % OBJECTIVES.length],
      par: 34 + ((n * 7) % 22), seconds: 60,
      enemies: 5 + (n % 5), bells: DISTRICTS[d].bells,
      seed: 1400 + n * 37, grid: "11 x 8",
    });
  }
}

// 12 classes: silhouette shape, colour, stats, and the ability family they teach.
export const CLASSES = [
  ["Bellwarden", "bell", "#f2b705", 14, 3, 1, "Ring"],
  ["Tidewatcher", "wave", "#0e7c86", 11, 4, 3, "Second-Sight"],
  ["Arrowcatcher", "hand", "#e4572e", 12, 4, 2, "Freeze"],
  ["Shovehand", "fist", "#c94f30", 15, 3, 1, "Shove"],
  ["Hookrunner", "hook", "#7b5ea7", 10, 5, 3, "Hook"],
  ["Lanternist", "lantern", "#f08c00", 10, 3, 3, "Blast"],
  ["Shieldbearer", "shield", "#2f6690", 17, 2, 1, "Shield"],
  ["Swapper", "arrows", "#4f9d69", 11, 4, 4, "Swap"],
  ["Clockmason", "gear", "#9c6644", 12, 3, 2, "Freeze"],
  ["Gullcaller", "wing", "#3aa6b9", 9, 5, 4, "Dash"],
  ["Saltpriest", "cross", "#d9a441", 11, 3, 2, "Mend"],
  ["Minute-thief", "clock", "#8c2f39", 10, 5, 2, "Dash"],
].map(([name, shape, color, hp, move, range, family], i) =>
  ({ id: i, name, shape, color, hp, move, range, family }));

export const HOUSES = ["Voss", "Marlowe", "Ivers", "Quill", "Harbour", "Fen", "Alder", "Rook", "Sable", "Tern"];
const HOUSE_TRAIT = ["+2 HP by the bells", "+1 move on piers", "arrows stop one tile sooner", "+1 shove distance", "fire never spreads to them", "+1 range from roofs", "tide pushes, never drowns", "first order is free", "+2 blast damage", "marked tiles show one second earlier"];

// 120 unit types = 12 classes x 10 houses, each with its own stats and trait.
export const UNITS = [];
for (const cls of CLASSES) {
  for (let h = 0; h < 10; h++) {
    UNITS.push({
      id: cls.id * 10 + h, classId: cls.id, house: HOUSES[h],
      name: `${HOUSES[h]} ${cls.name}`, shape: cls.shape, color: cls.color,
      hp: cls.hp + (h % 3), move: cls.move + (h === 1 ? 1 : 0),
      range: cls.range + (h === 5 ? 1 : 0), trait: HOUSE_TRAIT[h], family: cls.family,
    });
  }
}

const ABILITY_VERBS = ["Hold", "Bend", "Borrow", "Still", "Turn", "Catch", "Push", "Pull", "Ring", "Break", "Mend", "Steal", "Freeze", "Spend", "Save", "Mark", "Shift", "Guard", "Loose", "Count"];
// 240 abilities = 12 classes x 20 named variants, each with power, range, charges.
export const ABILITIES = [];
for (const cls of CLASSES) {
  for (let v = 0; v < 20; v++) {
    ABILITIES.push({
      id: cls.id * 20 + v, classId: cls.id, family: cls.family,
      name: `${ABILITY_VERBS[v]} the ${MISSION_WORDS_B[(cls.id + v) % 12]}`,
      power: 2 + ((cls.id + v * 3) % 7), range: 1 + ((cls.id + v) % 4),
      charges: 1 + (v % 4), seconds: 1,
      text: `${cls.family}: power ${2 + ((cls.id + v * 3) % 7)}, range ${1 + ((cls.id + v) % 4)}, then the world moves 1 second`,
    });
  }
}

// The 8 orders on the ability bar: family, key, charges, measured payoff.
export const ORDERS = [
  { key: "1", name: "SHOVE", family: "Shove", charges: 6, color: "#c94f30", text: "Push a foe 2 tiles. Into its own arrow: +6" },
  { key: "2", name: "HOOK", family: "Hook", charges: 4, color: "#7b5ea7", text: "Drag a foe 2 tiles toward you" },
  { key: "3", name: "FREEZE", family: "Freeze", charges: 3, color: "#3aa6b9", text: "Stop one frozen arrow mid-air, forever" },
  { key: "4", name: "SWAP", family: "Swap", charges: 3, color: "#4f9d69", text: "Trade places with any ally in range 4" },
  { key: "5", name: "SHIELD", family: "Shield", charges: 4, color: "#2f6690", text: "An ally ignores the next 6 damage" },
  { key: "6", name: "BLAST", family: "Blast", charges: 3, color: "#f08c00", text: "Lantern burst: 4 damage, 3x3 tiles" },
  { key: "7", name: "MEND", family: "Mend", charges: 3, color: "#d9a441", text: "Heal an ally for 6 HP" },
  { key: "8", name: "SECOND-SIGHT", family: "Second-Sight", charges: 99, color: "#0e7c86", text: "See every marked tile. Costs 0 seconds" },
];

// 12 named Tide Court commanders, each with a readable intent pattern.
export const COMMANDERS = [
  ["Sister Vane", "Lancer of the Court", "Marks a tile, then lunges through it", "#8c2f39"],
  ["Captain Odo Brine", "Arrow-master", "Looses an arrow every second order", "#5e548e"],
  ["The Widow Salt", "Tide-speaker", "Raises the tide one row early", "#2f6690"],
  ["Brother Cinder", "Lantern-breaker", "Sets one crate alight each second", "#b23a2e"],
  ["Madame Quill", "Minute-counter", "Steals a second when her mark lands", "#7b5ea7"],
  ["Ser Gull", "Wind-rider", "Steps 2 tiles, marks where he lands", "#3aa6b9"],
  ["Old Father Hook", "Chain-warden", "Hooks the nearest hero one tile closer", "#9c6644"],
  ["The Bell Thief", "Silencer", "Runs for the nearest un-rung bell", "#c94f30"],
  ["Princess Foam", "Drowner", "Marks tiles the tide will take", "#0e7c86"],
  ["Judge Amber", "Sentence", "Marks the strongest hero, always", "#d9a441"],
  ["The Second Hand", "Clock's shadow", "Moves only when you do. So does he", "#343a40"],
  ["Queen Undertow", "The Tide Court", "Every intent, one second sooner", "#5a189a"],
].map(([name, title, intent, color], i) => ({ id: i, name, title, intent, color, hp: 16 + i, move: 3, range: 3 }));

const ENEMY_KINDS = [
  ["Tide Lancer", "lance", 9, 3, 1], ["Court Archer", "bow", 7, 2, 4],
  ["Brine Shield", "shield", 14, 2, 1], ["Ember Acolyte", "lantern", 8, 3, 3],
  ["Hook Warden", "hook", 10, 3, 2], ["Gull Skirmisher", "wing", 7, 4, 2],
  ["Salt Brute", "fist", 15, 2, 1], ["Minute Acolyte", "clock", 8, 3, 3],
];
const RANKS = ["", "Veteran ", "Gilded "];
// 36 enemy types = 12 commanders + 8 kinds x 3 ranks.
export const ENEMIES = [
  ...COMMANDERS.map((c) => ({ id: c.id, name: c.name, kind: c.title, shape: "crown", color: c.color, hp: c.hp, move: c.move, range: c.range, commander: true })),
  ...ENEMY_KINDS.flatMap(([kind, shape, hp, move, range], k) =>
    RANKS.map((rank, r) => ({
      id: 12 + k * 3 + r, name: rank + kind, kind, shape,
      color: ["#5e548e", "#8c2f39", "#b23a2e"][r],
      hp: hp + r * 3, move, range, commander: false,
    }))),
];

const RELIC_EFFECTS = [
  "first order each mission is free — time does not advance",
  "shoves push 3 tiles instead of 2",
  "frozen arrows stop one tile sooner",
  "fire never spreads onto a hero's tile",
  "the tide rises every 10 seconds, not 8",
  "bells ring from 2 tiles away",
  "marked tiles also show the second after",
  "Mara survives one fatal second at 1 HP",
  "blast leaves lantern fire behind",
  "swap also swaps shields",
  "healing also clears a mark",
  "every 10th order refunds a second",
];
const RELIC_THINGS = ["Second", "Bell", "Arrow", "Tide", "Lantern", "Minute", "Harbour", "Order"];
// 96 relics = 12 rule-changing effects x 8 named tiers.
export const RELICS = [];
for (let e = 0; e < 12; e++) {
  for (let t = 0; t < 8; t++) {
    RELICS.push({
      id: e * 8 + t, tier: t + 1, effect: RELIC_EFFECTS[e],
      name: `${["Cracked", "Bronze", "Silver", "Gilded", "Amber", "Glass", "Queen's", "First"][t]} ${RELIC_THINGS[(e + t) % 8]}`,
    });
  }
}

const HAZARD_KINDS = ["rising tide", "lantern fire", "frozen arrow lane", "cracked pier"];
// 48 hazards = 12 districts x 4, each with its one-second behaviour.
export const HAZARDS = [];
for (const d of DISTRICTS) {
  for (let k = 0; k < 4; k++) {
    HAZARDS.push({
      id: d.id * 4 + k, district: d.name, kind: HAZARD_KINDS[k],
      text: `${HAZARD_KINDS[k]} in ${d.name}: advances one tile per order given`,
    });
  }
}

// The named squad Mara leads, with wants the player can read.
export const HEROES = [
  { name: "MARA VOSS", short: "MARA", classId: 0, want: "Ring all 3 bells before the second ends", line: "Nobody move until I say. Then — everything moves." },
  { name: "TOMAS QUILL", short: "TOMAS", classId: 3, want: "Shove Sister Vane into her own arrow", line: "Say the word, Mara. I'll put him in the arrow's way." },
  { name: "INES FEN", short: "INES", classId: 2, want: "Catch every arrow the Court has loosed", line: "Three arrows hanging. I can hold one. Choose." },
  { name: "PIOTR ALDER", short: "PIOTR", classId: 6, want: "Stand between the tide and the bells", line: "Shield's up. The water can have me last." },
  { name: "WREN TERN", short: "WREN", classId: 9, want: "Reach Bell 3 before the pier goes under", line: "I can make the far bell in four orders. Count them." },
];

export const COUNTS = {
  missions: MISSIONS.length, districts: DISTRICTS.length, units: UNITS.length,
  abilities: ABILITIES.length, enemies: ENEMIES.length, commanders: COMMANDERS.length,
  relics: RELICS.length, hazards: HAZARDS.length,
};
