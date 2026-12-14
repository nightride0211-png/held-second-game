// render.js — draws the frozen battlefield: board, units, marked tiles,
// frozen arrows, the clock, intents, ability bar and giant scale numbers.

import { COLS, ROWS, tileAt, unitAt, selected, moveTiles, threatenedTiles, turnOrder } from "./world.js";
import { ORDERS, COUNTS, WORLD_RULE } from "./data.js";

export const W = 1280, H = 720;
export const BOARD = { x: 16, y: 58, tile: 58 };
export const INK = "#17233b", PAPER = "#fff8ea", GOLD = "#f2b705", TEAL = "#0e7c86", RED = "#c1272d";
export const buttons = [];
export function addButton(x, y, w, h, action, data) { buttons.push({ x, y, w, h, action, data }); }

export function rr(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r); ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r); ctx.closePath();
}
export function txt(ctx, text, x, y, size, color = INK, align = "left", weight = 800) {
  ctx.fillStyle = color; ctx.textAlign = align; ctx.textBaseline = "middle";
  ctx.font = `${weight} ${size}px system-ui, "Segoe UI", sans-serif`;
  ctx.fillText(text, x, y);
}
export function wrap(ctx, text, x, y, maxW, size, color = INK, lineH = null, weight = 700) {
  ctx.font = `${weight} ${size}px system-ui, "Segoe UI", sans-serif`;
  const words = text.split(" "); let line = "", lines = 0;
  for (const word of words) {
    if (ctx.measureText(line + word).width > maxW && line) {
      txt(ctx, line.trim(), x, y + lines * (lineH || size + 4), size, color, "left", weight);
      line = ""; lines++;
    }
    line += word + " ";
  }
  if (line.trim()) { txt(ctx, line.trim(), x, y + lines * (lineH || size + 4), size, color, "left", weight); lines++; }
  return lines;
}
export function panel(ctx, x, y, w, h, fill = PAPER, border = "#d8c9a3") {
  ctx.save(); ctx.shadowColor = "rgba(23,35,59,.18)"; ctx.shadowBlur = 6; ctx.shadowOffsetY = 2;
  rr(ctx, x, y, w, h, 12); ctx.fillStyle = fill; ctx.fill(); ctx.restore();
  rr(ctx, x, y, w, h, 12); ctx.strokeStyle = border; ctx.lineWidth = 2; ctx.stroke();
}

// One distinct silhouette per class, so classes read at thumbnail size.
export function drawShape(ctx, shape, x, y, s, color) {
  ctx.save(); ctx.translate(x, y); ctx.fillStyle = color; ctx.strokeStyle = color;
  ctx.lineWidth = Math.max(2, s / 7); ctx.lineCap = "round"; ctx.lineJoin = "round";
  const u = s / 2;
  ctx.beginPath();
  if (shape === "bell") { ctx.moveTo(-u * .7, u * .6); ctx.quadraticCurveTo(-u * .7, -u * .8, 0, -u * .9); ctx.quadraticCurveTo(u * .7, -u * .8, u * .7, u * .6); ctx.closePath(); ctx.fill(); ctx.beginPath(); ctx.arc(0, u * .85, u * .28, 0, 7); ctx.fill(); }
  else if (shape === "wave") { for (let i = -1; i <= 1; i++) { ctx.beginPath(); ctx.arc(i * u * .62, i % 2 ? -u * .3 : u * .25, u * .42, Math.PI, 0); ctx.stroke(); } }
  else if (shape === "shield") { ctx.moveTo(0, -u); ctx.lineTo(u * .8, -u * .6); ctx.lineTo(u * .8, u * .2); ctx.quadraticCurveTo(u * .8, u * .8, 0, u); ctx.quadraticCurveTo(-u * .8, u * .8, -u * .8, u * .2); ctx.lineTo(-u * .8, -u * .6); ctx.closePath(); ctx.fill(); }
  else if (shape === "crown") { ctx.moveTo(-u, u * .7); ctx.lineTo(-u, -u * .5); ctx.lineTo(-u * .35, u * .05); ctx.lineTo(0, -u); ctx.lineTo(u * .35, u * .05); ctx.lineTo(u, -u * .5); ctx.lineTo(u, u * .7); ctx.closePath(); ctx.fill(); }
  else if (shape === "lantern") { rr(ctx, -u * .55, -u * .8, u * 1.1, u * 1.6, 4); ctx.fill(); ctx.fillStyle = "#fff3c4"; ctx.beginPath(); ctx.arc(0, 0, u * .34, 0, 7); ctx.fill(); }
  else if (shape === "hook") { ctx.arc(0, u * .25, u * .62, Math.PI * .1, Math.PI * 1.5); ctx.stroke(); ctx.beginPath(); ctx.moveTo(0, -u); ctx.lineTo(0, -u * .35); ctx.stroke(); }
  else if (shape === "fist" || shape === "hand") { rr(ctx, -u * .7, -u * .45, u * 1.4, u * 1.25, u * .4); ctx.fill(); for (let i = -1; i <= 1; i++) { ctx.beginPath(); ctx.arc(i * u * .45, -u * .55, u * .26, 0, 7); ctx.fill(); } }
  else if (shape === "arrows") { ctx.moveTo(-u, -u * .4); ctx.lineTo(u * .5, -u * .4); ctx.moveTo(u * .1, -u * .8); ctx.lineTo(u * .6, -u * .4); ctx.lineTo(u * .1, 0); ctx.moveTo(u, u * .45); ctx.lineTo(-u * .5, u * .45); ctx.moveTo(-u * .1, u * .05); ctx.lineTo(-u * .6, u * .45); ctx.lineTo(-u * .1, u * .85); ctx.stroke(); }
  else if (shape === "gear") { for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4; ctx.beginPath(); ctx.moveTo(Math.cos(a) * u * .55, Math.sin(a) * u * .55); ctx.lineTo(Math.cos(a) * u, Math.sin(a) * u); ctx.stroke(); } ctx.beginPath(); ctx.arc(0, 0, u * .55, 0, 7); ctx.fill(); }
  else if (shape === "wing") { ctx.moveTo(-u, u * .7); ctx.quadraticCurveTo(-u * .2, -u, u, -u * .8); ctx.quadraticCurveTo(u * .3, -u * .1, u * .55, u * .25); ctx.quadraticCurveTo(0, u * .1, -u * .35, u * .55); ctx.closePath(); ctx.fill(); }
  else if (shape === "cross") { rr(ctx, -u * .28, -u, u * .56, u * 2, 3); ctx.fill(); rr(ctx, -u * .8, -u * .45, u * 1.6, u * .56, 3); ctx.fill(); }
  else if (shape === "clock") { ctx.beginPath(); ctx.arc(0, 0, u * .9, 0, 7); ctx.stroke(); ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(0, -u * .65); ctx.moveTo(0, 0); ctx.lineTo(u * .5, u * .2); ctx.stroke(); }
  else if (shape === "lance") { ctx.moveTo(-u * .8, u * .9); ctx.lineTo(u * .55, -u * .45); ctx.stroke(); ctx.beginPath(); ctx.moveTo(u * .35, -u); ctx.lineTo(u, -u * .95); ctx.lineTo(u * .9, -u * .3); ctx.closePath(); ctx.fill(); }
  else if (shape === "bow") { ctx.arc(-u * .25, 0, u * .95, -Math.PI / 2.4, Math.PI / 2.4); ctx.stroke(); ctx.beginPath(); ctx.moveTo(u * .55, -u * .82); ctx.lineTo(u * .55, u * .82); ctx.moveTo(-u, 0); ctx.lineTo(u * .8, 0); ctx.stroke(); }
  else { ctx.arc(0, 0, u * .8, 0, 7); ctx.fill(); }
  ctx.restore();
}

export function drawPortrait(ctx, unit, x, y, r) {
  ctx.beginPath(); ctx.arc(x, y, r, 0, 7);
  ctx.fillStyle = unit.color; ctx.fill();
  ctx.lineWidth = 3; ctx.strokeStyle = unit.kind === "hero" ? GOLD : "#fff"; ctx.stroke();
  ctx.beginPath(); ctx.arc(x, y - r * .12, r * .46, 0, 7); ctx.fillStyle = "#ffd9b3"; ctx.fill();
  ctx.beginPath(); ctx.arc(x, y - r * .34, r * .48, Math.PI, 0); ctx.fillStyle = unit.color; ctx.fill();
  drawShape(ctx, unit.shape, x, y + r * .52, r * .72, "#ffffff");
}

function tileXY(x, y) { return { px: BOARD.x + x * BOARD.tile, py: BOARD.y + y * BOARD.tile }; }
export function tileCenter(x, y) { const { px, py } = tileXY(x, y); return { x: px + BOARD.tile / 2, y: py + BOARD.tile / 2 }; }

