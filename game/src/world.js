// world.js — one job: what a click does to a plot (plant, water,
// harvest, clear, compost) and where each plot sits on the canvas.

import {
  BEDS, COMPOST_COST, GARDEN, MOISTURE_MAX, MOISTURE_WATERED, PLOTS_PER_BED,
  TANK_CAPACITY, cropById,
} from "./config.js";
import { isMature, say } from "./state.js";

export function plotAt(state, px, py) {
  const { x, y, w, h } = GARDEN;
  const bedH = h / BEDS;
  const plotW = w / PLOTS_PER_BED;
  if (px < x || px >= x + w || py < y || py >= y + h) return null;
  const bed = Math.floor((py - y) / bedH);
  const col = Math.floor((px - x) / plotW);
  return state.plots[bed * PLOTS_PER_BED + col];
}

export function plotRect(plot) {
  const { x, y, w, h } = GARDEN;
  const bedH = h / BEDS;
  const plotW = w / PLOTS_PER_BED;
  const pad = 6;
  return {
    x: x + plot.col * plotW + pad,
    y: y + plot.bed * bedH + pad,
    w: plotW - pad * 2,
    h: bedH - pad * 2,
  };
}

export function applyTool(state, plot, playSound) {
  if (!plot) return false;
  switch (state.tool) {
    case "plant": return plantSeed(state, plot, playSound);
    case "water": return waterPlot(state, plot, playSound);
    case "harvest": return harvestPlot(state, plot, playSound);
    case "hoe": return clearPlot(state, plot, playSound);
    case "compost": return compostPlot(state, plot, playSound);
    default: return false;
  }
}

export function plantSeed(state, plot, playSound) {
  if (plot.snail) { shooSnail(state, plot, playSound); return true; }
  if (plot.crop) { say(state, "Something already grows here."); return false; }
  const crop = cropById(state.selectedCrop);
  if (state.seeds[crop.id] <= 0) {
    say(state, `No ${crop.name} seeds left — buy more in the seed shop.`);
    return false;
  }
  state.seeds[crop.id] -= 1;
  plot.crop = crop.id;
  plot.growth = 0;
  plot.withered = false;
  plot.regrown = false;
  plot.dryDays = 0;
  state.stats.planted += 1;
  say(state, `Planted ${crop.name}. Water it to help it grow.`);
  playSound("plant");
  return true;
}

export function waterPlot(state, plot, playSound) {
  if (plot.snail) { shooSnail(state, plot, playSound); return true; }
  if (state.tank <= 0) {
    say(state, "The can is empty — click the well to refill it.");
    return false;
  }
  state.tank -= 1;
  plot.moisture = Math.min(MOISTURE_MAX, plot.moisture + MOISTURE_WATERED);
  plot.dryDays = 0;
  state.stats.watered += 1;
  playSound("water");
  return true;
}

export function harvestPlot(state, plot, playSound) {
  if (plot.snail) { shooSnail(state, plot, playSound); return true; }
  if (!plot.crop) { say(state, "Nothing to harvest here."); return false; }
  if (plot.withered) { say(state, "It withered — clear it with the hoe."); return false; }
  if (!isMature(plot)) {
    say(state, `${cropById(plot.crop).name} is still growing.`);
    return false;
  }
  const crop = cropById(plot.crop);
  state.basket[crop.id] += 1;
  state.stats.harvested += 1;
  say(state, `Harvested a ${crop.name}! Sell it from the basket.`);
  playSound("harvest");
  if (crop.regrows && !plot.regrown) {
    // Strawberries fruit twice: back to a leafy plant, two days to go.
    plot.regrown = true;
    plot.growth = 0.5;
  } else {
    plot.crop = null;
    plot.growth = 0;
    plot.regrown = false;
  }
  return true;
}

export function clearPlot(state, plot, playSound) {
  if (plot.snail) { shooSnail(state, plot, playSound); return true; }
  if (!plot.crop) return false;
  const name = cropById(plot.crop).name;
  const wasWithered = plot.withered;
  plot.crop = null;
  plot.growth = 0;
  plot.withered = false;
  plot.regrown = false;
  say(state, `Cleared the ${wasWithered ? "withered " : ""}${name}.`);
  playSound("clear");
  return true;
}

export function compostPlot(state, plot, playSound) {
  if (plot.snail) { shooSnail(state, plot, playSound); return true; }
  if (!plot.crop || plot.withered) { say(state, "Compost needs a living plant."); return false; }
  if (plot.composted) { say(state, "This plant already had compost today."); return false; }
  if (state.compost <= 0) { say(state, "No compost left — buy more in the shop."); return false; }
  state.compost -= 1;
  plot.composted = true;
  plot.growth = Math.min(1, plot.growth + 1 / cropById(plot.crop).days);
  say(state, "Compost! The plant shoots up a little.");
  playSound("compost");
  return true;
}

export function shooSnail(state, plot, playSound) {
  plot.snail = false;
  state.stats.snailsShooed += 1;
  say(state, "Shooed the snail away before it could nibble.");
  playSound("shoo");
}

export function refillTank(state, playSound) {
  if (state.tank >= TANK_CAPACITY) return false;
  state.tank = TANK_CAPACITY;
  say(state, "Refilled the watering can at the well.");
  playSound("refill");
  return true;
}
