// world.js — the frozen second: state, orders, and the one-second tick.
// Every order the player gives advances the whole world exactly one second.

import { MISSIONS, DISTRICTS, CLASSES, HEROES, COMMANDERS, ENEMIES, ORDERS, RELICS } from "./data.js";

export const COLS = 11, ROWS = 8;

export function seededRandom(seed) {
  let s = seed >>> 0 || 1;
  return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };
}
export const key = (x, y) => x + "," + y;
export const inGrid = (x, y) => x >= 0 && y >= 0 && x < COLS && y < ROWS;
export const dist = (a, b) => Math.abs(a.x - b.x) + Math.abs(a.y - b.y);

let nextId = 1;
function makeUnit(kind, spec, x, y) {
  return {
    id: nextId++, kind, x, y, name: spec.name, short: spec.short || spec.name.split(" ").slice(-1)[0].toUpperCase(),
    classId: spec.classId ?? -1, shape: spec.shape || "crown", color: spec.color || "#8c2f39",
    hp: spec.hp, maxHp: spec.hp, move: spec.move, range: spec.range,
    shield: 0, alive: true, commander: !!spec.commander, title: spec.title || "",
    intent: spec.intent || "", next: null, then: null, speed: 3 + ((x * 7 + y * 3) % 5),
  };
}

export function newGame(missionId = 0, seedOverride = null) {
  const mission = MISSIONS[missionId % MISSIONS.length];
  const rand = seededRandom(seedOverride ?? mission.seed);
  const terrain = [];
  for (let y = 0; y < ROWS; y++) for (let x = 0; x < COLS; x++) {
    // A river splits the field west/east; one plank bridge crosses it.
    let t = "pier";
    if (y === ROWS - 1) t = "water";
    else if (x === 5) t = y === 3 ? "bridge" : "water";
    else if (x === 4 || x === 6) t = "sand";
    else if (rand() < 0.09) t = "crate";
    else if (rand() < 0.07) t = "roof";
    else if (rand() < 0.06) t = "stall";
    terrain.push({ x, y, t, fire: 0, tide: y === ROWS - 1 });
  }
  const state = {
    mode: "battle", mission, district: DISTRICTS[mission.district], rand,
    terrain, heroes: [], enemies: [], projectiles: [],
    bells: [], secondsLeft: mission.seconds, orders: 0, bellsRung: 0,
    selectedId: null, cursor: { x: 2, y: 4 }, armedOrder: null,
    charges: ORDERS.map((o) => o.charges), log: [], defeated: [],
    saved: 0, lost: 0, result: null, threat: false, codexTab: 0,
    plan: "", freeFirstOrder: (mission.id % RELICS.length) % 12 === 0, relic: RELICS[mission.id % RELICS.length],
  };
  const heroSpots = [[2, 4], [3, 5], [2, 2], [4, 4], [1, 6]];
  HEROES.forEach((h, i) => {
    const cls = CLASSES[h.classId];
    const u = makeUnit("hero", { ...h, shape: cls.shape, color: cls.color, hp: cls.hp + 6, move: cls.move, range: cls.range }, heroSpots[i][0], heroSpots[i][1]);
    u.want = h.want; u.line = h.line; u.className = cls.name;
    state.heroes.push(u);
  });
  state.selectedId = state.heroes[0].id;
  const foeSpots = [[8, 1], [9, 3], [8, 5], [10, 2], [9, 6], [7, 3], [10, 5], [7, 6]];
  for (let i = 0; i < mission.enemies; i++) {
    const spec = i === 0 ? { ...COMMANDERS[mission.id % 12], commander: true }
      : ENEMIES[12 + Math.floor(rand() * 24)];
    const u = makeUnit("enemy", spec, foeSpots[i][0], foeSpots[i][1]);
    state.enemies.push(u);
  }
  const bellSpots = [[0, 0], [3, 0], [8, 0], [10, 0]];
  for (let i = 0; i < mission.bells; i++) {
    state.bells.push({ x: bellSpots[i][0], y: bellSpots[i][1], rung: false, n: i + 1 });
  }
  for (const e of state.enemies) setIntent(state, e);
  log(state, `Mission ${mission.id + 1}: ${mission.name}. ${mission.objective} in ${mission.seconds} orders.`);
  return state;
}