function drawTerrain(ctx, state) {
  const t = BOARD.tile;
  for (const tile of state.terrain) {
    const { px, py } = tileXY(tile.x, tile.y);
    const checker = (tile.x + tile.y) % 2 === 0;
    if (tile.tide || tile.t === "water") {
      const g = ctx.createLinearGradient(px, py, px, py + t);
      g.addColorStop(0, "#1b9aaa"); g.addColorStop(1, "#0b5e6b");
      ctx.fillStyle = g; ctx.fillRect(px, py, t, t);
      ctx.strokeStyle = "rgba(255,255,255,.75)"; ctx.lineWidth = 2.5;
      for (let i = 0; i < 2; i++) {
        ctx.beginPath();
        const wy = py + 16 + i * 22 + ((tile.x * 7) % 5);
        ctx.arc(px + 14, wy, 9, Math.PI, 0); ctx.arc(px + 34, wy, 9, Math.PI, 0); ctx.stroke();
      }
    } else if (tile.t === "roof") {
      ctx.fillStyle = checker ? "#8d7bb8" : "#7b68a6"; ctx.fillRect(px, py, t, t);
      ctx.strokeStyle = "rgba(255,255,255,.35)"; ctx.lineWidth = 2;
      for (let i = 1; i < 4; i++) { ctx.beginPath(); ctx.moveTo(px, py + i * 14); ctx.lineTo(px + t, py + i * 14); ctx.stroke(); }
    } else {
      ctx.fillStyle = checker ? "#f4cf8e" : "#eab676"; ctx.fillRect(px, py, t, t);
      ctx.strokeStyle = "rgba(46,90,32,.4)"; ctx.lineWidth = 1.5;
      ctx.beginPath(); ctx.moveTo(px, py + t / 2); ctx.lineTo(px + t, py + t / 2); ctx.stroke();
    }
    ctx.strokeStyle = "rgba(23,35,59,.28)"; ctx.lineWidth = 1.5; ctx.strokeRect(px, py, t, t);
    if (tile.t === "crate") {
      rr(ctx, px + 7, py + 9, t - 14, t - 16, 4); ctx.fillStyle = "#a9713d"; ctx.fill();
      ctx.strokeStyle = "#6e451f"; ctx.lineWidth = 3; ctx.stroke();
      ctx.beginPath(); ctx.moveTo(px + 9, py + 11); ctx.lineTo(px + t - 9, py + t - 9);
      ctx.moveTo(px + t - 9, py + 11); ctx.lineTo(px + 9, py + t - 9); ctx.stroke();
    }
    if (tile.t === "stall") {
      for (let i = 0; i < 4; i++) { ctx.fillStyle = i % 2 ? "#fff8ea" : "#c94f30"; ctx.fillRect(px + 4 + i * 13, py + 6, 13, 16); }
      ctx.fillStyle = "#7a4a21"; ctx.fillRect(px + 8, py + 24, t - 16, t - 30);
      txt(ctx, "STALL", px + t / 2, py + t - 10, 10, "#ffe9c4", "center");
    }
    if (tile.fire) {
      for (let i = 0; i < 3; i++) {
        const fx = px + 14 + i * 15, fh = 26 + ((tile.x + i * 3) % 12);
        ctx.beginPath(); ctx.moveTo(fx - 8, py + t - 6);
        ctx.quadraticCurveTo(fx - 9, py + t - fh * .6, fx, py + t - fh);
        ctx.quadraticCurveTo(fx + 9, py + t - fh * .6, fx + 8, py + t - 6);
        ctx.closePath(); ctx.fillStyle = i === 1 ? "#ffb703" : "#fb6107"; ctx.fill();
      }
    }
  }
  // Harbour bells: big, golden, labelled.
  for (const bell of state.bells) {
    const c = tileCenter(bell.x, bell.y);
    ctx.beginPath(); ctx.arc(c.x, c.y - 2, 24, 0, 7);
    ctx.fillStyle = bell.rung ? "#2a9d8f" : "#fff3c4"; ctx.fill();
    ctx.lineWidth = 3.5; ctx.strokeStyle = bell.rung ? "#14532d" : "#b45309"; ctx.stroke();
    drawShape(ctx, "bell", c.x, c.y - 6, 30, bell.rung ? "#ffffff" : "#d97706");
    txt(ctx, bell.rung ? `BELL ${bell.n} ✓` : `BELL ${bell.n}`, c.x, c.y + 20, 12, bell.rung ? "#14532d" : "#7c2d12", "center");
  }
}

function drawMarksAndMoves(ctx, state) {
  const t = BOARD.tile;
  const hero = selected(state);
  if (hero && state.mode === "battle") {
    for (const m of moveTiles(state, hero)) {
      const { px, py } = tileXY(m.x, m.y);
      ctx.fillStyle = "rgba(14,124,134,.38)"; ctx.fillRect(px + 2, py + 2, t - 4, t - 4);
      ctx.beginPath(); ctx.arc(px + t / 2, py + t / 2, 5, 0, 7); ctx.fillStyle = "#e0fbfc"; ctx.fill();
    }
    // Range diamond around the selected hero.
    const c = tileCenter(hero.x, hero.y), r = hero.range * t;
    ctx.beginPath(); ctx.moveTo(c.x, c.y - r); ctx.lineTo(c.x + r, c.y);
    ctx.lineTo(c.x, c.y + r); ctx.lineTo(c.x - r, c.y); ctx.closePath();
    ctx.strokeStyle = "rgba(242,183,5,.95)"; ctx.lineWidth = 3; ctx.setLineDash([8, 6]); ctx.stroke(); ctx.setLineDash([]);
  }
  for (const mark of threatenedTiles(state)) {
    const { px, py } = tileXY(mark.x, mark.y);
    ctx.fillStyle = mark.when === "NEXT" ? "rgba(193,39,45,.42)" : "rgba(251,97,7,.30)";
    ctx.fillRect(px + 2, py + 2, t - 4, t - 4);
    ctx.strokeStyle = mark.when === "NEXT" ? RED : "#fb6107"; ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(px + 8, py + 8); ctx.lineTo(px + t - 8, py + t - 8);
    ctx.moveTo(px + t - 8, py + 8); ctx.lineTo(px + 8, py + t - 8); ctx.stroke();
    // No text pill: red X = next order, orange X = the one after (panel explains).
  }
  // Cursor.
  const { px, py } = tileXY(state.cursor.x, state.cursor.y);
  ctx.strokeStyle = "#ffffff"; ctx.lineWidth = 4; ctx.strokeRect(px + 3, py + 3, t - 6, t - 6);
  ctx.strokeStyle = INK; ctx.lineWidth = 1.6; ctx.strokeRect(px + 6, py + 6, t - 12, t - 12);
}

function drawArrow(ctx, x1, y1, x2, y2, color, width, dashed) {
  const a = Math.atan2(y2 - y1, x2 - x1);
  ctx.save(); ctx.strokeStyle = color; ctx.fillStyle = color; ctx.lineWidth = width;
  ctx.lineCap = "round"; if (dashed) ctx.setLineDash([7, 6]);
  ctx.beginPath(); ctx.moveTo(x1, y1);
  ctx.quadraticCurveTo((x1 + x2) / 2, Math.min(y1, y2) - 26, x2, y2); ctx.stroke();
  ctx.setLineDash([]);
  ctx.beginPath(); ctx.moveTo(x2, y2);
  ctx.lineTo(x2 - Math.cos(a - .45) * 17, y2 - Math.sin(a - .45) * 17);
  ctx.lineTo(x2 - Math.cos(a + .45) * 17, y2 - Math.sin(a + .45) * 17);
  ctx.closePath(); ctx.fill(); ctx.restore();
}

const intentLabels = [];
function drawIntentArrows(ctx, state) {
  intentLabels.length = 0;
  const commanders = state.enemies.filter((e) => e.alive && e.commander);
  const shown = (commanders.length ? commanders : state.enemies.filter((e) => e.alive)).slice(0, 3);
  for (const e of shown) {
    if (!e.next) continue;
    const from = tileCenter(e.x, e.y), to = tileCenter(e.next.x, e.next.y);
    drawArrow(ctx, from.x, from.y - 14, to.x, to.y - 8, e.color, 5.5, false);
    const mx = (from.x + to.x) / 2, my = Math.min(from.y, to.y) - 38;
    intentLabels.push({ text: `${e.short} ${e.next.verb}`, x: mx, y: my, color: e.color });
    if (e.then) {
      const then = tileCenter(e.then.x, e.then.y);
      drawArrow(ctx, from.x, from.y + 12, then.x, then.y + 6, e.color, 3, true);
    }
  }
  // Frozen arrows hanging mid-air, with their lane drawn to the marked tile.
  for (const p of state.projectiles) {
    const c = tileCenter(p.x, p.y);
    const end = tileCenter(Math.min(COLS - 1, Math.max(0, p.x + p.dx * 2)),
      Math.min(ROWS - 1, Math.max(0, p.y + p.dy * 2)));
    ctx.save(); ctx.strokeStyle = "rgba(193,39,45,.75)"; ctx.lineWidth = 3; ctx.setLineDash([6, 6]);
    ctx.beginPath(); ctx.moveTo(c.x, c.y); ctx.lineTo(end.x, end.y); ctx.stroke(); ctx.restore();
    ctx.save(); ctx.translate(c.x, c.y); ctx.rotate(Math.atan2(p.dy, p.dx));
    ctx.strokeStyle = "#5b3a1e"; ctx.lineWidth = 4; ctx.lineCap = "round";
    ctx.beginPath(); ctx.moveTo(-20, 0); ctx.lineTo(14, 0); ctx.stroke();
    ctx.fillStyle = "#e5e7eb"; ctx.beginPath(); ctx.moveTo(24, 0); ctx.lineTo(11, -6); ctx.lineTo(11, 6); ctx.closePath(); ctx.fill();
    ctx.fillStyle = RED; ctx.beginPath(); ctx.moveTo(-20, 0); ctx.lineTo(-30, -8); ctx.lineTo(-27, 0); ctx.lineTo(-30, 8); ctx.closePath(); ctx.fill();
    ctx.restore();
    if (p.frozen) {
      txt(ctx, "❄", c.x + 17, c.y - 17, 15, "#075985", "center");
      ctx.strokeStyle = "#7dd3fc"; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.arc(c.x, c.y, 19, 0, 7); ctx.stroke();
    }
  }
}

// Commander intent labels, drawn last so no figure ever clips them.
function drawIntentLabels(ctx) {
  for (const l of intentLabels) {
    ctx.font = "800 11.5px system-ui, sans-serif";
    const w = ctx.measureText(l.text).width + 16;
    const bx = Math.max(16, Math.min(640 - w, l.x - w / 2));
    const by = Math.max(58, l.y - 10);
    rr(ctx, bx, by, w, 20, 6); ctx.fillStyle = l.color; ctx.fill();
    ctx.strokeStyle = "#ffffff"; ctx.lineWidth = 2; ctx.stroke();
    txt(ctx, l.text, bx + w / 2, by + 10.5, 11.5, "#ffffff", "center");
  }
}

