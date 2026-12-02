// render.js — one job: draw everything the player sees, on one canvas.
// No images, no fonts from the network: canvas paths and system fonts.

import {
  BEDS, CANVAS_H, CANVAS_W, CROPS, FESTIVAL_GOAL, GARDEN, PLOTS_PER_BED,
  SEASONS, TANK_CAPACITY, cropById, seasonIndexOfDay, seasonOfDay,
} from "./config.js";
import { drawCrop, drawSnail, drawWithered } from "./crops.js";
import { basketValue, isMature, seasonDemandCrop, sellPrice, stageOf, totalWorth } from "./state.js";
import { plotRect } from "./world.js";
import {
  BTN_AGAIN, BTN_COMPOST_BUY, BTN_CONTINUE, BTN_END_DAY, BTN_SELL, BTN_SOUND,
  BTN_TANK, PANEL_BASKET, PANEL_CALENDAR, PANEL_SEEDS, PANEL_TOOLS, TOOLS,
  TOPBAR_H, calendarCellRect, seedBuyRect, seedRowRect, toolButtonRect,
} from "./ui.js";

function rr(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function panel(ctx, r, fill = "rgba(255,252,240,0.94)") {
  ctx.fillStyle = fill;
  rr(ctx, r.x, r.y, r.w, r.h, 12);
  ctx.fill();
  ctx.strokeStyle = "rgba(90,60,20,0.25)";
  ctx.lineWidth = 1.5;
  ctx.stroke();
}

function text(ctx, s, x, y, size, color, weight = "600", align = "left") {
  ctx.fillStyle = color;
  ctx.font = `${weight} ${size}px "DejaVu Sans", sans-serif`;
  ctx.textAlign = align;
  ctx.textBaseline = "middle";
  ctx.fillText(s, x, y);
}

function button(ctx, r, label, active, disabled = false) {
  ctx.fillStyle = disabled ? "#c9c2b2" : active ? "#4d8a3d" : "#fffdf4";
  rr(ctx, r.x, r.y, r.w, r.h, 8);
  ctx.fill();
  ctx.strokeStyle = active ? "#2f6b28" : "rgba(90,60,20,0.35)";
  ctx.lineWidth = 1.5;
  ctx.stroke();
  text(ctx, label, r.x + r.w / 2, r.y + r.h / 2 + 1, Math.min(15, r.h * 0.42), disabled ? "#8a8272" : active ? "#fff" : "#4a3a22", "700", "center");
}

// --- small drawn icons (no emoji: headless fonts may not have them) ---
function drawSunIcon(ctx, x, y, r) {
  ctx.fillStyle = "#ffcf3d";
  ctx.beginPath();
  ctx.arc(x, y, r * 0.55, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = "#ffcf3d";
  ctx.lineWidth = 2;
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    ctx.beginPath();
    ctx.moveTo(x + Math.cos(a) * r * 0.75, y + Math.sin(a) * r * 0.75);
    ctx.lineTo(x + Math.cos(a) * r, y + Math.sin(a) * r);
    ctx.stroke();
  }
}

function drawCloudIcon(ctx, x, y, r) {
  ctx.fillStyle = "#e8eef2";
  ctx.beginPath();
  ctx.arc(x - r * 0.5, y, r * 0.5, 0, Math.PI * 2);
  ctx.arc(x + r * 0.4, y - r * 0.15, r * 0.6, 0, Math.PI * 2);
  ctx.arc(x + r * 0.7, y + r * 0.2, r * 0.4, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillRect(x - r, y - r * 0.2, r * 1.9, r * 0.5);
}

function drawWeatherIcon(ctx, kind, x, y, r) {
  if (kind === "sunny") drawSunIcon(ctx, x, y, r);
  else if (kind === "cloudy") drawCloudIcon(ctx, x, y, r);
  else if (kind === "rain") {
    drawCloudIcon(ctx, x, y - r * 0.25, r * 0.8);
    ctx.strokeStyle = "#5b8fb0";
    ctx.lineWidth = 2;
    for (let i = -1; i <= 1; i++) {
      ctx.beginPath();
      ctx.moveTo(x + i * r * 0.5, y + r * 0.4);
      ctx.lineTo(x + i * r * 0.5 - r * 0.15, y + r * 0.85);
      ctx.stroke();
    }
  } else {
    drawCloudIcon(ctx, x, y - r * 0.25, r * 0.8);
    ctx.fillStyle = "#a8d8f0";
    for (let i = -1; i <= 1; i++) {
      ctx.beginPath();
      ctx.arc(x + i * r * 0.5, y + r * 0.55, r * 0.12, 0, Math.PI * 2);
      ctx.fill();
    }
  }
}

function drawCoinIcon(ctx, x, y, r) {
  ctx.fillStyle = "#ffcf3d";
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = "#c79a12";
  ctx.lineWidth = 2;
  ctx.stroke();
  text(ctx, "c", x, y + 1, r * 1.3, "#8a6d00", "700", "center");
}

function drawWateringCan(ctx, x, y, s, tilt = -0.25) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(tilt);
  // Body.
  ctx.fillStyle = "#5b8fb0";
  rr(ctx, -14 * s, -10 * s, 28 * s, 20 * s, 6 * s);
  ctx.fill();
  ctx.strokeStyle = "#3a6a8a";
  ctx.lineWidth = 2 * s;
  ctx.stroke();
  // Spout.
  ctx.strokeStyle = "#3a6a8a";
  ctx.lineWidth = 4 * s;
  ctx.lineCap = "round";
  ctx.beginPath();
  ctx.moveTo(12 * s, -4 * s);
  ctx.lineTo(26 * s, 2 * s);
  ctx.stroke();
  // Rose.
  ctx.fillStyle = "#7fb3d5";
  ctx.beginPath();
  ctx.arc(28 * s, 4 * s, 5 * s, 0, Math.PI * 2);
  ctx.fill();
  // Handle.
  ctx.strokeStyle = "#3a6a8a";
  ctx.lineWidth = 3 * s;
  ctx.beginPath();
  ctx.arc(-14 * s, 0, 9 * s, Math.PI * 0.6, Math.PI * 1.5);
  ctx.stroke();
  // Droplets.
  ctx.fillStyle = "#7fc4e8";
  for (let i = 0; i < 3; i++) {
    ctx.beginPath();
    ctx.arc(30 * s + i * 3 * s, (12 + i * 6) * s, 2.2 * s, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

function drawToolIcon(ctx, tool, x, y, s) {
  if (tool === "plant") {
    ctx.strokeStyle = "#3f7a33";
    ctx.lineWidth = 2.5 * s;
    ctx.beginPath();
    ctx.moveTo(x, y + 8 * s);
    ctx.lineTo(x, y - 2 * s);
    ctx.stroke();
    ctx.fillStyle = "#5da24a";
    ctx.beginPath();
    ctx.ellipse(x - 6 * s, y - 4 * s, 6 * s, 3 * s, -0.6, 0, Math.PI * 2);
    ctx.ellipse(x + 6 * s, y - 4 * s, 6 * s, 3 * s, 0.6, 0, Math.PI * 2);
    ctx.fill();
  } else if (tool === "water") {
    drawWateringCan(ctx, x - 4 * s, y, s * 0.7, 0);
  } else if (tool === "harvest") {
    ctx.fillStyle = "#e8b04b";
    ctx.beginPath();
    ctx.arc(x, y, 8 * s, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#5da24a";
    ctx.beginPath();
    ctx.ellipse(x, y - 9 * s, 4 * s, 2.5 * s, 0, 0, Math.PI * 2);
    ctx.fill();
  } else if (tool === "hoe") {
    ctx.strokeStyle = "#8a6d3b";
    ctx.lineWidth = 3 * s;
    ctx.beginPath();
    ctx.moveTo(x - 8 * s, y + 8 * s);
    ctx.lineTo(x + 6 * s, y - 6 * s);
    ctx.stroke();
    ctx.fillStyle = "#9aa0a6";
    ctx.beginPath();
    ctx.moveTo(x + 6 * s, y - 6 * s);
    ctx.lineTo(x + 12 * s, y - 2 * s);
    ctx.lineTo(x + 8 * s, y + 2 * s);
    ctx.closePath();
    ctx.fill();
  } else {
    ctx.fillStyle = "#6b8f3e";
    for (let i = 0; i < 3; i++) {
      ctx.beginPath();
      ctx.ellipse(x - 6 * s + i * 6 * s, y + (i % 2) * 4 * s, 4 * s, 2.5 * s, 0.5, 0, Math.PI * 2);
      ctx.fill();
    }
  }
}

// --- screens ---

export function draw(state, t) {
  const canvas = state.canvas;
  const ctx = canvas.getContext("2d");
  drawBackdrop(ctx, state, t);
  if (state.screen === "title") { drawTitle(ctx, state, t); return; }
  drawTopBar(ctx, state);
  drawGarden(ctx, state, t);
  drawSidebar(ctx, state);
  drawBottomBar(ctx, state);
  drawCursorTool(ctx, state, t);
  if (state.screen === "dayEnd") drawDayEnd(ctx, state);
  if (state.screen === "festival") drawFestival(ctx, state);
}

function drawBackdrop(ctx, state, t) {
  const season = seasonOfDay(state.day);
  const sky = {
    spring: ["#bfe3f2", "#e8f6e8"],
    summer: ["#8ecff0", "#e8f7d8"],
    autumn: ["#f2c98a", "#f7e8c8"],
    winter: ["#c8dcea", "#eef3f6"],
  }[season.id];
  const g = ctx.createLinearGradient(0, 0, 0, CANVAS_H);
  g.addColorStop(0, sky[0]);
  g.addColorStop(1, sky[1]);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);
  // Grass strip behind the garden.
  ctx.fillStyle = season.id === "winter" ? "#dfe9e4" : season.id === "autumn" ? "#a8b06a" : "#8fbf6a";
  ctx.fillRect(0, GARDEN.y - 8, CANVAS_W, GARDEN.h + 24);
  ctx.fillStyle = "rgba(0,0,0,0.06)";
  ctx.fillRect(0, GARDEN.y - 8, CANVAS_W, 4);
  // Drifting clouds.
  ctx.fillStyle = "rgba(255,255,255,0.75)";
  for (let i = 0; i < 3; i++) {
    const cx = ((t * 6 + i * 420) % 1400) - 60;
    drawCloudIcon(ctx, cx, 34 + i * 14, 26);
  }
  // Rain or snow streaks.
  if (state.weather === "rain" || state.weather === "snow") {
    ctx.strokeStyle = state.weather === "rain" ? "rgba(91,143,176,0.5)" : "rgba(255,255,255,0.9)";
    ctx.lineWidth = 2;
    for (let i = 0; i < 40; i++) {
      const x = (i * 137 + t * 90) % 1300 - 10;
      const y = (i * 89 + t * 260) % 720;
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x - 4, y + (state.weather === "rain" ? 14 : 6));
      ctx.stroke();
    }
  }
}

function drawTopBar(ctx, state) {
  ctx.fillStyle = "rgba(60,40,16,0.85)";
  ctx.fillRect(0, 0, CANVAS_W, TOPBAR_H);
  text(ctx, "TUMBUH", 24, 33, 24, "#ffe9a8", "800");
  text(ctx, "a garden of four seasons", 168, 36, 13, "#d8c9a0", "400");
  drawCoinIcon(ctx, 355, 32, 12);
  text(ctx, `${state.coins}`, 373, 33, 20, "#fff", "700");
  const season = seasonOfDay(state.day);
  text(ctx, `Day ${state.day} / 28`, 440, 26, 17, "#fff", "700");
  text(ctx, `${season.name} · goal ${FESTIVAL_GOAL}c`, 440, 48, 13, "#d8c9a0", "400");
  drawWeatherIcon(ctx, state.weather, 620, 26, 14);
  text(ctx, `${state.weather} today`, 640, 26, 15, "#fff", "600");
  drawWeatherIcon(ctx, state.forecast[0], 620, 50, 10);
  text(ctx, `tomorrow: ${state.forecast[0]}`, 640, 50, 13, "#d8c9a0", "400");
  // Tank button (click to refill at the well).
  button(ctx, BTN_TANK, `Water ${state.tank}/${TANK_CAPACITY}`, false);
  button(ctx, BTN_SOUND, state.muted ? "Muted" : "Sound", state.muted);
  button(ctx, BTN_END_DAY, "End Day  →", true);
}

function drawGarden(ctx, state, t) {
  // Bed strips.
  for (let bed = 0; bed < BEDS; bed++) {
    const bedY = GARDEN.y + (bed * GARDEN.h) / BEDS;
    const bedH = GARDEN.h / BEDS;
    ctx.fillStyle = "rgba(0,0,0,0.12)";
    rr(ctx, GARDEN.x - 4, bedY - 4, GARDEN.w + 8, bedH + 4, 14);
    ctx.fill();
  }
  for (const plot of state.plots) {
    const r = plotRect(plot);
    // Soil darkens with moisture.
    const moist = plot.moisture / 100;
    const base = plot.withered ? [110, 88, 60] : [122 - moist * 22, 84 - moist * 14, 48 - moist * 6];
    ctx.fillStyle = `rgb(${base[0] | 0},${base[1] | 0},${base[2] | 0})`;
    rr(ctx, r.x, r.y, r.w, r.h, 10);
    ctx.fill();
    // Furrows.
    ctx.strokeStyle = "rgba(0,0,0,0.15)";
    ctx.lineWidth = 2;
    for (let f = 1; f <= 2; f++) {
      ctx.beginPath();
      ctx.moveTo(r.x + 10, r.y + (r.h * f) / 3);
      ctx.lineTo(r.x + r.w - 10, r.y + (r.h * f) / 3);
      ctx.stroke();
    }
    const cx = r.x + r.w / 2;
    const soilY = r.y + r.h - 18;
    if (plot.crop) {
      if (plot.withered) drawWithered(ctx, cx, soilY, r.w * 0.5, t);
      else {
        const crop = cropById(plot.crop);
        drawCrop(ctx, crop, stageOf(plot), cx, soilY, r.w * 0.62, t);
        if (isMature(plot)) {
          // A soft glow says "ready to pick".
          ctx.strokeStyle = `rgba(255,207,61,${0.5 + 0.3 * Math.sin(t * 3)})`;
          ctx.lineWidth = 3;
          rr(ctx, r.x + 2, r.y + 2, r.w - 4, r.h - 4, 9);
          ctx.stroke();
          text(ctx, "READY", cx, r.y + 13, 11, "#ffe9a8", "800", "center");
        }
      }
    }
    if (plot.snail) drawSnail(ctx, cx + 22, soilY, r.w * 0.5, t);
    // Moisture bar.
    ctx.fillStyle = "rgba(0,0,0,0.3)";
    rr(ctx, r.x + 12, r.y + r.h - 8, r.w - 24, 4, 2);
    ctx.fill();
    ctx.fillStyle = moist > 0.5 ? "#5aa8e8" : moist > 0.2 ? "#8ab8d8" : "#c9a86a";
    rr(ctx, r.x + 12, r.y + r.h - 8, (r.w - 24) * moist, 4, 2);
    ctx.fill();
  }
  // Hover highlight on the plot under the mouse.
  if (state.mouse && state.mouse.inside && state.screen === "play") {
    const px = state.mouse.x, py = state.mouse.y;
    if (px >= GARDEN.x && px < GARDEN.x + GARDEN.w && py >= GARDEN.y && py < GARDEN.y + GARDEN.h) {
      ctx.strokeStyle = "rgba(255,255,255,0.7)";
      ctx.lineWidth = 2;
      ctx.strokeRect(px - 20, py - 20, 40, 40);
    }
  }
}

function drawSidebar(ctx, state) {
  drawCalendar(ctx, state);
  drawTools(ctx, state);
  drawSeeds(ctx, state);
  drawBasket(ctx, state);
}

function drawCalendar(ctx, state) {
  panel(ctx, PANEL_CALENDAR);
  text(ctx, "Season Calendar", PANEL_CALENDAR.x + 12, PANEL_CALENDAR.y + 15, 14, "#4a3a22", "700");
  const demand = cropById(seasonDemandCrop(state));
  text(ctx, `Market wants ${demand.name} ×2`, PANEL_CALENDAR.x + PANEL_CALENDAR.w - 12, PANEL_CALENDAR.y + 15, 12, "#a34d00", "700", "right");
  for (let d = 1; d <= 28; d++) {
    const r = calendarCellRect(d);
    const s = SEASONS[seasonIndexOfDay(d)];
    ctx.fillStyle = d === state.day ? "#fff" : s.color;
    ctx.globalAlpha = d === state.day ? 1 : 0.75;
    rr(ctx, r.x, r.y, r.w, r.h, 4);
    ctx.fill();
    ctx.globalAlpha = 1;
    if (d === state.day) {
      ctx.strokeStyle = "#2f6b28";
      ctx.lineWidth = 2;
      ctx.stroke();
    }
    text(ctx, `${d}`, r.x + r.w / 2, r.y + r.h / 2 + 1, 11, "#3a2c14", d === state.day ? "800" : "600", "center");
    if (d === 28) text(ctx, "★", r.x + r.w - 8, r.y + 6, 9, "#a34d00", "800", "center");
  }
  const seasons = ["Spring", "Summer", "Autumn", "Winter"];
  seasons.forEach((name, i) => {
    const r = calendarCellRect(i * 7 + 1);
    text(ctx, name, PANEL_CALENDAR.x + 10, r.y + r.h / 2 + 1, 10, "#8a7a5a", "600");
  });
}

function drawTools(ctx, state) {
  panel(ctx, PANEL_TOOLS);
  text(ctx, "Tools", PANEL_TOOLS.x + 12, PANEL_TOOLS.y + 13, 13, "#4a3a22", "700");
  TOOLS.forEach((tool, i) => {
    const r = toolButtonRect(i);
    const active = state.tool === tool.id;
    ctx.fillStyle = active ? "#4d8a3d" : "#fffdf4";
    rr(ctx, r.x, r.y, r.w, r.h, 7);
    ctx.fill();
    ctx.strokeStyle = active ? "#2f6b28" : "rgba(90,60,20,0.35)";
    ctx.lineWidth = 1.5;
    ctx.stroke();
    drawToolIcon(ctx, tool.id, r.x + r.w / 2, r.y + 10, 0.7);
    text(ctx, tool.label, r.x + r.w / 2, r.y + 25, 10, active ? "#fff" : "#4a3a22", "700", "center");
    if (tool.id === "compost") text(ctx, `×${state.compost}`, r.x + r.w - 3, r.y + 7, 9, active ? "#d8f0c8" : "#8a7a5a", "700", "right");
  });
}

function drawSeeds(ctx, state) {
  panel(ctx, PANEL_SEEDS);
  text(ctx, "Seed Shop — click a seed, then a plot", PANEL_SEEDS.x + 12, PANEL_SEEDS.y + 14, 12, "#4a3a22", "700");
  CROPS.forEach((crop, i) => {
    const row = seedRowRect(i);
    const selected = state.selectedCrop === crop.id && state.tool === "plant";
    if (selected) {
      ctx.fillStyle = "#e8f0d8";
      rr(ctx, row.x, row.y, row.w, row.h, 5);
      ctx.fill();
    }
    ctx.fillStyle = crop.fruit;
    ctx.beginPath();
    ctx.arc(row.x + 8, row.y + 9, 5, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = "rgba(0,0,0,0.25)";
    ctx.lineWidth = 1;
    ctx.stroke();
    const fav = crop.favored === seasonOfDay(state.day).id ? " ★" : "";
    text(ctx, `${crop.name}${fav}`, row.x + 18, row.y + 9, 12, "#3a2c14", selected ? "800" : "600");
    text(ctx, `${crop.days}d`, row.x + 118, row.y + 9, 11, "#8a7a5a", "600");
    text(ctx, `own ${state.seeds[crop.id]}`, row.x + 158, row.y + 9, 11, state.seeds[crop.id] > 0 ? "#2f6b28" : "#b04a3a", "700");
    const buy = seedBuyRect(i);
    button(ctx, buy, `Buy ${crop.seedCost}c`, false, state.coins < crop.seedCost);
  });
}

function drawBasket(ctx, state) {
  panel(ctx, PANEL_BASKET);
  text(ctx, "Harvest Basket", PANEL_BASKET.x + 12, PANEL_BASKET.y + 15, 14, "#4a3a22", "700");
  const items = CROPS.filter((c) => state.basket[c.id] > 0);
  if (items.length === 0) {
    text(ctx, "Empty — harvest something ripe!", PANEL_BASKET.x + 12, PANEL_BASKET.y + 44, 12, "#8a7a5a", "400");
  } else {
    const shown = items.slice(0, 5);
    shown.forEach((crop, i) => {
      const y = PANEL_BASKET.y + 36 + i * 15;
      ctx.fillStyle = crop.fruit;
      ctx.beginPath();
      ctx.arc(PANEL_BASKET.x + 18, y, 5, 0, Math.PI * 2);
      ctx.fill();
      text(ctx, `${crop.name} ×${state.basket[crop.id]}`, PANEL_BASKET.x + 28, y, 11, "#3a2c14", "600");
      text(ctx, `${state.basket[crop.id] * sellPrice(state, crop.id)}c`, PANEL_BASKET.x + PANEL_BASKET.w - 12, y, 11, "#2f6b28", "700", "right");
    });
    if (items.length > 5) text(ctx, `…and ${items.length - 5} more`, PANEL_BASKET.x + 28, PANEL_BASKET.y + 36 + 5 * 15, 11, "#8a7a5a", "400");
  }
  const value = basketValue(state);
  text(ctx, `Basket value: ${value}c`, PANEL_BASKET.x + 12, PANEL_BASKET.y + PANEL_BASKET.h - 40, 12, "#4a3a22", "700");
  button(ctx, BTN_SELL, `Sell all (${value}c)`, false, value <= 0);
  button(ctx, BTN_COMPOST_BUY, `Buy compost 8c (×${state.compost})`, false, state.coins < 8);
}

function drawBottomBar(ctx, state) {
  ctx.fillStyle = "rgba(60,40,16,0.85)";
  ctx.fillRect(0, 652, CANVAS_W, 68);
  const last = state.log[0] || "Plant seeds, water them, and harvest before the festival on Day 28.";
  text(ctx, last, 24, 676, 14, "#ffe9a8", "600");
  text(ctx, "1–7 seeds · W water · H harvest · X hoe · C compost · R refill · Space end day · M sound", 24, 700, 12, "#d8c9a0", "400");
  const worth = totalWorth(state);
  text(ctx, `Worth: ${worth}c / ${FESTIVAL_GOAL}c`, 1256, 676, 14, "#fff", "700", "right");
  ctx.fillStyle = "rgba(255,255,255,0.25)";
  rr(ctx, 1000, 690, 256, 8, 4);
  ctx.fill();
  ctx.fillStyle = "#ffd94d";
  rr(ctx, 1000, 690, 256 * Math.min(1, worth / FESTIVAL_GOAL), 8, 4);
  ctx.fill();
}

function drawCursorTool(ctx, state, t) {
  if (state.screen !== "play") return;
  const m = state.mouse || { x: -100, y: -100, inside: false };
  const cx = state.virtualCursor ? state.virtualCursor.x : m.x;
  const cy = state.virtualCursor ? state.virtualCursor.y : m.y;
  const show = state.virtualCursor || (m.inside && cx >= GARDEN.x && cx < GARDEN.x + GARDEN.w && cy >= GARDEN.y && cy < GARDEN.y + GARDEN.h);
  if (!show) return;
  if (state.tool === "water") {
    drawWateringCan(ctx, cx + 10, cy - 26, 1.35, -0.15);
  } else if (state.tool === "plant") {
    const crop = cropById(state.selectedCrop);
    ctx.globalAlpha = 0.85;
    drawCrop(ctx, crop, 1, cx, cy + 8, 40, t);
    ctx.globalAlpha = 1;
  }
}

function drawTitle(ctx, state, t) {
  // A decorative garden strip along the bottom.
  ctx.fillStyle = "#6e4a26";
  ctx.fillRect(0, 560, CANVAS_W, 160);
  ctx.fillStyle = "#7a5230";
  for (let i = 0; i < 24; i++) {
    const x = 40 + i * 52;
    drawCrop(ctx, CROPS[i % CROPS.length], 2 + (i % 2), x, 640, 44, t + i);
  }
  text(ctx, "TUMBUH", CANVAS_W / 2, 190, 84, "#fff", "800", "center");
  text(ctx, "a garden of four seasons", CANVAS_W / 2, 250, 24, "#ffe9a8", "400", "center");
  text(ctx, "Plant seeds. Water them. Harvest before the festival.", CANVAS_W / 2, 320, 20, "#fff", "600", "center");
  text(ctx, "Crops pay off on different schedules — a pumpkin takes 7 days, a turnip 2.", CANVAS_W / 2, 350, 16, "#e8e0c8", "400", "center");
  text(ctx, "The market pays double for one crop each season. Rain waters for free.", CANVAS_W / 2, 376, 16, "#e8e0c8", "400", "center");
  const pulse = 0.7 + 0.3 * Math.sin(t * 3);
  ctx.globalAlpha = pulse;
  text(ctx, "Click to start  ·  mouse + keyboard", CANVAS_W / 2, 450, 22, "#ffd94d", "700", "center");
  ctx.globalAlpha = 1;
  text(ctx, "28 days · 7 crops · 4 seasons · one harvest festival", CANVAS_W / 2, 520, 14, "#d8c9a0", "400", "center");
}

function drawDayEnd(ctx, state) {
  ctx.fillStyle = "rgba(30,20,8,0.55)";
  ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);
  panel(ctx, { x: 390, y: 130, w: 500, h: 380 });
  const r = state.dayReport || { grew: 0, matured: [], withered: [], snails: 0, rained: false };
  const endedDay = state.day - 1;
  text(ctx, `Day ${endedDay} ends — ${seasonOfDay(endedDay).name} ${((endedDay - 1) % 7) + 1}`, 640, 165, 20, "#4a3a22", "800", "center");
  const lines = [
    `${r.grew} plants grew a little.`,
    r.matured.length ? `${r.matured.length} crop${r.matured.length > 1 ? "s" : ""} ripened: ${[...new Set(r.matured)].map((id) => cropById(id).name).join(", ")}.` : "Nothing ripened yet — keep watering.",
    r.withered.length ? `${r.withered.length} plant${r.withered.length > 1 ? "s" : ""} withered from thirst. Clear it with the hoe.` : "Nothing withered.",
    r.snails ? `${r.snails} snail${r.snails > 1 ? "s" : ""} nibbled overnight. Click snails to shoo them.` : "No snails visited.",
    r.rained ? "Rain fell — every bed is soaked and the can is full." : `Tomorrow: ${state.weather}.`,
  ];
  lines.forEach((line, i) => text(ctx, line, 640, 215 + i * 30, 15, "#3a2c14", "500", "center"));
  text(ctx, `Coins ${state.coins} · Worth ${totalWorth(state)}c / ${FESTIVAL_GOAL}c`, 640, 400, 15, "#2f6b28", "700", "center");
  button(ctx, BTN_CONTINUE, "Continue to Day " + state.day, true);
}

function drawFestival(ctx, state) {
  ctx.fillStyle = "rgba(30,20,8,0.6)";
  ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);
  panel(ctx, { x: 340, y: 110, w: 600, h: 480 });
  text(ctx, "Harvest Festival!", 640, 155, 34, "#4a3a22", "800", "center");
  text(ctx, "28 days of gardening, done.", 640, 195, 16, "#8a7a5a", "400", "center");
  // Stars.
  for (let i = 0; i < 3; i++) {
    const x = 580 + i * 60;
    ctx.fillStyle = i < state.stars ? "#ffd94d" : "#d8d2c2";
    ctx.beginPath();
    for (let p = 0; p < 10; p++) {
      const a = -Math.PI / 2 + (p / 10) * Math.PI * 2;
      const rad = p % 2 === 0 ? 26 : 11;
      ctx[p === 0 ? "moveTo" : "lineTo"](x + Math.cos(a) * rad, 240 + Math.sin(a) * rad);
    }
    ctx.closePath();
    ctx.fill();
  }
  text(ctx, `Final worth: ${state.score} coins`, 640, 310, 24, "#2f6b28", "800", "center");
  text(ctx, state.stars === 3 ? "A legendary harvest! The village feasts for a week."
    : state.stars === 2 ? "A fine harvest — the festival table is full."
    : state.stars === 1 ? "A modest harvest. Next season will be better."
    : "The garden gave little this year. Try planting earlier next time.", 640, 345, 15, "#3a2c14", "500", "center");
  text(ctx, `Planted ${state.stats.planted} · Watered ${state.stats.watered} · Harvested ${state.stats.harvested} · Sold ${state.stats.sold}`, 640, 400, 14, "#4a3a22", "600", "center");
  text(ctx, `Snails shooed: ${state.stats.snailsShooed}`, 640, 428, 14, "#4a3a22", "600", "center");
  button(ctx, BTN_AGAIN, "Play again", true);
}
