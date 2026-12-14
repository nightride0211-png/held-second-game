// screens.js — codex/atlas, mission select across 12 districts, audit grade.

import { DISTRICTS, MISSIONS, UNITS, ABILITIES, ENEMIES, COMMANDERS, RELICS, CLASSES, COUNTS } from "./data.js";
import { W, H, INK, GOLD, TEAL, RED, rr, txt, wrap, panel, drawShape, drawPortrait, drawBackground, drawHeader, drawNumberStrip, addButton } from "./render.js";

const TABS = [
  ["UNITS", COUNTS.units], ["ABILITIES", COUNTS.abilities], ["ENEMIES", COUNTS.enemies],
  ["COMMANDERS", COUNTS.commanders], ["RELICS", COUNTS.relics], ["DISTRICTS", COUNTS.districts],
];

export function renderCodex(ctx, state) {
  drawBackground(ctx);
  drawHeader(ctx, state, `CODEX · ${state.secondsLeft} SECONDS LEFT`);
  TABS.forEach(([label, n], i) => {
    const x = 16 + i * 208, active = state.codexTab === i;
    rr(ctx, x, 58, 196, 52, 12); ctx.fillStyle = active ? INK : "#ffffff"; ctx.fill();
    ctx.strokeStyle = INK; ctx.lineWidth = 3; ctx.stroke();
    txt(ctx, `${n}`, x + 18, 85, 34, active ? GOLD : INK);
    txt(ctx, label, x + 88, 85, label.length > 9 ? 14.5 : 17, active ? "#ffffff" : INK);
    addButton(x, 58, 196, 52, "codexTab", i);
  });
  if (state.codexTab === 5) return renderDistricts(ctx, state);
  const cards = codexCards(state.codexTab);
  const cols = 6, cw = (W - 32 - (cols - 1) * 10) / cols, ch = 104;
  cards.slice(0, 24).forEach((card, i) => {
    const x = 16 + (i % cols) * (cw + 10), y = 120 + Math.floor(i / cols) * (ch + 10);
    panel(ctx, x, y, cw, ch, "#ffffff", card.color);
    ctx.beginPath(); ctx.arc(x + 34, y + 36, 25, 0, 7); ctx.fillStyle = card.color; ctx.fill();
    drawShape(ctx, card.shape, x + 34, y + 36, 34, "#ffffff");
    wrap(ctx, card.name, x + 66, y + 24, cw - 74, 16, INK, 18);
    txt(ctx, card.sub, x + 64, y + 64, 12.5, card.color);
    wrap(ctx, card.text, x + 12, y + 84, cw - 24, 12.5, "#5b4a2f", 14, 600);
  });
  txt(ctx, `Showing 24 of ${TABS[state.codexTab][1]} ${TABS[state.codexTab][0].toLowerCase()} — every row is real data the game reads. Esc / C: back to the frozen second.`,
    16, 588, 15.5, INK);
  drawNumberStrip(ctx);
  txt(ctx, "144 missions · 12 districts · 120 units · 240 abilities · 36 enemies · 12 commanders · 96 relics · 48 hazards",
    W / 2, 690, 17, INK, "center");
}

function codexCards(tab) {
  if (tab === 0) return Array.from({ length: 24 }, (_, i) => UNITS[(i * 37) % 120]).map((u) => ({
    name: u.name, sub: `HP ${u.hp} · MV ${u.move} · RG ${u.range}`,
    text: `${u.family} · ${u.trait}`, shape: u.shape, color: u.color }));
  if (tab === 1) return Array.from({ length: 24 }, (_, i) => ABILITIES[(i * 37) % 240]).map((a) => ({
    name: a.name, sub: `${CLASSES[a.classId].name} · ${a.family}`,
    text: `power ${a.power} · range ${a.range} · ×${a.charges} charges`, shape: CLASSES[a.classId].shape, color: CLASSES[a.classId].color }));
  if (tab === 2) return ENEMIES.map((e) => ({
    name: e.name, sub: `HP ${e.hp} · MV ${e.move} · RG ${e.range}`,
    text: e.commander ? "Tide Court commander" : e.kind, shape: e.shape, color: e.color }));
  if (tab === 3) return COMMANDERS.map((c) => ({
    name: c.name, sub: c.title, text: c.intent, shape: "crown", color: c.color }));
  return Array.from({ length: 24 }, (_, i) => RELICS[(i * 13) % 96]).map((r) => ({
    name: r.name, sub: `RELIC · TIER ${r.tier}`, text: r.effect, shape: "bell", color: "#b45309" }));
}