function drawUnit(ctx, state, unit) {
  const c = tileCenter(unit.x, unit.y);
  const isSel = unit.id === state.selectedId;
  const hero = unit.kind === "hero";
  // Ground shadow + selection ring, both inside the tile.
  ctx.beginPath(); ctx.ellipse(c.x, c.y + 17, 24, 7, 0, 0, 7);
  ctx.fillStyle = "rgba(23,35,59,.32)"; ctx.fill();
  if (isSel) {
    ctx.beginPath(); ctx.arc(c.x, c.y - 1, 27, 0, 7);
    ctx.strokeStyle = "#ffffff"; ctx.lineWidth = 5; ctx.stroke();
    ctx.strokeStyle = GOLD; ctx.lineWidth = 3; ctx.stroke();
  }
  // Big head-and-shoulders figure filling the tile: cloak, hood/hat, face.
  ctx.beginPath();
  ctx.moveTo(c.x - 23, c.y + 16);
  ctx.quadraticCurveTo(c.x - 24, c.y - 4, c.x - 13, c.y - 9);
  ctx.lineTo(c.x + 13, c.y - 9);
  ctx.quadraticCurveTo(c.x + 24, c.y - 4, c.x + 23, c.y + 16);
  ctx.closePath();
  ctx.fillStyle = unit.color; ctx.fill();
  ctx.strokeStyle = "rgba(23,35,59,.6)"; ctx.lineWidth = 2.5; ctx.stroke();
  // Shoulder pads / collar in trim colour.
  ctx.beginPath(); ctx.ellipse(c.x - 17, c.y + 1, 8, 6, -.5, 0, 7);
  ctx.ellipse(c.x + 17, c.y + 1, 8, 6, .5, 0, 7);
  ctx.fillStyle = hero ? GOLD : "#312244"; ctx.fill();
  // Head.
  ctx.beginPath(); ctx.arc(c.x, c.y - 15, 13, 0, 7);
  ctx.fillStyle = "#ffd9b3"; ctx.fill();
  ctx.strokeStyle = "rgba(23,35,59,.55)"; ctx.lineWidth = 2; ctx.stroke();
  // Hat / hood: heroes get a gold cap, commanders a crown, foes a dark hood.
  if (unit.commander) {
    drawShape(ctx, "crown", c.x, c.y - 26, 24, GOLD);
  } else if (hero) {
    ctx.beginPath(); ctx.arc(c.x, c.y - 18, 13.5, Math.PI, 0); ctx.fillStyle = GOLD; ctx.fill();
    ctx.fillRect(c.x - 15, c.y - 20, 30, 4);
  } else {
    ctx.beginPath();
    ctx.moveTo(c.x - 14, c.y - 12); ctx.quadraticCurveTo(c.x - 13, c.y - 30, c.x, c.y - 31);
    ctx.quadraticCurveTo(c.x + 13, c.y - 30, c.x + 14, c.y - 12);
    ctx.quadraticCurveTo(c.x, c.y - 19, c.x - 14, c.y - 12); ctx.closePath();
    ctx.fillStyle = "#312244"; ctx.fill();
  }
  // Eyes, so the figure reads as a person at thumbnail size.
  ctx.fillStyle = INK;
  ctx.beginPath(); ctx.arc(c.x - 4.5, c.y - 14, 1.9, 0, 7); ctx.arc(c.x + 4.5, c.y - 14, 1.9, 0, 7); ctx.fill();
  // Class badge on the chest.
  ctx.beginPath(); ctx.arc(c.x, c.y + 7, 10.5, 0, 7);
  ctx.fillStyle = "#ffffff"; ctx.fill(); ctx.strokeStyle = unit.color; ctx.lineWidth = 2.5; ctx.stroke();
  drawShape(ctx, unit.shape, c.x, c.y + 7, 15, unit.color);
  if (unit.shield > 0) {
    ctx.beginPath(); ctx.arc(c.x, c.y - 3, 26, 0, 7);
    ctx.strokeStyle = "rgba(58,166,185,.95)"; ctx.lineWidth = 3.5; ctx.stroke();
  }
  // One name+HP plate, fully inside the tile — nothing spills or clips.
  const label = `${unit.short} ${unit.hp}`;
  ctx.font = "800 11.5px system-ui, sans-serif";
  const w = Math.min(56, Math.max(46, ctx.measureText(label).width + 14));
  rr(ctx, c.x - w / 2, c.y + 15, w, 14, 5);
  ctx.fillStyle = hero ? "#14532d" : "#5b21b6"; ctx.fill();
  ctx.strokeStyle = "rgba(255,255,255,.85)"; ctx.lineWidth = 1.5; ctx.stroke();
  txt(ctx, label, c.x, c.y + 22.5, 11.5, "#ffffff", "center");
}

export function drawBackground(ctx) {
  const g = ctx.createLinearGradient(0, 0, 0, H);
  g.addColorStop(0, "#ffe3b3"); g.addColorStop(.45, "#fff3d6"); g.addColorStop(1, "#cdeac0");
  ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
  // Dawn sun, one light source, top-left; harbour silhouettes behind panels.
  const sun = ctx.createRadialGradient(90, 40, 8, 90, 40, 260);
  sun.addColorStop(0, "rgba(255,214,90,.95)"); sun.addColorStop(1, "rgba(255,214,90,0)");
  ctx.fillStyle = sun; ctx.fillRect(0, 0, 520, 340);
  ctx.fillStyle = "rgba(14,124,134,.16)";
  for (const [x, h] of [[700, 70], [780, 110], [880, 60], [1040, 95], [1160, 65]]) {
    ctx.fillRect(x, 58 - h + 58, 46, h);
    ctx.beginPath(); ctx.moveTo(x - 4, 116 - h); ctx.lineTo(x + 23, 92 - h); ctx.lineTo(x + 50, 116 - h); ctx.closePath(); ctx.fill();
  }
}

export function drawHeader(ctx, state, rightLabel) {
  rr(ctx, 12, 8, W - 24, 44, 12); ctx.fillStyle = INK; ctx.fill();
  txt(ctx, "THE HELD SECOND", 26, 31, 27, "#ffffff");
  txt(ctx, `Mission ${state.mission.id + 1}/144 · ${state.district.name} · ${state.mission.name}`, 330, 31, 16, "#ffe9a8");
  txt(ctx, rightLabel, W - 26, 31, 17, "#7dd3fc", "right");
}

export function drawClock(ctx, state, x, y, r) {
  ctx.beginPath(); ctx.arc(x, y, r, 0, 7); ctx.fillStyle = "#ffffff"; ctx.fill();
  ctx.lineWidth = 5; ctx.strokeStyle = INK; ctx.stroke();
  for (let i = 0; i < 12; i++) {
    const a = i * Math.PI / 6;
    ctx.beginPath();
    ctx.moveTo(x + Math.cos(a) * (r - 7), y + Math.sin(a) * (r - 7));
    ctx.lineTo(x + Math.cos(a) * (r - 2), y + Math.sin(a) * (r - 2));
    ctx.strokeStyle = INK; ctx.lineWidth = i % 3 ? 2 : 4; ctx.stroke();
  }
  const frac = 1 - state.secondsLeft / 60;
  ctx.beginPath(); ctx.arc(x, y, r - 12, -Math.PI / 2, -Math.PI / 2 + frac * Math.PI * 2);
  ctx.strokeStyle = RED; ctx.lineWidth = 7; ctx.stroke();
  const a = -Math.PI / 2 + frac * Math.PI * 2;
  ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + Math.cos(a) * (r - 10), y + Math.sin(a) * (r - 10));
  ctx.strokeStyle = RED; ctx.lineWidth = 4.5; ctx.lineCap = "round"; ctx.stroke();
  ctx.beginPath(); ctx.arc(x, y, 5, 0, 7); ctx.fillStyle = INK; ctx.fill();
}

function drawTurnOrder(ctx, state, x, y) {
  txt(ctx, "TURN ORDER", x, y, 12, INK);
  const order = turnOrder(state).slice(0, 11);
  order.forEach((u, i) => {
    const cx = x + 104 + i * 42;
    if (u.id === state.selectedId) {
      ctx.beginPath(); ctx.arc(cx, y, 21, 0, 7); ctx.fillStyle = GOLD; ctx.fill();
    }
    drawPortrait(ctx, u, cx, y, 17);
    txt(ctx, `${i + 1}`, cx, y + 25, 11, INK, "center");
  });
}

function drawRightPanel(ctx, state) {
  const x = 666, y = 58, w = 598, h = 464;
  panel(ctx, x, y, w, h);
  drawClock(ctx, state, x + 52, y + 52, 42);
  txt(ctx, "SECONDS LEFT", x + 108, y + 26, 17, RED);
  txt(ctx, `${state.secondsLeft} OF 60`, x + 108, y + 62, 44, INK);
  txt(ctx, `orders = seconds · ${state.bellsRung}/${state.bells.length} bells rung`, x + 108, y + 90, 14, "#5b4a2f");
  // Bells tally, big.
  for (let i = 0; i < state.bells.length; i++) {
    const bx = x + 408 + i * 62;
    ctx.beginPath(); ctx.arc(bx, y + 46, 27, 0, 7);
    ctx.fillStyle = state.bells[i].rung ? "#2a9d8f" : "#fff3c4"; ctx.fill();
    ctx.lineWidth = 3.5; ctx.strokeStyle = state.bells[i].rung ? "#14532d" : "#b45309"; ctx.stroke();
    drawShape(ctx, "bell", bx, y + 42, 34, state.bells[i].rung ? "#fff" : "#d97706");
    txt(ctx, state.bells[i].rung ? "RUNG ✓" : `BELL ${i + 1}`, bx, y + 86, 13, INK, "center");
  }
  drawTurnOrder(ctx, state, x + 18, y + 124);
  // The world rule, as a banner.
  rr(ctx, x + 14, y + 156, w - 28, 58, 10); ctx.fillStyle = "#17233b"; ctx.fill();
  wrap(ctx, "“" + WORLD_RULE + "”", x + 26, y + 170, w - 52, 14, "#ffe9a8", 16, 700);
  // Numbered cause-effect chain, drawn.
  const chain = [["1", "YOU ORDER"], ["2", "ARROWS FLY"], ["3", "FIRE SPREADS"], ["4", "TIDE RISES"]];
  chain.forEach(([n, label], i) => {
    const cx = x + 16 + i * 146;
    rr(ctx, cx, y + 222, 128, 42, 10);
    ctx.fillStyle = ["#0e7c86", "#c1272d", "#fb6107", "#1b9aaa"][i]; ctx.fill();
    ctx.beginPath(); ctx.arc(cx + 20, y + 243, 14, 0, 7); ctx.fillStyle = "#fff"; ctx.fill();
    txt(ctx, n, cx + 20, y + 244, 18, INK, "center");
    txt(ctx, label, cx + 38, y + 244, 12, "#ffffff");
    if (i < 3) txt(ctx, "➜", cx + 137, y + 244, 16, INK, "center");
  });
  // Enemy intents: NEXT / THEN, named, coloured.
  txt(ctx, "ENEMY INTENTS — already marked, never hidden", x + 18, y + 280, 15, INK);
  const foes = state.enemies.filter((e) => e.alive)
    .sort((a, b) => (b.commander - a.commander)).slice(0, 3);
  foes.forEach((e, i) => {
    const ry = y + 294 + i * 40;
    rr(ctx, x + 14, ry, w - 28, 36, 9); ctx.fillStyle = "#f3e8ff"; ctx.fill();
    ctx.strokeStyle = e.color; ctx.lineWidth = 2.5; ctx.stroke();
    drawPortrait(ctx, e, x + 38, ry + 18, 15);
    txt(ctx, e.name.toUpperCase(), x + 60, ry + 18, 15.5, e.color);
    if (e.next) txt(ctx, `NEXT: ${e.next.verb} ${e.next.x + 1},${e.next.y + 1}`, x + 268, ry + 18, 14, RED);
    if (e.then) txt(ctx, `THEN: ${e.then.verb} ${e.then.x + 1},${e.then.y + 1}`, x + 428, ry + 18, 14, "#9a3412");
  });
  // One-line plan with measured payoff.
  rr(ctx, x + 14, y + 418, w - 28, 38, 10); ctx.fillStyle = "#14532d"; ctx.fill();
  txt(ctx, state.plan || "PLAN: ring the bells, shove foes into their own arrows, lose nobody.",
    x + w / 2, y + 438, 14.5, "#ffffff", "center");
}

