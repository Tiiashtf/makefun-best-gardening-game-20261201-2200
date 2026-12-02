// main.js — one job: boot the game, run the frame loop, and expose a
// small debug handle the play-test reads (window.__tumbuh).

import { CANVAS_H, CANVAS_W } from "./config.js";
import { SoundBank } from "./audio.js";
import { installInput } from "./input.js";
import { draw } from "./render.js";
import { applyShotPreset } from "./shots.js";
import { newGame } from "./state.js";

const params = new URLSearchParams(window.location.search);
const seedParam = Number.parseInt(params.get("seed") || "20261202", 10);
const seed = Number.isSafeInteger(seedParam) ? seedParam : 20261202;
const shot = params.get("shot");

const canvas = document.getElementById("game");
canvas.width = CANVAS_W;
canvas.height = CANVAS_H;

const sounds = new SoundBank();
const state = newGame(seed);
state.canvas = canvas;
state.mouse = { x: -100, y: -100, inside: false };
state.virtualCursor = null;

const errors = [];
window.addEventListener("error", (e) => errors.push(String(e.message || e.error)));

const hooks = {
  startGame() {
    if (state.screen !== "title") return;
    state.screen = "play";
    sounds.ensure();
    sounds.startMusic();
    sounds.play("day");
  },
  playSound(name) {
    sounds.play(name);
  },
  setMuted(muted) {
    sounds.setMuted(muted);
  },
  onAction() {
    // Actions redraw on the next frame; nothing else to do here.
  },
};

installInput(canvas, state, hooks);

if (shot) {
  // Screenshot mode: skip the title screen and show a real game state.
  sounds.muted = true;
  applyShotPreset(state, shot);
}

// Debug handle for the play-test: state and captured page errors.
window.__tumbuh = { state, errors };

let last = performance.now();
function frame(now) {
  const t = now / 1000;
  draw(state, t);
  requestAnimationFrame(frame);
  void last;
  last = now;
}
requestAnimationFrame(frame);
