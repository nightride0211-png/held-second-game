// input.js — keyboard and mouse orders: select hero, move, abilities, views.

import { BOARD, buttons } from "./render.js";
import { COLS, ROWS, selected, unitAt, orderMove, orderAbility, orderWait, log } from "./world.js";
import { ORDERS } from "./data.js";
import { sfx } from "./audio.js";

export function attachInput(canvas, game) {
  canvas.addEventListener("pointerdown", (ev) => {
    const rect = canvas.getBoundingClientRect();
    const x = (ev.clientX - rect.left) * (canvas.width / rect.width);
    const y = (ev.clientY - rect.top) * (canvas.height / rect.height);
    handleClick(game, x, y);
  });
  window.addEventListener("keydown", (ev) => handleKey(game, ev));
}

function afterOrder(game, before) {
  const s = game.state;
  if (s.bellsRung > before.bells) sfx.bell();
  else if (s.result?.outcome === "win") sfx.win();
  else if (s.result?.outcome === "lose") sfx.lose();
  else if (s.projectiles.length > before.arrows) sfx.arrow();
  else sfx.order();
  game.dirty = true;
}
function snapshot(s) { return { bells: s.bellsRung, arrows: s.projectiles.length }; }

export function armOrder(game, index) {
  const s = game.state;
  if (ORDERS[index].family === "Second-Sight") {
    s.threat = !s.threat;
    log(s, s.threat ? "SECOND-SIGHT: every marked tile shown. +0 seconds." : "Second-sight off. The second is still held.");
    game.dirty = true;
    return;
  }
  s.armedOrder = s.armedOrder === index ? null : index;
  if (s.armedOrder !== null) log(s, `${ORDERS[index].name} armed: ${ORDERS[index].text}. Click a target.`);
  game.dirty = true;
}

export function clickTile(game, x, y) {
  const s = game.state;
  if (s.mode !== "battle" || s.result) return;
  s.cursor = { x, y };
  const hero = selected(s);
  const clicked = unitAt(s, x, y);
  const before = snapshot(s);
  if (s.armedOrder !== null) {
    const index = s.armedOrder;
    if (orderAbility(s, hero, index, x, y)) { s.armedOrder = null; sfx.shove(); afterOrder(game, before); }
    game.dirty = true;
    return;
  }
  if (clicked?.kind === "hero") {
    s.selectedId = clicked.id;
    log(s, `${clicked.name}, ${clicked.className}: move ${clicked.move}, range ${clicked.range}. Wants: ${clicked.want}.`);
    game.dirty = true;
    return;
  }
  if (clicked?.kind === "enemy") {
    log(s, `${clicked.name}${clicked.title ? ", " + clicked.title : ""}: HP ${clicked.hp}/${clicked.maxHp}, move ${clicked.move}, range ${clicked.range}. NEXT: ${clicked.next?.verb} ${clicked.next ? clicked.next.x + 1 + "," + (clicked.next.y + 1) : "—"}.`);
    game.dirty = true;
    return;
  }
  if (orderMove(s, hero, x, y)) afterOrder(game, before);
  game.dirty = true;
}

function handleClick(game, x, y) {
  const s = game.state;
  for (const b of buttons) {
    if (x >= b.x && x <= b.x + b.w && y >= b.y && y <= b.y + b.h) {
      if (b.action === "order") armOrder(game, b.data);
      else if (b.action === "codexTab") { s.codexTab = b.data; game.dirty = true; }
      else if (b.action === "mission") game.startMission(b.data);
      else if (b.action === "nextMission") game.startMission((s.mission.id + 1) % 144);
      return;
    }
  }
  const tx = Math.floor((x - BOARD.x) / BOARD.tile);
  const ty = Math.floor((y - BOARD.y) / BOARD.tile);
  if (tx >= 0 && ty >= 0 && tx < COLS && ty < ROWS) clickTile(game, tx, ty);
}

function cycleHero(game) {
  const s = game.state;
  const alive = s.heroes.filter((h) => h.alive);
  const i = alive.findIndex((h) => h.id === s.selectedId);
  const next = alive[(i + 1) % alive.length];
  s.selectedId = next.id;
  s.cursor = { x: next.x, y: next.y };
  log(s, `${next.name}: move ${next.move}, range ${next.range}. “${next.line}”`);
  game.dirty = true;
}

function handleKey(game, ev) {
  const s = game.state;
  const k = ev.key.toLowerCase();
  if (["arrowup", "arrowdown", "arrowleft", "arrowright", " ", "tab"].includes(k)) ev.preventDefault();
  if (k === "c") { s.mode = s.mode === "codex" ? "battle" : "codex"; game.dirty = true; return; }
  if (k === "m") { s.mode = s.mode === "missions" ? "battle" : "missions"; game.dirty = true; return; }
  if (k === "escape") { s.mode = s.result ? "audit" : "battle"; s.armedOrder = null; game.dirty = true; return; }
  if (k === "r" && s.mode === "audit") { game.startMission(s.mission.id); return; }
  if (k === "enter" && s.mode === "audit") { game.startMission((s.mission.id + 1) % 144); return; }
  if (s.mode !== "battle") {
    if (s.mode === "codex" && k >= "1" && k <= "6") { s.codexTab = Number(k) - 1; game.dirty = true; }
    return;
  }
  const moves = { arrowup: [0, -1], w: [0, -1], arrowdown: [0, 1], s: [0, 1], arrowleft: [-1, 0], a: [-1, 0], arrowright: [1, 0], d: [1, 0] };
  if (moves[k]) {
    s.cursor.x = Math.min(COLS - 1, Math.max(0, s.cursor.x + moves[k][0]));
    s.cursor.y = Math.min(ROWS - 1, Math.max(0, s.cursor.y + moves[k][1]));
    game.dirty = true;
  } else if (k === "enter") clickTile(game, s.cursor.x, s.cursor.y);
  else if (k === "tab") cycleHero(game);
  else if (k === " ") { const b = snapshot(s); orderWait(s); afterOrder(game, b); }
  else if (k === "t") armOrder(game, 7);
  else if (k >= "1" && k <= "8") armOrder(game, Number(k) - 1);
}