function drawThreatPanel(ctx, state) {
  const x = 666, y = 58, w = 598, h = 464;
  panel(ctx, x, y, w, h, "#e0f2fe", "#7dd3fc");
  txt(ctx, "SECOND-SIGHT — THREAT VIEW", x + 20, y + 30, 26, "#075985");
  txt(ctx, "Every tile the next second will hurt, coloured by who marked it.", x + 20, y + 58, 16, INK);
  const marks = threatenedTiles(state);
  const stats = [
    [`${marks.length}`, "TILES MARKED", RED],
    [`${state.projectiles.length}`, "ARROWS IN FLIGHT", "#7c2d12"],
    [`${state.secondsLeft}`, "SECONDS LEFT", INK],
    [`${state.enemies.filter((e) => e.alive).length}`, "FOES TO DEFEAT", "#5b21b6"],
  ];
  stats.forEach(([n, label, color], i) => {
    const bx = x + 16 + (i % 2) * 288, by = y + 78 + Math.floor(i / 2) * 104;
    rr(ctx, bx, by, 272, 92, 14); ctx.fillStyle = "#ffffff"; ctx.fill();
    ctx.strokeStyle = color; ctx.lineWidth = 4; ctx.stroke();
    txt(ctx, n, bx + 24, by + 47, 58, color);
    wrap(ctx, label, bx + 112, by + 34, 148, 19, INK, 22);
  });
  rr(ctx, x + 16, y + 292, w - 32, 54, 12); ctx.fillStyle = TEAL; ctx.fill();
  txt(ctx, "SECOND-SIGHT: SEE EVERY MARKED TILE · +0 SECONDS", x + w / 2, y + 312, 19, "#fff", "center");
  txt(ctx, "Red X = struck next order. Orange = the second after. Teal = safe to stand.", x + w / 2, y + 334, 14.5, "#e0fbfc", "center");
  txt(ctx, "WHO MARKS WHAT", x + 20, y + 366, 15, INK);
  state.enemies.filter((e) => e.alive).slice(0, 3).forEach((e, i) => {
    const ry = y + 382 + i * 27;
    ctx.fillStyle = e.color; ctx.fillRect(x + 20, ry - 9, 18, 18);
    txt(ctx, `${e.name}: NEXT ${e.next ? e.next.verb + " " + (e.next.x + 1) + "," + (e.next.y + 1) : "—"} · THEN ${e.then ? (e.then.x + 1) + "," + (e.then.y + 1) : "—"} · range ${e.range} · move ${e.move}`,
      x + 48, ry, 15.5, INK);
  });
}

export function drawAbilityBar(ctx, state) {
  const y = 530, bw = (W - 32 - 7 * 8) / 8;
  ORDERS.forEach((order, i) => {
    const x = 16 + i * (bw + 8);
    const armed = state.armedOrder === i;
    rr(ctx, x, y, bw, 64, 11);
    ctx.fillStyle = armed ? order.color : "#ffffff"; ctx.fill();
    ctx.strokeStyle = order.color; ctx.lineWidth = armed ? 5 : 3; ctx.stroke();
    drawShape(ctx, ["fist", "hook", "clock", "arrows", "shield", "lantern", "cross", "wave"][i],
      x + 24, y + 24, 30, armed ? "#fff" : order.color);
    txt(ctx, order.name, x + 44, y + 20, order.name.length > 9 ? 12.5 : order.name.length > 7 ? 14.5 : 16.5, armed ? "#fff" : INK);
    txt(ctx, `key ${order.key} · ×${state.charges[i] > 90 ? "∞" : state.charges[i]}`, x + 46, y + 42, 13.5, armed ? "#ffe9a8" : "#5b4a2f");
    addButton(x, y, bw, 64, "order", i);
  });
}

export function drawNumberStrip(ctx) {
  const items = [
    [COUNTS.missions, "MISSIONS"], [COUNTS.units, "UNITS"], [COUNTS.abilities, "ABILITIES"],
    [COUNTS.enemies, "ENEMIES"], [COUNTS.commanders, "COMMANDERS"], [COUNTS.relics, "RELICS"],
    [COUNTS.districts, "DISTRICTS"], [COUNTS.hazards, "HAZARDS"],
  ];
  const y = 602, bw = (W - 32 - 7 * 8) / 8;
  items.forEach(([n, label], i) => {
    const x = 16 + i * (bw + 8);
    rr(ctx, x, y, bw, 58, 11); ctx.fillStyle = INK; ctx.fill();
    txt(ctx, `${n}`, x + bw / 2, y + 22, 31, GOLD, "center");
    txt(ctx, label, x + bw / 2, y + 46, 13, "#ffffff", "center");
  });
}

export function drawFooter(ctx, state) {
  const hero = selected(state);
  txt(ctx, hero ? `“${hero.line}” — ${hero.name}, ${hero.className}. Wants: ${hero.want}.` : "",
    16, 684, 16, INK);
  txt(ctx, state.log[0] || "", 16, 706, 14.5, "#5b4a2f");
  const standing = state.heroes.filter((h) => h.alive).length;
  txt(ctx, `TALLY: ${standing}/5 soldiers standing · ${state.bellsRung}/${state.bells.length} bells rung · ${state.projectiles.length} arrows frozen · ${state.secondsLeft} of 60 seconds left`,
    W - 16, 706, 13.5, "#14532d", "right");
}

