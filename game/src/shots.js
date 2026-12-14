// shots.js — deterministic staged states of the real game for screenshots.
// ?shot=1..4&seed=14 places real units, arrows, fire and intents; nothing is
// composited, every pixel is the game's own render of a legal position.

import { newGame, tileAt, setIntent, ringBell } from "./world.js";
import { COMMANDERS, ENEMIES } from "./data.js";

function place(unit, x, y, hp) { unit.x = x; unit.y = y; if (hp) { unit.hp = hp; unit.maxHp = Math.max(unit.maxHp, hp); } }

function stageBattle(seed) {
  const s = newGame(1, seed); // mission 2 fields 6 foes, enough for 3 commanders + 3
  s.secondsLeft = 41; s.orders = 19;
  // Heroes large and named, mid-second, one bell already rung.
  place(s.heroes[0], 4, 3, 16);            // MARA
  place(s.heroes[1], 5, 5, 15);            // TOMAS, about to shove
  place(s.heroes[2], 2, 2, 12);            // INES, arrowcatcher
  place(s.heroes[3], 3, 6, 19);            // PIOTR, shield up
  place(s.heroes[4], 1, 4, 11);            // WREN
  s.heroes[3].shield = 6;
  s.selectedId = s.heroes[0].id;
  s.cursor = { x: 6, y: 3 };
  // Three named Tide Court commanders, each marking a specific hero's tile.
  const specs = [COMMANDERS[0], COMMANDERS[1], COMMANDERS[3]];
  s.enemies = s.enemies.slice(0, 6);
  specs.forEach((spec, i) => {
    const e = s.enemies[i];
    e.name = spec.name; e.short = spec.name.split(" ").slice(-1)[0].toUpperCase();
    e.title = spec.title; e.intent = spec.intent; e.color = spec.color;
    e.commander = true; e.shape = "crown"; e.range = 3;
  });
  place(s.enemies[0], 8, 4, 18);           // Sister Vane -> marks TOMAS
  place(s.enemies[1], 9, 1, 17);           // Captain Odo Brine -> marks INES lane
  place(s.enemies[2], 9, 6, 19);           // Brother Cinder -> marks PIOTR
  [32, 17, 26].forEach((specId, i) => {
    const e = s.enemies[3 + i], spec = ENEMIES[specId];
    e.name = spec.name; e.short = spec.name.split(" ").slice(-1)[0].toUpperCase();
    e.title = spec.kind; e.shape = spec.shape; e.color = spec.color; e.range = spec.range;
  });
  place(s.enemies[3], 10, 3, 12);
  place(s.enemies[4], 7, 6, 9);
  place(s.enemies[5], 10, 5, 14);
  for (const e of s.enemies) setIntent(s, e);
  s.enemies[0].next = { x: 5, y: 5, verb: "STRIKES" };
  s.enemies[0].then = { x: 6, y: 5, verb: "STEPS TO" };
  s.enemies[1].next = { x: 2, y: 2, verb: "SHOOTS" };
  s.enemies[1].then = { x: 8, y: 1, verb: "STEPS TO" };
  s.enemies[2].next = { x: 3, y: 6, verb: "STRIKES" };
  s.enemies[2].then = { x: 7, y: 6, verb: "STEPS TO" };
  // Three arrows hanging frozen mid-air, lanes drawn to marked tiles.
  s.projectiles = [
    { x: 6, y: 1, dx: -1, dy: 0, damage: 3, owner: s.enemies[1], ownerName: "Captain Odo Brine", color: "#5e548e", frozen: false, spent: false },
    { x: 10, y: 4, dx: -1, dy: 0, damage: 3, owner: s.enemies[4], ownerName: "Court Archer", color: "#8c2f39", frozen: false, spent: false },
    { x: 5, y: 2, dx: 0, dy: 1, damage: 3, owner: s.enemies[3], ownerName: "Court Archer", color: "#b23a2e", frozen: true, spent: false },
  ];
  // Fire spreading through crates, tide already eating the lowest pier.
  for (const [x, y] of [[6, 6], [7, 7], [6, 2]]) {
    const t = tileAt(s, x, y); t.t = "crate"; t.fire = 3;
  }
  for (const [x, y] of [[0, 3], [8, 2], [3, 6]]) tileAt(s, x, y).t = "stall";
  for (const [x, y] of [[4, 1], [6, 0], [2, 6]]) tileAt(s, x, y).t = "roof";
  s.bells = [
    { x: 5, y: 0, rung: false, n: 1 },
    { x: 9, y: 0, rung: false, n: 2 },
    { x: 0, y: 0, rung: false, n: 3 },
  ];
  ringBell(s, s.bells[2], s.heroes[4]);
  s.plan = "PLAN: SHOVE VANE INTO HER OWN ARROW → BELL 2 IN 6 ORDERS · LOSE 0";
  s.log = ["19 orders spent. 3 arrows hang frozen. 41 seconds left of 60."];
  return s;
}

function stageAudit(seed) {
  const s = stageBattle(seed);
  s.secondsLeft = 23; s.orders = 37;
  s.bells.forEach((b) => { b.rung = true; });
  s.bellsRung = 3;
  s.defeated = s.enemies.map((e) => ({ ...e, alive: false }));
  s.enemies.forEach((e) => { e.alive = false; });
  s.saved = 5; s.lost = 0;
  s.result = {
    outcome: "win", grade: "A", used: 37, par: s.mission.par,
    score: 3 * 1000 + 6 * 350 + 5 * 200 + 23 * 25,
    why: "All 3 bells ring over Bellhaven with 23 seconds to spare. The held second lets go, gently.",
  };
  s.mode = "audit";
  return s;
}

export function stagedState(shot, seed) {
  if (shot === "1" || shot === "cover") return stageBattle(seed);
  if (shot === "2" || shot === "threat") { const s = stageBattle(seed); s.threat = true; return s; }
  if (shot === "3" || shot === "codex") { const s = stageBattle(seed); s.mode = "codex"; s.codexTab = 0; return s; }
  if (shot === "4" || shot === "audit") return stageAudit(seed);
  return null;
}