function renderDistricts(ctx, state) {
  DISTRICTS.forEach((d, i) => {
    const x = 16 + (i % 2) * 632, y = 120 + Math.floor(i / 2) * 76;
    panel(ctx, x, y, 620, 66, "#ffffff", d.color);
    rr(ctx, x + 10, y + 10, 64, 46, 9); ctx.fillStyle = d.color; ctx.fill();
    txt(ctx, `${i + 1}`, x + 42, y + 34, 30, "#ffffff", "center");
    txt(ctx, d.name, x + 88, y + 22, 19, INK);
    wrap(ctx, d.rule, x + 88, y + 44, 360, 13.5, "#5b4a2f", 15, 600);
    txt(ctx, `12 missions · ${d.bells} bells · grid 11x8`, x + 606, y + 24, 14.5, d.color, "right");
    txt(ctx, `par ${MISSIONS[i * 12].par}s`, x + 606, y + 46, 14.5, INK, "right");
  });
  txt(ctx, "12 districts x 12 missions = 144 missions. Each district bends one rule of the frozen second.",
    16, 588, 15.5, INK);
  drawNumberStrip(ctx);
  txt(ctx, "Press M for the mission map · C or Esc to return", W / 2, 690, 16, INK, "center");
}

export function renderMissions(ctx, state) {
  drawBackground(ctx);
  drawHeader(ctx, state, "144 MISSIONS · 12 DISTRICTS");
  DISTRICTS.forEach((d, di) => {
    const x = 16 + (di % 4) * 316, y = 58 + Math.floor(di / 4) * 176;
    panel(ctx, x, y, 304, 166, "#ffffff", d.color);
    rr(ctx, x, y, 304, 40, 12); ctx.fillStyle = d.color; ctx.fill();
    txt(ctx, `${di + 1}. ${d.name}`, x + 12, y + 21, 16.5, "#ffffff");
    for (let m = 0; m < 12; m++) {
      const mission = MISSIONS[di * 12 + m];
      const cx = x + 10 + (m % 6) * 48, cy = y + 50 + Math.floor(m / 6) * 52;
      const current = mission.id === state.mission.id;
      rr(ctx, cx, cy, 42, 44, 9); ctx.fillStyle = current ? GOLD : "#fff8ea"; ctx.fill();
      ctx.strokeStyle = d.color; ctx.lineWidth = current ? 4 : 2; ctx.stroke();
      txt(ctx, `${m + 1}`, cx + 21, cy + 16, 19, INK, "center");
      txt(ctx, `${mission.par}s`, cx + 21, cy + 34, 11.5, "#5b4a2f", "center");
      addButton(cx, cy, 42, 44, "mission", mission.id);
    }
  });
  txt(ctx, "Pick a mission: 60 orders, ring the bells or defeat the Tide Court force before the second hand completes its circle. M / Esc: back.",
    16, 596, 16, INK);
  drawNumberStrip(ctx);
  txt(ctx, "Every mission: grid 11x8 · named commander · frozen arrows · fire · rising tide", W / 2, 690, 16, INK, "center");
}