// ---- Isometric battlefield (FFT-style presentation, original art) ----
// Diorama island: diamond tiles with real height, big chibi units standing
// on them, highlighted move/attack tiles, frozen moment as focal action.
const ISO = { cx: 278, cy: 133, hw: 37, hh: 21 };
function heightOf(state, x, y) {
  const t = tileAt(state, x, y);
  if (!t) return 0;
  if (t.tide || t.t === "water") return 0;
  if (t.t === "bridge") return 8;
  if (t.t === "sand") return 3;
  if (t.t === "roof") return 30;
  if (t.t === "stall") return 16;
  if (t.t === "crate") return 14;
  return ((x + 2 * y) % 3) * 7;
}
function isoC(state, x, y) {
  return {
    x: ISO.cx + (x - y) * ISO.hw,
    y: ISO.cy + (x + y) * ISO.hh - heightOf(state, x, y),
  };
}
export function isoPick(state, px, py) {
  let best = null, bestD = 1e9;
  for (let y = 0; y < ROWS; y++) for (let x = 0; x < COLS; x++) {
    const c = isoC(state, x, y);
    const d = Math.abs(px - c.x) / ISO.hw + Math.abs(py - c.y) / ISO.hh;
    if (d < bestD) { bestD = d; best = { x, y }; }
  }
  return bestD <= 1.6 ? best : null;
}
function diamond(ctx, c, fill, stroke, lw) {
  ctx.beginPath();
  ctx.moveTo(c.x, c.y - ISO.hh); ctx.lineTo(c.x + ISO.hw, c.y);
  ctx.lineTo(c.x, c.y + ISO.hh); ctx.lineTo(c.x - ISO.hw, c.y);
  ctx.closePath();
  if (fill) { ctx.fillStyle = fill; ctx.fill(); }
  if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = lw || 1.5; ctx.stroke(); }
}
function shade(hex, f) {
  const n = parseInt(hex.slice(1), 16);
  const r = Math.min(255, ((n >> 16) & 255) * f), g = Math.min(255, ((n >> 8) & 255) * f),
    b = Math.min(255, (n & 255) * f);
  return `rgb(${r | 0},${g | 0},${b | 0})`;
}
function drawIsoTile(ctx, state, tile, marks) {
  const c = isoC(state, tile.x, tile.y);
  const h = heightOf(state, tile.x, tile.y) + 12;
  const checker = (tile.x + tile.y) % 2 === 0;
  let top, left, right;
  if (tile.tide || tile.t === "water") { top = checker ? "#1fb9dc" : "#12a3c9"; left = "#0d6e8c"; right = "#0a5872"; }
  else if (tile.t === "bridge") { top = "#b07a3e"; left = "#7c5525"; right = "#65431c"; }
  else if (tile.t === "sand") { top = checker ? "#f0d69c" : "#e6c98a"; left = "#b08d4f"; right = "#94743e"; }
  else if (tile.t === "roof") { top = checker ? "#9a86c4" : "#8a74b6"; left = "#5d4c86"; right = "#4c3e70"; }
  else if (tile.t === "stall") { top = "#d9a05b"; left = "#96682f"; right = "#7c5525"; }
  else if (tile.t === "crate") { top = "#c98d4e"; left = "#8a5a28"; right = "#714a20"; }
  else if (tile.y === 3 && tile.x !== 5) { top = checker ? "#d9b878" : "#cda964"; left = "#8a5a34"; right = "#714a28"; }
  else { top = ["#8fbf63", "#7fb457", "#74a94f"][(tile.x * 3 + tile.y * 7) % 3]; left = "#8a5a34"; right = "#714a28"; }
  // Side faces (extruded block), then the top diamond.
  ctx.beginPath();
  ctx.moveTo(c.x - ISO.hw, c.y); ctx.lineTo(c.x, c.y + ISO.hh);
  ctx.lineTo(c.x, c.y + ISO.hh + h); ctx.lineTo(c.x - ISO.hw, c.y + h);
  ctx.closePath(); ctx.fillStyle = left; ctx.fill();
  ctx.beginPath();
  ctx.moveTo(c.x + ISO.hw, c.y); ctx.lineTo(c.x, c.y + ISO.hh);
  ctx.lineTo(c.x, c.y + ISO.hh + h); ctx.lineTo(c.x + ISO.hw, c.y + h);
  ctx.closePath(); ctx.fillStyle = right; ctx.fill();
  diamond(ctx, c, top, "rgba(90,55,20,.45)", 1.2);
  if (tile.tide || tile.t === "water") {
    // Bright flow streaks running down-river (screen down-left), white foam.
    ctx.strokeStyle = "rgba(255,255,255,.95)"; ctx.lineWidth = 3; ctx.lineCap = "round";
    for (const off of [-14, 0, 14]) {
      ctx.beginPath();
      ctx.moveTo(c.x + off + 10, c.y - 9);
      ctx.quadraticCurveTo(c.x + off, c.y, c.x + off - 10, c.y + 9);
      ctx.stroke();
    }
    ctx.strokeStyle = "rgba(186,240,255,.9)"; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(c.x, c.y + 3, 9, Math.PI, 0); ctx.stroke();
  } else if (tile.t === "bridge") {
    // Plank deck across the river + two rails.
    ctx.strokeStyle = "#5b3a1e"; ctx.lineWidth = 2.2;
    for (const off of [-18, -6, 6, 18]) {
      ctx.beginPath(); ctx.moveTo(c.x + off - 8, c.y - 4); ctx.lineTo(c.x + off + 8, c.y + 4); ctx.stroke();
    }
    ctx.strokeStyle = "#6e451f"; ctx.lineWidth = 4; ctx.lineCap = "round";
    ctx.beginPath(); ctx.moveTo(c.x - 30, c.y - 16); ctx.lineTo(c.x + 30, c.y + 14); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(c.x - 30, c.y + 2); ctx.lineTo(c.x + 30, c.y + 32); ctx.stroke();
  } else if (tile.t === "sand") {
    ctx.fillStyle = "rgba(160,120,60,.55)";
    for (const [dx, dy] of [[-14, 2], [2, -5], [15, 5]]) {
      ctx.beginPath(); ctx.arc(c.x + dx, c.y + dy, 2.2, 0, 7); ctx.fill();
    }
  } else if (tile.t === "roof") {
    ctx.strokeStyle = "rgba(255,255,255,.4)"; ctx.lineWidth = 1.6;
    ctx.beginPath(); ctx.moveTo(c.x - 18, c.y - 5); ctx.lineTo(c.x + 18, c.y + 5);
    ctx.moveTo(c.x - 10, c.y - 9); ctx.lineTo(c.x + 26, c.y + 1); ctx.stroke();
  } else {
    ctx.strokeStyle = "rgba(46,90,32,.4)"; ctx.lineWidth = 1.4;
    ctx.beginPath(); ctx.moveTo(c.x - 20, c.y - 6); ctx.lineTo(c.x + 20, c.y + 6); ctx.stroke();
  }
  // Highlights: move (teal), threatened (red/orange), threat-view safe tint.
  const key = tile.x + "," + tile.y;
  if (marks.move.has(key)) diamond(ctx, c, "rgba(45,212,191,.26)", "#99f6e4", 2.2);
  const th = marks.threat.get(key);
  if (th) {
    diamond(ctx, c, th === "NEXT" ? "rgba(220,38,38,.55)" : "rgba(249,115,22,.45)",
      th === "NEXT" ? "#ef4444" : "#fb923c", 2.5);
    ctx.strokeStyle = "#fff"; ctx.lineWidth = 3; ctx.lineCap = "round";
    ctx.beginPath();
    ctx.moveTo(c.x - 8, c.y - 4); ctx.lineTo(c.x + 8, c.y + 4);
    ctx.moveTo(c.x + 8, c.y - 4); ctx.lineTo(c.x - 8, c.y + 4); ctx.stroke();
  } else if (state.threat && !tile.tide) {
    diamond(ctx, c, "rgba(42,157,143,.18)", null);
  }
  if (tile.t === "crate") {
    // Iso crate box on the tile.
    const bx = c.x, by = c.y - 4, bw = 19, bh = 10, bd = 20;
    ctx.beginPath(); ctx.moveTo(bx - bw, by); ctx.lineTo(bx, by + bh); ctx.lineTo(bx, by + bh - bd); ctx.lineTo(bx - bw, by - bd);
    ctx.closePath(); ctx.fillStyle = "#a9713d"; ctx.fill();
    ctx.beginPath(); ctx.moveTo(bx + bw, by); ctx.lineTo(bx, by + bh); ctx.lineTo(bx, by + bh - bd); ctx.lineTo(bx + bw, by - bd);
    ctx.closePath(); ctx.fillStyle = "#8a5a28"; ctx.fill();
    ctx.beginPath(); ctx.moveTo(bx, by - bh - bd); ctx.lineTo(bx + bw, by - bd); ctx.lineTo(bx, by + bh - bd); ctx.lineTo(bx - bw, by - bd);
    ctx.closePath(); ctx.fillStyle = "#c98d4e"; ctx.fill();
    ctx.strokeStyle = "#6e451f"; ctx.lineWidth = 2; ctx.stroke();
  }
  if (tile.t === "stall") {
    // Striped awning on two posts.
    ctx.strokeStyle = "#5b3a1e"; ctx.lineWidth = 4; ctx.lineCap = "round";
    ctx.beginPath(); ctx.moveTo(c.x - 20, c.y + 6); ctx.lineTo(c.x - 20, c.y - 26);
    ctx.moveTo(c.x + 20, c.y + 6); ctx.lineTo(c.x + 20, c.y - 26); ctx.stroke();
    for (let i = 0; i < 4; i++) {
      ctx.fillStyle = i % 2 ? "#fff8ea" : "#c94f30";
      ctx.beginPath();
      const ax = c.x - 26 + i * 13;
      ctx.moveTo(ax, c.y - 26); ctx.lineTo(ax + 13, c.y - 26);
      ctx.lineTo(ax + 17, c.y - 38); ctx.lineTo(ax + 4, c.y - 38);
      ctx.closePath(); ctx.fill();
    }
    ctx.fillStyle = "#7a4a21"; ctx.fillRect(c.x - 18, c.y - 8, 36, 12);
  }
  if (tile.fire) {
    for (let i = 0; i < 3; i++) {
      const fx = c.x - 14 + i * 14, fh = 34 + ((tile.x + i * 3) % 14);
      ctx.beginPath(); ctx.moveTo(fx - 9, c.y - 8);
      ctx.quadraticCurveTo(fx - 10, c.y - fh * .6, fx, c.y - fh);
      ctx.quadraticCurveTo(fx + 10, c.y - fh * .6, fx + 9, c.y - 8);
      ctx.closePath(); ctx.fillStyle = i === 1 ? "#ffb703" : "#fb6107"; ctx.fill();
    }
  }
}
function drawIsoBell(ctx, state, bell) {
  const c = isoC(state, bell.x, bell.y);
  // Bell tower: post, crossbeam, big golden bell.
  ctx.fillStyle = "#6e451f"; ctx.fillRect(c.x - 4, c.y - 62, 8, 62);
  ctx.fillStyle = "#8a5a28"; ctx.fillRect(c.x - 24, c.y - 68, 48, 8);
  ctx.beginPath(); ctx.arc(c.x, c.y - 38, 21, 0, 7);
  ctx.fillStyle = bell.rung ? "#2a9d8f" : "#fff3c4"; ctx.fill();
  ctx.lineWidth = 3.5; ctx.strokeStyle = bell.rung ? "#14532d" : "#b45309"; ctx.stroke();
  drawShape(ctx, "bell", c.x, c.y - 42, 30, bell.rung ? "#ffffff" : "#d97706");
  txt(ctx, bell.rung ? `BELL ${bell.n} ✓` : `BELL ${bell.n}`, c.x, c.y - 78, 12.5,
    bell.rung ? "#14532d" : "#7c2d12", "center");
}
function drawIsoUnit(ctx, state, unit) {
  const c = isoC(state, unit.x, unit.y);
  const s = 1.1 + ((unit.x + unit.y) / 17) * 0.16;
  const hero = unit.kind === "hero";
  const isSel = unit.id === state.selectedId;
  const dark = shade(unit.color, .62), mid = unit.color, lite = shade(unit.color, 1.22);
  const OUT = "rgba(23,35,59,.7)";
  // Soft shadow + selection / side diamond on the tile.
  ctx.beginPath(); ctx.ellipse(c.x, c.y + 4, 27 * s, 9 * s, 0, 0, 7);
  ctx.fillStyle = "rgba(23,35,59,.38)"; ctx.fill();
  if (isSel) {
    diamond(ctx, { x: c.x, y: c.y + 2 }, "rgba(242,183,5,.35)", GOLD, 4);
    diamond(ctx, { x: c.x, y: c.y + 2 }, null, "#ffffff", 1.8);
  } else {
    diamond(ctx, { x: c.x, y: c.y + 2 }, null, hero ? "rgba(20,83,45,.65)" : "rgba(91,33,182,.65)", 2.5);
  }
  const feetY = c.y + 2, hipY = feetY - 32 * s, shY = feetY - 56 * s, headY = feetY - 74 * s;
  ctx.lineJoin = "round"; ctx.lineCap = "round";
  // Cape behind the body, flowing to one side.
  ctx.beginPath();
  ctx.moveTo(c.x - 10 * s, shY - 2 * s);
  ctx.quadraticCurveTo(c.x - 30 * s, hipY, c.x - 26 * s, feetY - 3 * s);
  ctx.quadraticCurveTo(c.x - 14 * s, feetY - 8 * s, c.x - 6 * s, hipY);
  ctx.closePath(); ctx.fillStyle = dark; ctx.fill();
  ctx.strokeStyle = OUT; ctx.lineWidth = 2; ctx.stroke();
  // Legs: trousers with shading, boots with cuffs and toe caps.
  for (const dir of [-1, 1]) {
    ctx.beginPath();
    ctx.moveTo(c.x + dir * 3 * s, hipY); ctx.lineTo(c.x + dir * 12 * s, hipY);
    ctx.lineTo(c.x + dir * 13 * s, feetY - 9 * s); ctx.lineTo(c.x + dir * 4 * s, feetY - 9 * s);
    ctx.closePath(); ctx.fillStyle = dir < 0 ? "#3b2d52" : "#4a3a66"; ctx.fill();
    ctx.strokeStyle = OUT; ctx.lineWidth = 1.8; ctx.stroke();
    ctx.fillStyle = "#5b3a1e";
    ctx.fillRect(c.x + dir * 12 * s - (dir < 0 ? 11 * s : 0), feetY - 11 * s, 11 * s, 5 * s);
    ctx.beginPath();
    ctx.moveTo(c.x + dir * 3 * s, feetY - 7 * s); ctx.lineTo(c.x + dir * 15 * s, feetY - 7 * s);
    ctx.quadraticCurveTo(c.x + dir * 18 * s, feetY - 1 * s, c.x + dir * 14 * s, feetY);
    ctx.lineTo(c.x + dir * 3 * s, feetY); ctx.closePath();
    ctx.fillStyle = "#312244"; ctx.fill(); ctx.strokeStyle = OUT; ctx.stroke();
  }
  // Torso: layered tunic, lit left half, shaded right half, skirt flare.
  ctx.beginPath();
  ctx.moveTo(c.x - 19 * s, feetY - 12 * s);
  ctx.quadraticCurveTo(c.x - 21 * s, shY + 4 * s, c.x - 13 * s, shY - 5 * s);
  ctx.lineTo(c.x + 13 * s, shY - 5 * s);
  ctx.quadraticCurveTo(c.x + 21 * s, shY + 4 * s, c.x + 19 * s, feetY - 12 * s);
  ctx.quadraticCurveTo(c.x, feetY - 6 * s, c.x - 19 * s, feetY - 12 * s);
  ctx.closePath(); ctx.fillStyle = mid; ctx.fill();
  ctx.save(); ctx.clip();
  ctx.fillStyle = lite; ctx.fillRect(c.x - 22 * s, shY - 6 * s, 20 * s, 52 * s);
  ctx.fillStyle = dark; ctx.fillRect(c.x + 8 * s, shY - 6 * s, 15 * s, 52 * s);
  ctx.restore(); ctx.strokeStyle = OUT; ctx.lineWidth = 2.4; ctx.stroke();
  // Chest plate / vest V, belt with buckle, class badge.
  ctx.beginPath();
  ctx.moveTo(c.x - 11 * s, shY - 4 * s); ctx.lineTo(c.x, shY + 13 * s);
  ctx.lineTo(c.x + 11 * s, shY - 4 * s); ctx.lineTo(c.x + 7 * s, shY - 6 * s);
  ctx.lineTo(c.x, shY + 6 * s); ctx.lineTo(c.x - 7 * s, shY - 6 * s);
  ctx.closePath(); ctx.fillStyle = hero ? "#f4f6f8" : "#2e2440"; ctx.fill();
  ctx.strokeStyle = OUT; ctx.lineWidth = 1.8; ctx.stroke();
  ctx.fillStyle = "#5b3a1e"; ctx.fillRect(c.x - 16 * s, hipY - 4 * s, 32 * s, 7 * s);
  ctx.strokeStyle = OUT; ctx.lineWidth = 1.6; ctx.strokeRect(c.x - 16 * s, hipY - 4 * s, 32 * s, 7 * s);
  ctx.fillStyle = GOLD; ctx.fillRect(c.x - 4.5 * s, hipY - 3.5 * s, 9 * s, 6 * s);
  ctx.strokeRect(c.x - 4.5 * s, hipY - 3.5 * s, 9 * s, 6 * s);
  ctx.beginPath(); ctx.arc(c.x, shY + 20 * s, 8.5 * s, 0, 7);
  ctx.fillStyle = "#ffffff"; ctx.fill(); ctx.strokeStyle = dark; ctx.lineWidth = 2.2; ctx.stroke();
  drawShape(ctx, unit.shape, c.x, shY + 20 * s, 12.5 * s, mid);
  // Arms: sleeves + hands. Left arm bent, right arm holds the weapon.
  for (const dir of [-1, 1]) {
    ctx.beginPath();
    ctx.moveTo(c.x + dir * 13 * s, shY - 2 * s);
    ctx.quadraticCurveTo(c.x + dir * 25 * s, shY + 10 * s, c.x + dir * 23 * s, hipY - 6 * s);
    ctx.lineTo(c.x + dir * 15 * s, hipY - 4 * s);
    ctx.quadraticCurveTo(c.x + dir * 16 * s, shY + 8 * s, c.x + dir * 10 * s, shY + 4 * s);
    ctx.closePath(); ctx.fillStyle = dir < 0 ? lite : dark; ctx.fill();
    ctx.strokeStyle = OUT; ctx.lineWidth = 2; ctx.stroke();
    ctx.beginPath(); ctx.arc(c.x + dir * 21 * s, hipY - 5 * s, 5 * s, 0, 7);
    ctx.fillStyle = "#ffd9b3"; ctx.fill(); ctx.stroke();
  }
  // Shoulder pauldrons with rim light.
  for (const dir of [-1, 1]) {
    ctx.beginPath(); ctx.ellipse(c.x + dir * 17 * s, shY, 10 * s, 8 * s, dir * .45, 0, 7);
    ctx.fillStyle = hero ? "#e8b93c" : "#4a3a66"; ctx.fill();
    ctx.strokeStyle = OUT; ctx.lineWidth = 2; ctx.stroke();
    ctx.beginPath(); ctx.ellipse(c.x + dir * 15 * s, shY - 3 * s, 5 * s, 3 * s, dir * .45, 0, 7);
    ctx.fillStyle = "rgba(255,255,255,.55)"; ctx.fill();
  }
  // Distinct weapon per class, gripped in the right hand.
  const hx = c.x + 23 * s, hy = hipY - 6 * s, shape = unit.shape;
  ctx.strokeStyle = OUT;
  if (shape === "bow") {
    ctx.beginPath(); ctx.arc(hx + 8 * s, hy - 16 * s, 24 * s, -1.25, 1.25);
    ctx.strokeStyle = "#7c4a21"; ctx.lineWidth = 4.5 * s; ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(hx + 8 * s + 24 * s * Math.cos(-1.25), hy - 16 * s + 24 * s * Math.sin(-1.25));
    ctx.lineTo(hx + 8 * s + 24 * s * Math.cos(1.25), hy - 16 * s + 24 * s * Math.sin(1.25));
    ctx.strokeStyle = "#f8fafc"; ctx.lineWidth = 1.8; ctx.stroke();
    ctx.beginPath(); ctx.moveTo(hx - 4 * s, hy - 16 * s); ctx.lineTo(hx + 30 * s, hy - 16 * s);
    ctx.strokeStyle = "#5b3a1e"; ctx.lineWidth = 3; ctx.stroke();
    ctx.fillStyle = "#e5e7eb"; ctx.beginPath();
    ctx.moveTo(hx + 38 * s, hy - 16 * s); ctx.lineTo(hx + 28 * s, hy - 20 * s);
    ctx.lineTo(hx + 28 * s, hy - 12 * s); ctx.closePath(); ctx.fill();
  } else if (shape === "shield" || shape === "lantern") {
    ctx.beginPath();
    ctx.moveTo(hx + 2 * s, hy - 34 * s); ctx.lineTo(hx + 24 * s, hy - 28 * s);
    ctx.lineTo(hx + 22 * s, hy - 2 * s); ctx.quadraticCurveTo(hx + 12 * s, hy + 10 * s, hx + 2 * s, hy + 12 * s);
    ctx.quadraticCurveTo(hx - 6 * s, hy + 2 * s, hx - 4 * s, hy - 28 * s);
    ctx.closePath(); ctx.fillStyle = hero ? "#d7dee8" : "#5b21b6"; ctx.fill();
    ctx.strokeStyle = OUT; ctx.lineWidth = 2.4; ctx.stroke();
    ctx.beginPath(); ctx.arc(hx + 9 * s, hy - 14 * s, 7 * s, 0, 7);
    ctx.fillStyle = GOLD; ctx.fill(); ctx.stroke();
  } else if (shape === "hook" || shape === "clock" || shape === "wave") {
    // Staff with glowing orb.
    ctx.beginPath(); ctx.moveTo(hx, hy + 8 * s); ctx.lineTo(hx + 8 * s, hy - 52 * s);
    ctx.strokeStyle = "#7c4a21"; ctx.lineWidth = 4.5 * s; ctx.stroke();
    const orb = ctx.createRadialGradient(hx + 9 * s, hy - 58 * s, 2, hx + 9 * s, hy - 58 * s, 13 * s);
    orb.addColorStop(0, "#ffffff"); orb.addColorStop(.45, lite); orb.addColorStop(1, dark);
    ctx.beginPath(); ctx.arc(hx + 9 * s, hy - 58 * s, 10 * s, 0, 7);
    ctx.fillStyle = orb; ctx.fill(); ctx.strokeStyle = OUT; ctx.lineWidth = 2; ctx.stroke();
  } else {
    // Sword / lance / scepter: bright blade, guard, grip, pommel.
    const tipX = hx + (shape === "lance" || shape === "crown" ? 20 : 16) * s;
    const tipY = hy - (shape === "lance" || shape === "crown" ? 58 : 46) * s;
    ctx.beginPath();
    ctx.moveTo(hx - 3 * s, hy - 8 * s); ctx.lineTo(tipX, tipY);
    ctx.lineTo(hx + 5 * s, hy - 4 * s); ctx.closePath();
    ctx.fillStyle = "#eef2f7"; ctx.fill(); ctx.strokeStyle = "#64748b"; ctx.lineWidth = 1.8; ctx.stroke();
    ctx.beginPath(); ctx.moveTo(hx - 8 * s, hy - 2 * s); ctx.lineTo(hx + 8 * s, hy - 12 * s);
    ctx.strokeStyle = GOLD; ctx.lineWidth = 4.5 * s; ctx.stroke();
    ctx.beginPath(); ctx.moveTo(hx, hy - 6 * s); ctx.lineTo(hx - 4 * s, hy + 6 * s);
    ctx.strokeStyle = "#5b3a1e"; ctx.lineWidth = 4.5 * s; ctx.stroke();
    ctx.beginPath(); ctx.arc(hx - 5 * s, hy + 8 * s, 3.6 * s, 0, 7);
    ctx.fillStyle = GOLD; ctx.fill(); ctx.strokeStyle = OUT; ctx.lineWidth = 1.6; ctx.stroke();
  }
  // Head: face with cheek shading, ears, hair/hat/hood per class.
  ctx.beginPath(); ctx.arc(c.x - 16 * s, headY + 2 * s, 4.5 * s, 0, 7);
  ctx.arc(c.x + 16 * s, headY + 2 * s, 4.5 * s, 0, 7);
  ctx.fillStyle = "#f2c79b"; ctx.fill();
  ctx.beginPath(); ctx.arc(c.x, headY, 17 * s, 0, 7);
  ctx.fillStyle = "#ffd9b3"; ctx.fill();
  ctx.save(); ctx.clip();
  ctx.fillStyle = "rgba(217,164,110,.55)"; ctx.fillRect(c.x + 7 * s, headY - 17 * s, 11 * s, 34 * s);
  ctx.fillStyle = "rgba(244,150,130,.5)";
  ctx.beginPath(); ctx.ellipse(c.x - 10 * s, headY + 7 * s, 4.5 * s, 3 * s, 0, 0, 7);
  ctx.ellipse(c.x + 10 * s, headY + 7 * s, 4.5 * s, 3 * s, 0, 0, 7); ctx.fill();
  ctx.restore();
  ctx.beginPath(); ctx.arc(c.x, headY, 17 * s, 0, 7);
  ctx.strokeStyle = OUT; ctx.lineWidth = 2.2; ctx.stroke();
  if (unit.commander) {
    // Hair under a proper crown with jewels.
    ctx.beginPath(); ctx.arc(c.x, headY - 4 * s, 17 * s, Math.PI * 1.02, Math.PI * 1.98);
    ctx.quadraticCurveTo(c.x, headY - 12 * s, c.x - 17 * s, headY - 4 * s);
    ctx.closePath(); ctx.fillStyle = "#3b2d52"; ctx.fill();
    ctx.beginPath();
    ctx.moveTo(c.x - 15 * s, headY - 13 * s); ctx.lineTo(c.x - 15 * s, headY - 27 * s);
    ctx.lineTo(c.x - 7 * s, headY - 19 * s); ctx.lineTo(c.x, headY - 30 * s);
    ctx.lineTo(c.x + 7 * s, headY - 19 * s); ctx.lineTo(c.x + 15 * s, headY - 27 * s);
    ctx.lineTo(c.x + 15 * s, headY - 13 * s); ctx.closePath();
    ctx.fillStyle = GOLD; ctx.fill(); ctx.strokeStyle = "#92600a"; ctx.lineWidth = 2; ctx.stroke();
    for (const dx of [-8, 0, 8]) {
      ctx.beginPath(); ctx.arc(c.x + dx * s, headY - 17 * s, 2.6 * s, 0, 7);
      ctx.fillStyle = "#c1272d"; ctx.fill();
    }
  } else if (hero) {
    // Swept hair with fringe spikes + gold circlet.
    ctx.beginPath();
    ctx.moveTo(c.x - 17 * s, headY + 2 * s);
    ctx.quadraticCurveTo(c.x - 18 * s, headY - 18 * s, c.x - 4 * s, headY - 19 * s);
    ctx.quadraticCurveTo(c.x + 14 * s, headY - 20 * s, c.x + 17 * s, headY - 6 * s);
    ctx.lineTo(c.x + 12 * s, headY - 10 * s); ctx.lineTo(c.x + 8 * s, headY - 4 * s);
    ctx.lineTo(c.x + 2 * s, headY - 11 * s); ctx.lineTo(c.x - 3 * s, headY - 4 * s);
    ctx.lineTo(c.x - 9 * s, headY - 10 * s); ctx.lineTo(c.x - 13 * s, headY - 3 * s);
    ctx.closePath(); ctx.fillStyle = shade(unit.color, .8); ctx.fill();
    ctx.strokeStyle = OUT; ctx.lineWidth = 2; ctx.stroke();
    ctx.beginPath(); ctx.arc(c.x, headY - 9 * s, 16 * s, Math.PI * 1.12, Math.PI * 1.88);
    ctx.strokeStyle = GOLD; ctx.lineWidth = 3.4 * s; ctx.stroke();
    ctx.beginPath(); ctx.arc(c.x, headY - 16 * s, 3 * s, 0, 7);
    ctx.fillStyle = "#2a9d8f"; ctx.fill(); ctx.strokeStyle = OUT; ctx.lineWidth = 1.4; ctx.stroke();
  } else {
    // Pointed hood with folded brim, face still visible.
    ctx.beginPath();
    ctx.moveTo(c.x - 19 * s, headY + 10 * s);
    ctx.quadraticCurveTo(c.x - 20 * s, headY - 14 * s, c.x - 2 * s, headY - 24 * s);
    ctx.quadraticCurveTo(c.x + 8 * s, headY - 30 * s, c.x + 16 * s, headY - 20 * s);
    ctx.quadraticCurveTo(c.x + 20 * s, headY - 4 * s, c.x + 19 * s, headY + 10 * s);
    ctx.quadraticCurveTo(c.x + 12 * s, headY - 8 * s, c.x, headY - 9 * s);
    ctx.quadraticCurveTo(c.x - 12 * s, headY - 8 * s, c.x - 19 * s, headY + 10 * s);
    ctx.closePath(); ctx.fillStyle = "#312244"; ctx.fill();
    ctx.strokeStyle = OUT; ctx.lineWidth = 2.2; ctx.stroke();
    ctx.beginPath(); ctx.arc(c.x, headY - 8 * s, 13 * s, Math.PI * 1.08, Math.PI * 1.92);
    ctx.strokeStyle = lite; ctx.lineWidth = 3 * s; ctx.stroke();
  }
  // Eyes with whites, pupils, highlights; brows; mouth.
  for (const dir of [-1, 1]) {
    ctx.beginPath(); ctx.ellipse(c.x + dir * 6.5 * s, headY + 2 * s, 3.4 * s, 4.2 * s, 0, 0, 7);
    ctx.fillStyle = "#ffffff"; ctx.fill();
    ctx.beginPath(); ctx.arc(c.x + dir * 6.5 * s, headY + 2.6 * s, 2.2 * s, 0, 7);
    ctx.fillStyle = hero ? "#1d4ed8" : "#7c2d12"; ctx.fill();
    ctx.beginPath(); ctx.arc(c.x + dir * 5.7 * s, headY + 1.2 * s, .9 * s, 0, 7);
    ctx.fillStyle = "#ffffff"; ctx.fill();
    ctx.beginPath();
    ctx.moveTo(c.x + dir * 3 * s, headY - 4.5 * s);
    ctx.lineTo(c.x + dir * 10 * s, headY - (hero ? 5.5 : 3.5) * s);
    ctx.strokeStyle = "#3b2d52"; ctx.lineWidth = 2 * s; ctx.stroke();
  }
  ctx.beginPath();
  if (hero) ctx.arc(c.x, headY + 8 * s, 4 * s, .25, Math.PI - .25);
  else { ctx.moveTo(c.x - 3.5 * s, headY + 11 * s); ctx.lineTo(c.x + 3.5 * s, headY + 10 * s); }
  ctx.strokeStyle = "#9a3412"; ctx.lineWidth = 2 * s; ctx.stroke();
  if (unit.shield > 0) {
    ctx.beginPath(); ctx.ellipse(c.x, feetY - 42 * s, 33 * s, 47 * s, 0, 0, 7);
    ctx.strokeStyle = "rgba(58,166,185,.95)"; ctx.lineWidth = 3.5; ctx.stroke();
  }
  return { x: c.x, y: feetY, headY: headY - 20 * s };
}

