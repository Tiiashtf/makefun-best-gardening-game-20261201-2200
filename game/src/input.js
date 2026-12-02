// input.js — one job: turn mouse and keyboard events into game actions.
// It knows the buttons (ui.js) and the plot actions (world.js); the game
// loop never reads raw events itself.

import { CROPS, cropById } from "./config.js";
import { buyCompost, buySeeds, endDay, sellAll } from "./state.js";
import { hitTest } from "./ui.js";
import { applyTool, plotAt, refillTank } from "./world.js";

export function installInput(canvas, state, hooks) {
  // hooks: { onAction(), playSound(name), requestRedraw() } — supplied by main.
  const toCanvas = (e) => {
    const rect = canvas.getBoundingClientRect();
    const scaleX = canvas.width / rect.width;
    const scaleY = canvas.height / rect.height;
    return {
      x: (e.clientX - rect.left) * scaleX,
      y: (e.clientY - rect.top) * scaleY,
    };
  };

  canvas.addEventListener("mousemove", (e) => {
    const p = toCanvas(e);
    state.mouse = { x: p.x, y: p.y, inside: true };
  });
  canvas.addEventListener("mouseleave", () => {
    state.mouse = { x: -100, y: -100, inside: false };
  });

  canvas.addEventListener("mousedown", (e) => {
    const p = toCanvas(e);
    state.mouse = { x: p.x, y: p.y, inside: true };
    handleClick(state, p.x, p.y, hooks);
  });

  window.addEventListener("keydown", (e) => {
    if (e.repeat) return;
    const k = e.key.toLowerCase();
    if (state.screen === "title" && (k === "enter" || k === " ")) {
      hooks.startGame();
      return;
    }
    if (state.screen === "dayEnd" && (k === "enter" || k === " ")) {
      state.screen = "play";
      hooks.onAction();
      return;
    }
    if (state.screen === "festival" && (k === "enter" || k === "r")) {
      window.location.reload();
      return;
    }
    if (state.screen !== "play") return;
    if (k >= "1" && k <= "7") {
      const crop = CROPS[Number(k) - 1];
      if (crop) {
        state.selectedCrop = crop.id;
        state.tool = "plant";
        hooks.onAction();
      }
      return;
    }
    switch (k) {
      case "w": state.tool = "water"; break;
      case "h": state.tool = "harvest"; break;
      case "x": state.tool = "hoe"; break;
      case "c": state.tool = "compost"; break;
      case "r": refillTank(state, hooks.playSound); break;
      case "m":
        state.muted = !state.muted;
        hooks.setMuted(state.muted);
        break;
      case " ": endDayAndReport(state, hooks); break;
      default: return;
    }
    hooks.onAction();
  });
}

export function endDayAndReport(state, hooks) {
  if (state.screen !== "play") return;
  const report = endDay(state);
  hooks.playSound(state.screen === "festival" ? "festival" : "day");
  hooks.onAction();
  return report;
}

export function handleClick(state, px, py, hooks) {
  const hit = hitTest(state, px, py);
  switch (hit.type) {
    case "start":
      hooks.startGame();
      return;
    case "continue":
      state.screen = "play";
      hooks.onAction();
      return;
    case "again":
      window.location.reload();
      return;
    case "sound":
      state.muted = !state.muted;
      hooks.setMuted(state.muted);
      return;
    case "endDay":
      endDayAndReport(state, hooks);
      return;
    case "tank":
      refillTank(state, hooks.playSound);
      hooks.onAction();
      return;
    case "tool":
      state.tool = hit.tool;
      hooks.onAction();
      return;
    case "seed":
      state.selectedCrop = hit.cropId;
      state.tool = "plant";
      hooks.onAction();
      return;
    case "buy": {
      const ok = buySeeds(state, hit.cropId, 1);
      hooks.playSound(ok ? "coin" : "error");
      hooks.onAction();
      return;
    }
    case "sell": {
      const value = sellAll(state);
      hooks.playSound(value > 0 ? "coin" : "error");
      hooks.onAction();
      return;
    }
    case "compostBuy": {
      const ok = buyCompost(state);
      hooks.playSound(ok ? "coin" : "error");
      hooks.onAction();
      return;
    }
    case "garden": {
      const plot = plotAt(state, hit.px, hit.py);
      if (plot) applyTool(state, plot, hooks.playSound);
      hooks.onAction();
      return;
    }
    default:
      return;
  }
}