export function tileAt(state, x, y) { return state.terrain[y * COLS + x]; }
export function unitAt(state, x, y) {
  return [...state.heroes, ...state.enemies].find((u) => u.alive && u.x === x && u.y === y) || null;
}
export function selected(state) { return state.heroes.find((u) => u.id === state.selectedId && u.alive) || state.heroes.find((u) => u.alive); }
export function log(state, text) { state.log.unshift(text); state.log = state.log.slice(0, 6); }

// Tiles a hero can reach this order: move range, blocked by crates/stalls/units.
export function moveTiles(state, unit) {
  const seen = new Map([[key(unit.x, unit.y), 0]]);
  const queue = [{ x: unit.x, y: unit.y, d: 0 }];
  while (queue.length) {
    const cur = queue.shift();
    if (cur.d >= unit.move) continue;
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const x = cur.x + dx, y = cur.y + dy;
      if (!inGrid(x, y) || seen.has(key(x, y))) continue;
      const t = tileAt(state, x, y);
      if (t.t === "crate" || t.t === "stall" || t.t === "water" || t.tide) continue;
      if (unitAt(state, x, y)) continue;
      seen.set(key(x, y), cur.d + 1);
      queue.push({ x, y, d: cur.d + 1 });
    }
  }
  seen.delete(key(unit.x, unit.y));
  return [...seen.keys()].map((k) => { const [x, y] = k.split(",").map(Number); return { x, y }; });
}

// Every tile some enemy has marked, or an arrow will cross next second.
export function threatenedTiles(state) {
  const marks = new Map();
  for (const e of state.enemies) {
    if (!e.alive) continue;
    if (e.next) marks.set(key(e.next.x, e.next.y), { x: e.next.x, y: e.next.y, by: e, when: "NEXT" });
    if (e.then && !marks.has(key(e.then.x, e.then.y)))
      marks.set(key(e.then.x, e.then.y), { x: e.then.x, y: e.then.y, by: e, when: "THEN" });
  }
  for (const p of state.projectiles) {
    for (let i = 1; i <= 2; i++) {
      const x = p.x + p.dx * i, y = p.y + p.dy * i;
      if (inGrid(x, y)) marks.set(key(x, y), { x, y, by: p.owner, when: "ARROW" });
    }
  }
  return [...marks.values()];
}

// An enemy telegraphs honestly: NEXT is where it will strike/step, THEN after.
export function setIntent(state, enemy) {
  const heroes = state.heroes.filter((h) => h.alive);
  if (!heroes.length) { enemy.next = enemy.then = null; return; }
  const target = heroes.slice().sort((a, b) => dist(enemy, a) - dist(enemy, b))[0];
  enemy.next = { x: target.x, y: target.y, verb: enemy.range > 1 ? "SHOOTS" : "STRIKES" };
  const step = stepToward(state, enemy, target);
  enemy.then = { x: step.x, y: step.y, verb: "STEPS TO" };
}

function stepToward(state, unit, target) {
  let best = { x: unit.x, y: unit.y }, bestD = dist(unit, target);
  for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
    const x = unit.x + dx, y = unit.y + dy;
    if (!inGrid(x, y)) continue;
    const t = tileAt(state, x, y);
    if (t.t === "crate" || t.t === "stall" || t.t === "water" || t.tide) continue;
    const occ = unitAt(state, x, y);
    if (occ && occ.id !== unit.id) continue;
    const d = Math.abs(x - target.x) + Math.abs(y - target.y);
    if (d < bestD) { bestD = d; best = { x, y }; }
  }
  return best;
}

export function damage(state, unit, amount, why) {
  if (!unit.alive) return 0;
  let dealt = amount;
  if (unit.shield > 0) { const soaked = Math.min(unit.shield, dealt); unit.shield -= soaked; dealt -= soaked; }
  unit.hp -= dealt;
  if (unit.hp <= 0) {
    unit.alive = false; unit.hp = 0;
    if (unit.kind === "enemy") { state.defeated.push(unit); log(state, `${unit.name} falls — ${why}.`); }
    else { state.lost++; log(state, `${unit.name} is lost — ${why}.`); }
  } else if (dealt > 0) log(state, `${unit.name} takes ${dealt} — ${why}. HP ${unit.hp}/${unit.maxHp}.`);
  return dealt;
}

// ---- the orders a player can give -------------------------------------------

export function orderMove(state, hero, x, y) {
  if (!moveTiles(state, hero).some((t) => t.x === x && t.y === y)) return false;
  hero.x = x; hero.y = y;
  const bell = state.bells.find((b) => !b.rung && b.x === x && b.y === y);
  if (bell) ringBell(state, bell, hero);
  log(state, `${hero.short} moves to ${x + 1},${y + 1}. The world moves one second.`);
  tickWorld(state);
  return true;
}