function drawIsoProp(ctx, state, tile) {
  // Edge scenery: layered pine trees and rocks, only on empty grass.
  const c = isoC(state, tile.x, tile.y);
  const kind = (tile.x * 5 + tile.y * 3) % 4;
  if (kind === 3) { // rock cluster
    for (const [dx, w, h, col] of [[-10, 20, 14, "#9aa3ad"], [8, 26, 20, "#7d8791"], [0, 16, 11, "#b6bec7"]]) {
      ctx.beginPath();
      ctx.moveTo(c.x + dx - w / 2, c.y + 4); ctx.lineTo(c.x + dx - w / 4, c.y - h);
      ctx.lineTo(c.x + dx + w / 4, c.y - h - 4); ctx.lineTo(c.x + dx + w / 2, c.y + 4);
      ctx.closePath(); ctx.fillStyle = col; ctx.fill();
      ctx.strokeStyle = "rgba(23,35,59,.55)"; ctx.lineWidth = 2; ctx.stroke();
    }
    return;
  }
  ctx.fillStyle = "#6e451f"; ctx.fillRect(c.x - 3, c.y - 18, 6, 20);
  for (const [ry, rw, col] of [[-16, 30, "#2f6b33"], [-34, 24, "#3a7d3e"], [-50, 17, "#4c9450"]]) {
    ctx.beginPath();
    ctx.moveTo(c.x - rw, c.y + ry); ctx.lineTo(c.x, c.y + ry - 26);
    ctx.lineTo(c.x + rw, c.y + ry);
    ctx.quadraticCurveTo(c.x, c.y + ry + 8, c.x - rw, c.y + ry);
    ctx.closePath(); ctx.fillStyle = col; ctx.fill();
    ctx.strokeStyle = "rgba(20,60,25,.6)"; ctx.lineWidth = 2; ctx.stroke();
  }
}