export function renderAudit(ctx, state) {
  drawBackground(ctx);
  const r = state.result || { outcome: "win", grade: "A", score: 0, used: state.orders, par: state.mission.par, why: "" };
  drawHeader(ctx, state, `AUDIT · ${state.secondsLeft} SECONDS LEFT`);
  // Grade medallion.
  ctx.beginPath(); ctx.arc(150, 210, 108, 0, 7);
  ctx.fillStyle = r.outcome === "win" ? "#14532d" : RED; ctx.fill();
  ctx.lineWidth = 8; ctx.strokeStyle = GOLD; ctx.stroke();
  txt(ctx, r.grade, 150, 196, 110, "#ffffff", "center");
  txt(ctx, r.outcome === "win" ? "SECOND HELD" : "SECOND LOST", 150, 268, 19, GOLD, "center");
  wrap(ctx, r.why, 34, 342, 240, 16.5, INK, 21);
  txt(ctx, "SCORE", 34, 430, 16, "#5b4a2f");
  txt(ctx, `${r.score.toLocaleString("en-US")}`, 34, 468, 52, INK);
  // Measured rows.
  const rows = [
    ["Seconds used", `${r.used} of 60`, `par ${r.par}s`, r.used <= r.par],
    ["Bells rung", `${state.bellsRung}/${state.bells.length}`, "harbour bells", state.bellsRung >= state.bells.length],
    ["Foes defeated", `${state.defeated.length}`, `of ${state.enemies.length} Tide Court`, state.defeated.length >= 4],
    ["Soldiers saved", `${state.saved}/5`, `${state.lost} lost`, state.lost === 0],
    ["Orders given", `${state.orders}`, "each moved the world 1s", true],
    ["Seconds to spare", `${state.secondsLeft}`, "before the tide", state.secondsLeft > 0],
  ];
  rows.forEach(([label, value, note, good], i) => {
    const y = 66 + i * 62;
    panel(ctx, 300, y, 560, 52, "#ffffff", good ? "#2a9d8f" : "#fb6107");
    txt(ctx, good ? "✓" : "!", 330, y + 27, 28, good ? "#2a9d8f" : "#fb6107", "center");
    txt(ctx, label, 362, y + 27, 19, INK);
    txt(ctx, value, 640, y + 27, 30, INK, "right");
    txt(ctx, note, 842, y + 27, 14.5, "#5b4a2f", "right");
  });
  // Defeated named enemies table.
  panel(ctx, 884, 66, 380, 372, "#f3e8ff", "#7b5ea7");
  txt(ctx, "DEFEATED — NAMED", 904, 92, 19, "#5b21b6");
  const fallen = state.defeated.slice(0, 6);
  if (!fallen.length) txt(ctx, "None fell. The bells did the work.", 904, 130, 16, INK);
  fallen.forEach((e, i) => {
    const y = 122 + i * 50;
    drawPortrait(ctx, e, 928, y, 19);
    txt(ctx, e.name, 958, y - 8, 16.5, INK);
    txt(ctx, e.commander ? e.title : e.kind, 958, y + 13, 13.5, "#5b4a2f");
    txt(ctx, "✓", 1236, y, 24, "#2a9d8f", "center");
  });
  // Relic unlocked + final squad.
  rr(ctx, 300, 446, 964, 66, 14); ctx.fillStyle = "#92400e"; ctx.fill();
  drawShape(ctx, "bell", 348, 479, 44, GOLD);
  txt(ctx, `RELIC UNLOCKED: ${state.relic.name} — ${state.relic.effect}.`, 386, 479, 19, "#ffffff");
  txt(ctx, "FINAL SQUAD", 300, 540, 15, INK);
  state.heroes.forEach((h, i) => {
    const x = 412 + i * 124;
    rr(ctx, x, 518, 118, 46, 10); ctx.fillStyle = "#ffffff"; ctx.fill();
    ctx.strokeStyle = h.alive ? "#2a9d8f" : RED; ctx.lineWidth = 2.5; ctx.stroke();
    drawPortrait(ctx, h, x + 22, 541, 17);
    txt(ctx, h.short, x + 44, 532, 14, h.alive ? INK : RED);
    txt(ctx, h.alive ? `${h.hp}/${h.maxHp} HP` : "LOST", x + 44, 551, 13, h.alive ? "#14532d" : RED);
  });
  rr(ctx, 1040, 518, 224, 48, 12); ctx.fillStyle = TEAL; ctx.fill();
  txt(ctx, "NEXT MISSION ➜", 1152, 543, 18, "#ffffff", "center");
  addButton(1040, 518, 224, 48, "nextMission", null);
  drawNumberStrip(ctx);
  txt(ctx, `${r.used} orders given · ${state.bellsRung}/${state.bells.length} bells rung · ${state.defeated.length} foes defeated · ${state.saved}/5 soldiers saved · ${state.secondsLeft} seconds to spare`, W / 2, 690, 16, INK, "center");
}