export function ringBell(state, bell, hero) {
  bell.rung = true; state.bellsRung++;
  log(state, `BELL ${bell.n} RINGS — ${hero.short} struck it. ${state.bellsRung}/${state.bells.length} bells.`);
}

export function orderAbility(state, hero, orderIndex, x, y) {
  const order = ORDERS[orderIndex];
  if (state.charges[orderIndex] <= 0) { log(state, `${order.name}: no charges left.`); return false; }
  const target = unitAt(state, x, y);
  const d = Math.abs(x - hero.x) + Math.abs(y - hero.y);
  let done = false;
  if (order.family === "Shove" && target?.kind === "enemy" && d <= 2) {
    const dx = Math.sign(x - hero.x), dy = Math.sign(y - hero.y);
    let pushed = 0;
    for (let i = 0; i < 2; i++) {
      const nx = target.x + dx, ny = target.y + dy;
      if (!inGrid(nx, ny) || unitAt(state, nx, ny)) break;
      target.x = nx; target.y = ny; pushed++;
      const t = tileAt(state, nx, ny);
      if (t.tide) { damage(state, target, 4, "shoved into the tide"); break; }
      if (t.fire) { damage(state, target, 3, "shoved into lantern fire"); break; }
    }
    const inArrowLane = state.projectiles.some((p) =>
      [1, 2].some((i) => p.x + p.dx * i === target.x && p.y + p.dy * i === target.y));
    if (inArrowLane && target.alive) damage(state, target, 6, "shoved into its own side's frozen arrow");
    else if (pushed) damage(state, target, 2, "shoved across the pier");
    log(state, `${hero.short} SHOVES ${target.name} ${pushed} tiles.`);
    done = true;
  } else if (order.family === "Hook" && target?.kind === "enemy" && d <= 4) {
    for (let i = 0; i < 2; i++) {
      const s = stepToward(state, target, hero);
      if (s.x === target.x && s.y === target.y) break;
      target.x = s.x; target.y = s.y;
    }
    damage(state, target, 2, "dragged by the hook");
    done = true;
  } else if (order.family === "Freeze") {
    const p = state.projectiles.find((pr) => Math.abs(pr.x - x) + Math.abs(pr.y - y) <= 1);
    if (p) { p.frozen = true; log(state, `${hero.short} FREEZES an arrow mid-air. It will never land.`); done = true; }
  } else if (order.family === "Swap" && target?.kind === "hero" && d <= 4) {
    [hero.x, target.x] = [target.x, hero.x]; [hero.y, target.y] = [target.y, hero.y];
    log(state, `${hero.short} and ${target.short} SWAP places inside the held second.`);
    done = true;
  } else if (order.family === "Shield" && target?.kind === "hero" && d <= 3) {
    target.shield += 6; log(state, `${target.short} gains a shield of 6.`); done = true;
  } else if (order.family === "Blast" && d <= 3) {
    for (const u of [...state.enemies, ...state.heroes]) {
      if (u.alive && Math.abs(u.x - x) <= 1 && Math.abs(u.y - y) <= 1)
        damage(state, u, u.kind === "enemy" ? 4 : 1, "lantern blast");
    }
    const t = tileAt(state, x, y); if (t.t === "crate") t.fire = 3;
    log(state, `${hero.short} bursts a lantern at ${x + 1},${y + 1}: 4 damage in 3x3.`);
    done = true;
  } else if (order.family === "Mend" && target?.kind === "hero" && d <= 3) {
    target.hp = Math.min(target.maxHp, target.hp + 6);
    log(state, `${target.short} mended to ${target.hp}/${target.maxHp} HP.`); done = true;
  }
  if (!done) { log(state, `${order.name}: pick a legal target. Nothing spent.`); return false; }
  state.charges[orderIndex]--;
  tickWorld(state);
  return true;
}

export function orderWait(state) {
  log(state, "Mara holds her tongue. The second still advances.");
  tickWorld(state);
  return true;
}

// ---- the tick: everything moves one second ----------------------------------

