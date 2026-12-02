// ui.js — one job: where every button and panel sits on the canvas,
// and what a click at a point means. Render draws these rects; input
// hit-tests them. Nothing else decides layout.

import { CROPS, GARDEN, SIDEBAR } from "./config.js";

export const TOPBAR_H = 64;

// Top bar buttons.
export const BTN_SOUND = { x: 1004, y: 12, w: 64, h: 40 };
export const BTN_END_DAY = { x: 1120, y: 12, w: 136, h: 40 };
export const BTN_TANK = { x: 880, y: 12, w: 120, h: 40 };

// Sidebar panels.
export const PANEL_CALENDAR = { x: SIDEBAR.x, y: SIDEBAR.y, w: SIDEBAR.w, h: 148 };
export const PANEL_TOOLS = { x: SIDEBAR.x, y: 240, w: SIDEBAR.w, h: 64 };
export const PANEL_SEEDS = { x: SIDEBAR.x, y: 312, w: SIDEBAR.w, h: 160 };
export const PANEL_BASKET = { x: SIDEBAR.x, y: 480, w: SIDEBAR.w, h: 164 };

export const TOOLS = [
  { id: "plant", label: "Plant", icon: "🌱", key: "1" },
  { id: "water", label: "Water", icon: "💧", key: "W" },
  { id: "harvest", label: "Harvest", icon: "✋", key: "H" },
  { id: "hoe", label: "Hoe", icon: "🪓", key: "X" },
  { id: "compost", label: "Compost", icon: "🌿", key: "C" },
];

export function toolButtonRect(i) {
  const gap = 6;
  const w = (PANEL_TOOLS.w - gap * (TOOLS.length - 1)) / TOOLS.length;
  return { x: PANEL_TOOLS.x + i * (w + gap), y: PANEL_TOOLS.y + 26, w, h: 32 };
}

export function seedRowRect(i) {
  return { x: PANEL_SEEDS.x + 8, y: PANEL_SEEDS.y + 26 + i * 19, w: PANEL_SEEDS.w - 16, h: 18 };
}

export function seedBuyRect(i) {
  const row = seedRowRect(i);
  return { x: row.x + row.w - 52, y: row.y, w: 52, h: 18 };
}

export const BTN_SELL = { x: PANEL_BASKET.x + 8, y: PANEL_BASKET.y + PANEL_BASKET.h - 34, w: 110, h: 26 };
export const BTN_COMPOST_BUY = { x: PANEL_BASKET.x + 126, y: PANEL_BASKET.y + PANEL_BASKET.h - 34, w: 150, h: 26 };
export const BTN_CONTINUE = { x: 540, y: 470, w: 200, h: 48 };
export const BTN_AGAIN = { x: 540, y: 560, w: 200, h: 48 };

export function calendarCellRect(day) {
  // 4 rows (seasons) x 7 columns (days in season), with a season label
  // column on the left.
  const gridX = PANEL_CALENDAR.x + 56;
  const gridY = PANEL_CALENDAR.y + 44;
  const cw = (PANEL_CALENDAR.w - 66) / 7;
  const ch = 22;
  const row = Math.floor((day - 1) / 7);
  const col = (day - 1) % 7;
  return { x: gridX + col * cw, y: gridY + row * ch, w: cw - 2, h: ch - 2 };
}

export function inRect(px, py, r) {
  return px >= r.x && px < r.x + r.w && py >= r.y && py < r.y + r.h;
}

// What does a click at canvas point (px, py) mean, given the screen?
export function hitTest(state, px, py) {
  if (state.screen === "title") return { type: "start" };
  if (state.screen === "dayEnd") {
    if (inRect(px, py, BTN_CONTINUE)) return { type: "continue" };
    return { type: "none" };
  }
  if (state.screen === "festival") {
    if (inRect(px, py, BTN_AGAIN)) return { type: "again" };
    return { type: "none" };
  }
  if (inRect(px, py, BTN_SOUND)) return { type: "sound" };
  if (inRect(px, py, BTN_END_DAY)) return { type: "endDay" };
  if (inRect(px, py, BTN_TANK)) return { type: "tank" };
  for (let i = 0; i < TOOLS.length; i++) {
    if (inRect(px, py, toolButtonRect(i))) return { type: "tool", tool: TOOLS[i].id };
  }
  for (let i = 0; i < CROPS.length; i++) {
    if (inRect(px, py, seedBuyRect(i))) return { type: "buy", cropId: CROPS[i].id };
    if (inRect(px, py, seedRowRect(i))) return { type: "seed", cropId: CROPS[i].id };
  }
  if (inRect(px, py, BTN_SELL)) return { type: "sell" };
  if (inRect(px, py, BTN_COMPOST_BUY)) return { type: "compostBuy" };
  if (px >= GARDEN.x && px < GARDEN.x + GARDEN.w && py >= GARDEN.y && py < GARDEN.y + GARDEN.h) {
    return { type: "garden", px, py };
  }
  return { type: "none" };
}