function drawIsoBackdrop(ctx) {
  ctx.save();
  rr(ctx, 12, 54, 644, 472, 14); ctx.clip();
  const sky = ctx.createLinearGradient(0, 54, 0, 526);
  sky.addColorStop(0, "#ffd9a0"); sky.addColorStop(.5, "#ffeec9"); sky.addColorStop(1, "#bfe3d8");
  ctx.fillStyle = sky; ctx.fillRect(12, 54, 644, 472);
  const sun = ctx.createRadialGradient(96, 84, 8, 96, 84, 240);
  sun.addColorStop(0, "rgba(255,214,90,.95)"); sun.addColorStop(1, "rgba(255,214,90,0)");
  ctx.fillStyle = sun; ctx.fillRect(12, 54, 480, 320);
  // Distant harbour skyline + bell towers behind the diorama (kept low/small
  // so the enlarged map fills the frame).
  ctx.fillStyle = "rgba(14,90,104,.28)";
  for (const [x, h, w] of [[24, 52, 40], [72, 76, 34], [540, 64, 38], [590, 88, 36]]) {
    ctx.fillRect(x, 210 - h, w, h);
    ctx.beginPath(); ctx.moveTo(x - 4, 210 - h); ctx.lineTo(x + w / 2, 186 - h);
    ctx.lineTo(x + w + 4, 210 - h); ctx.closePath(); ctx.fill();
  }
  // Earth base: the battlefield ground/cliff runs to the frame bottom.
  // No blue band, no white scallops — the only water is the river on the map.
  const earth = ctx.createLinearGradient(0, 300, 0, 526);
  earth.addColorStop(0, "#a9743f"); earth.addColorStop(1, "#6e4520");
  ctx.fillStyle = earth; ctx.fillRect(12, 300, 644, 226);
  // Island cliff under the enlarged tile field, edge to edge, to the bottom.
  ctx.beginPath();
  ctx.moveTo(18, 274); ctx.lineTo(389, 500); ctx.lineTo(652, 340);
  ctx.lineTo(652, 526); ctx.lineTo(18, 526);
  ctx.closePath(); ctx.fillStyle = "#8a5a34"; ctx.fill();
  ctx.strokeStyle = "rgba(90,55,20,.5)"; ctx.lineWidth = 3;
  for (const off of [24, 48]) {
    ctx.beginPath(); ctx.moveTo(18, 274 + off); ctx.lineTo(389, 500 + off * .55);
    ctx.lineTo(652, 340 + off); ctx.stroke();
  }
  // Rock strata + grass lip so the bottom reads unmistakably as ground edge.
  ctx.strokeStyle = "rgba(60,36,14,.45)"; ctx.lineWidth = 2.5;
  for (const [y0, y1, y2] of [[452, 512, 442], [486, 526, 478]]) {
    ctx.beginPath(); ctx.moveTo(18, y0); ctx.lineTo(389, y1);
    ctx.lineTo(652, y2); ctx.stroke();
  }
  ctx.strokeStyle = "#5d8a3c"; ctx.lineWidth = 5;
  ctx.beginPath(); ctx.moveTo(18, 274); ctx.lineTo(389, 500);
  ctx.lineTo(652, 340); ctx.stroke();
  // Clouds.
  ctx.fillStyle = "rgba(255,255,255,.85)";
  for (const [x, y] of [[150, 92], [430, 78], [580, 104]]) {
    ctx.beginPath();
    ctx.ellipse(x, y, 34, 12, 0, 0, 7); ctx.ellipse(x + 24, y + 4, 26, 10, 0, 0, 7);
    ctx.ellipse(x - 26, y + 5, 24, 9, 0, 0, 7); ctx.fill();
  }
  ctx.restore();
  rr(ctx, 12, 54, 644, 472, 14);
  ctx.strokeStyle = "#7a4a21"; ctx.lineWidth = 4; ctx.stroke();
}
function drawIsoBattle(ctx, state) {
  drawIsoBackdrop(ctx);
  const hero = selected(state);
  const marks = { move: new Set(), threat: new Map() };
  if (hero && state.mode === "battle") {
    for (const m of moveTiles(state, hero)) marks.move.add(m.x + "," + m.y);
  }
  for (const t of threatenedTiles(state)) marks.threat.set(t.x + "," + t.y, t.when);
  // Painter order by diagonal: tiles, then bells/units standing on them.
  const units = [...state.enemies, ...state.heroes].filter((u) => u.alive);
  const plates = [];
  for (let d = 0; d <= COLS + ROWS - 2; d++) {
    for (const tile of state.terrain) {
      if (tile.x + tile.y === d) drawIsoTile(ctx, state, tile, marks);
    }
    for (const tile of state.terrain) {
      const edge = tile.x === 0 || tile.y === 0 || tile.x === COLS - 1 || tile.y === ROWS - 2;
      const occupied = units.some((u) => u.x === tile.x && u.y === tile.y) ||
        state.bells.some((b) => b.x === tile.x && b.y === tile.y);
      if (tile.x + tile.y === d && edge && !occupied && !tile.tide &&
          tile.t !== "water" && tile.t !== "bridge" && tile.t !== "sand" &&
          (tile.x * 7 + tile.y * 11) % 3 === 0) drawIsoProp(ctx, state, tile);
    }
    for (const bell of state.bells) if (bell.x + bell.y === d) drawIsoBell(ctx, state, bell);
    for (const u of units) {
      if (u.x + u.y === d) plates.push({ u, at: drawIsoUnit(ctx, state, u) });
    }
  }
  // Range diamond around the selected hero.
  if (hero && state.mode === "battle") {
    const pts = [[hero.x, hero.y - hero.range], [hero.x + hero.range, hero.y],
      [hero.x, hero.y + hero.range], [hero.x - hero.range, hero.y]]
      .map(([x, y]) => ({ x: ISO.cx + (x - y) * ISO.hw, y: ISO.cy + (x + y) * ISO.hh }));
    ctx.beginPath(); pts.forEach((p, i) => i ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y));
    ctx.closePath(); ctx.strokeStyle = "rgba(242,183,5,.8)"; ctx.lineWidth = 2.5;
    ctx.setLineDash([8, 6]); ctx.stroke(); ctx.setLineDash([]);
  }
  // Cursor diamond.
  const cur = isoC(state, state.cursor.x, state.cursor.y);
  diamond(ctx, { x: cur.x, y: cur.y + 2 }, null, "#ffffff", 4);
  diamond(ctx, { x: cur.x, y: cur.y + 2 }, null, INK, 1.6);
  // Intent arrows, commander to marked tile, raised to head height.
  intentLabels.length = 0;
  const commanders = state.enemies.filter((e) => e.alive && e.commander);
  const shown = (commanders.length ? commanders : state.enemies.filter((e) => e.alive)).slice(0, 3);
  // One focal intent arrow only (the bridge commander); long arcs across
  // the whole board read as clutter. The panel lists every intent.
  for (const e of shown.slice(0, 1)) {
    if (!e.next) continue;
    const from = isoC(state, e.x, e.y), to = isoC(state, e.next.x, e.next.y);
    drawArrow(ctx, from.x, from.y - 58, to.x, to.y - 10, e.color, 4, false);
    // No board intent labels: the right panel lists intents; labels piled up.
    if (e.then) {
      const then = isoC(state, e.then.x, e.then.y);
      drawArrow(ctx, from.x, from.y - 38, then.x, then.y - 4, e.color, 2.2, true);
    }
  }
  // Frozen arrows hanging mid-air over their lanes.
  for (const p of state.projectiles) {
    const c = isoC(state, p.x, p.y);
    const end = isoC(state, Math.min(COLS - 1, Math.max(0, p.x + p.dx * 2)),
      Math.min(ROWS - 1, Math.max(0, p.y + p.dy * 2)));
    ctx.save(); ctx.strokeStyle = "rgba(193,39,45,.8)"; ctx.lineWidth = 3; ctx.setLineDash([6, 6]);
    ctx.beginPath(); ctx.moveTo(c.x, c.y - 48); ctx.lineTo(end.x, end.y - 8); ctx.stroke(); ctx.restore();
    ctx.save(); ctx.translate(c.x, c.y - 48); ctx.rotate(Math.atan2(p.dy, p.dx) * .6);
    ctx.strokeStyle = "#5b3a1e"; ctx.lineWidth = 4.5; ctx.lineCap = "round";
    ctx.beginPath(); ctx.moveTo(-24, 0); ctx.lineTo(16, 0); ctx.stroke();
    ctx.fillStyle = "#e5e7eb"; ctx.beginPath();
    ctx.moveTo(28, 0); ctx.lineTo(13, -7); ctx.lineTo(13, 7); ctx.closePath(); ctx.fill();
    ctx.fillStyle = RED; ctx.beginPath();
    ctx.moveTo(-24, 0); ctx.lineTo(-36, -9); ctx.lineTo(-32, 0); ctx.lineTo(-36, 9);
    ctx.closePath(); ctx.fill(); ctx.restore();
    if (p.frozen) {
      txt(ctx, "❄", c.x + 20, c.y - 68, 17, "#075985", "center");
      ctx.strokeStyle = "#7dd3fc"; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.arc(c.x, c.y - 48, 22, 0, 7); ctx.stroke();
    }
  }
  // Name+HP plates, overlay pass so nothing clips them.
  for (const { u, at } of plates) {
    if (u.kind !== "hero" && !u.commander) {
      // Minor foes get a slim HP bar instead of a name plate.
      rr(ctx, at.x - 20, at.y + 6, 40, 7, 3); ctx.fillStyle = "rgba(23,35,59,.75)"; ctx.fill();
      rr(ctx, at.x - 19, at.y + 7, 38 * Math.max(0, u.hp / u.maxHp), 5, 2);
      ctx.fillStyle = "#a78bfa"; ctx.fill();
      continue;
    }
    const label = `${u.short} ${u.hp}`;
    ctx.font = "800 12px system-ui, sans-serif";
    const w = Math.max(50, ctx.measureText(label).width + 16);
    rr(ctx, at.x - w / 2, at.y + 4, w, 16, 5);
    ctx.fillStyle = u.kind === "hero" ? "#14532d" : "#5b21b6"; ctx.fill();
    ctx.strokeStyle = "rgba(255,255,255,.9)"; ctx.lineWidth = 1.5; ctx.stroke();
    txt(ctx, label, at.x, at.y + 12.5, 12, "#ffffff", "center");
  }
  drawIntentLabels(ctx);
}

export function renderBattle(ctx, state) {
  drawBackground(ctx);
  drawHeader(ctx, state, state.threat ? "SECOND-SIGHT · +0 SECONDS" : `${state.secondsLeft} SECONDS LEFT · ${state.bellsRung}/${state.bells.length} BELLS`);
  drawIsoBattle(ctx, state);
  if (state.threat) drawThreatPanel(ctx, state); else drawRightPanel(ctx, state);
  drawAbilityBar(ctx, state);
  drawNumberStrip(ctx);
  drawFooter(ctx, state);
}