export function tickWorld(state) {
  if (state.result) return;
  state.orders++;
  if (state.freeFirstOrder && state.orders === 1) {
    log(state, "Relic: the first order was free — time did not advance.");
  } else state.secondsLeft--;

  // 1. Frozen arrows fly two tiles along their drawn lane.
  for (const p of state.projectiles) {
    if (p.frozen || p.spent) continue;
    for (let i = 0; i < 2; i++) {
      p.x += p.dx; p.y += p.dy;
      if (!inGrid(p.x, p.y)) { p.spent = true; break; }
      const hit = unitAt(state, p.x, p.y);
      if (hit) { damage(state, hit, p.damage, `a frozen arrow from ${p.ownerName}`); p.spent = true; break; }
      const t = tileAt(state, p.x, p.y);
      if (t.t === "crate" || t.t === "stall") { p.spent = true; log(state, "An arrow thuds into a stall."); break; }
    }
  }
  state.projectiles = state.projectiles.filter((p) => !p.spent);

  // 2. Lantern fire spreads one tile and burns whoever stands in it.
  const newFire = [];
  for (const t of state.terrain) {
    if (!t.fire) continue;
    t.fire--;
    const u = unitAt(state, t.x, t.y);
    if (u) damage(state, u, 2, "lantern fire");
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const x = t.x + dx, y = t.y + dy;
      if (inGrid(x, y) && tileAt(state, x, y).t === "crate" && !tileAt(state, x, y).fire)
        newFire.push(tileAt(state, x, y));
    }
  }
  for (const t of newFire) { t.fire = 3; log(state, "Fire spreads to a crate."); }

  // 3. The tide rises one row every 8 seconds.
  if (state.orders % 8 === 0) {
    const row = ROWS - 1 - state.orders / 8;
    if (row >= 0) {
      for (let x = 0; x < COLS; x++) tileAt(state, x, row).tide = true;
      log(state, `THE TIDE RISES — row ${row + 1} goes under.`);
      for (const u of [...state.heroes, ...state.enemies])
        if (u.alive && u.y === row) damage(state, u, 3, "the rising tide");
    }
  }

  // 4. Every enemy acts on the intent it already showed you.
  for (const e of state.enemies) {
    if (!e.alive) continue;
    const heroes = state.heroes.filter((h) => h.alive);
    if (!heroes.length) break;
    const target = heroes.slice().sort((a, b) => dist(e, a) - dist(e, b))[0];
    const d = dist(e, target);
    if (e.range > 1 && d <= e.range && d > 1 && state.orders % 2 === 0) {
      const dx = Math.sign(target.x - e.x), dy = Math.sign(target.y - e.y);
      state.projectiles.push({
        x: e.x, y: e.y, dx: dx || 0, dy: dx ? 0 : dy, damage: 2,
        owner: e, ownerName: e.name, color: e.color, frozen: false, spent: false,
      });
      log(state, `${e.name} looses an arrow at ${target.short}. It hangs, frozen, until your next order.`);
    } else if (e.range === 1 && e.next && unitAt(state, e.next.x, e.next.y)?.kind === "hero" && d === 1) {
      // The strike lands only on the tile it marked: step off the mark, live.
      damage(state, unitAt(state, e.next.x, e.next.y), 2, `${e.name}'s marked strike`);
    } else {
      const s = stepToward(state, e, target);
      e.x = s.x; e.y = s.y;
    }
    setIntent(state, e);
  }

  checkEnd(state);
}

export function checkEnd(state) {
  if (state.result) return;
  const mara = state.heroes[0];
  const foesLeft = state.enemies.filter((e) => e.alive).length;
  state.saved = state.heroes.filter((h) => h.alive).length;
  let outcome = null, why = "";
  if (state.bellsRung >= state.bells.length) { outcome = "win"; why = `All ${state.bells.length} bells ring over Bellhaven.`; }
  else if (foesLeft === 0) { outcome = "win"; why = "The Tide Court force is defeated. The map ends in silence."; }
  else if (!mara.alive) { outcome = "lose"; why = "Mara Voss falls. Nobody holds the second now."; }
  else if (state.secondsLeft <= 0) { outcome = "lose"; why = "The second hand completes its circle. The tide takes the city."; }
  if (!outcome) return;
  const used = state.orders, par = state.mission.par;
  const grade = outcome === "lose" ? "F" : used <= par - 8 ? "S" : used <= par ? "A" : used <= par + 10 ? "B" : "C";
  const score = Math.max(0, state.bellsRung * 1000 + state.defeated.length * 350 +
    state.saved * 200 + state.secondsLeft * 25 - state.lost * 400);
  state.result = { outcome, why, grade, score, used, par };
  state.mode = "audit";
  log(state, why);
}

export function turnOrder(state) {
  return [...state.heroes, ...state.enemies]
    .filter((u) => u.alive)
    .sort((a, b) => b.speed - a.speed || a.id - b.id);
}
