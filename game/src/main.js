// main.js — THE HELD SECOND entry point: canvas, frame loop, mission flow.
// Time is frozen; every order moves arrows, fire, tide and enemies one second.

import { newGame } from "./world.js";
import { renderBattle, buttons, W, H } from "./render.js";
import { renderCodex, renderMissions, renderAudit } from "./screens.js";
import { attachInput } from "./input.js";
import { stagedState } from "./shots.js";

const canvas = document.getElementById("game");
canvas.width = W; canvas.height = H;
const ctx = canvas.getContext("2d");

const params = new URLSearchParams(location.search);
const seed = Number(params.get("seed") || 14);
const staged = stagedState(params.get("shot"), seed);

const game = {
  state: staged || newGame(0),
  dirty: true,
  startMission(id) {
    this.state = newGame(id);
    this.dirty = true;
  },
};

function frame() {
  if (game.dirty) {
    buttons.length = 0;
    const s = game.state;
    if (s.mode === "codex") renderCodex(ctx, s);
    else if (s.mode === "missions") renderMissions(ctx, s);
    else if (s.mode === "audit") renderAudit(ctx, s);
    else renderBattle(ctx, s);
    game.dirty = false;
  }
  requestAnimationFrame(frame);
}

attachInput(canvas, game);
frame();
window.__heldSecond = game; // lets a headless check inspect the live state
