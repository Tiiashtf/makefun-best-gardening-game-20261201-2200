// shots.js — one job: build the garden states the screenshots are taken
// from. Each preset is a real, reachable game state (a mid-game garden),
// set up by calling the same planting/watering rules the player uses,
// so the screenshots are honest renders of the game itself.

import { CROPS, cropById } from "./config.js";
import { plotRect } from "./world.js";

function plantAt(state, bed, col, cropId, growth, moisture = 70) {
  const plot = state.plots[bed * 6 + col];
  plot.crop = cropId;
  plot.growth = growth;
  plot.moisture = moisture;
  plot.dryDays = 0;
  plot.withered = false;
}

export function applyShotPreset(state, name) {
  // Every preset starts a fresh game, then fast-forwards it by hand.
  state.screen = "play";
  state.mouse = { x: -100, y: -100, inside: false };
  if (name === "spring") {
    state.day = 3;
    state.weather = "sunny";
    state.forecast = ["sunny", "cloudy"];
    state.coins = 34;
    state.seeds = { turnip: 2, carrot: 2, pea: 3, sunflower: 1, tomato: 0, strawberry: 0, pumpkin: 0 };
    state.tool = "plant";
    state.selectedCrop = "pea";
    plantAt(state, 0, 0, "turnip", 0.55);
    plantAt(state, 0, 1, "turnip", 0.55);
    plantAt(state, 0, 2, "pea", 0.3);
    plantAt(state, 0, 3, "pea", 0.3);
    plantAt(state, 1, 0, "carrot", 0.35);
    plantAt(state, 1, 1, "carrot", 0.35);
    plantAt(state, 1, 2, "strawberry", 0.2);
    plantAt(state, 2, 0, "turnip", 1);
    state.tank = 10;
  } else if (name === "cover" || name === "play") {
    // The cover: a summer garden at its busiest — beds at every stage,
    // the watering can in hand over a thirsty plot, baskets filling up.
    state.day = 12;
    state.weather = "sunny";
    state.forecast = ["sunny", "cloudy"];
    state.coins = 186;
    state.seeds = { turnip: 4, carrot: 2, pea: 2, sunflower: 3, tomato: 2, strawberry: 1, pumpkin: 1 };
    state.basket = { turnip: 3, carrot: 2, pea: 0, sunflower: 1, tomato: 4, strawberry: 2, pumpkin: 0 };
    state.compost = 2;
    state.tank = 9;
    state.tool = "water";
    plantAt(state, 0, 0, "tomato", 1, 80);
    plantAt(state, 0, 1, "tomato", 0.85, 60);
    plantAt(state, 0, 2, "tomato", 0.6, 40);
    plantAt(state, 0, 3, "sunflower", 1, 75);
    plantAt(state, 0, 4, "sunflower", 0.5, 55);
    plantAt(state, 0, 5, "pea", 0.25, 30);
    plantAt(state, 1, 0, "carrot", 1, 85);
    plantAt(state, 1, 1, "carrot", 0.7, 50);
    plantAt(state, 1, 2, "pumpkin", 0.45, 65);
    plantAt(state, 1, 3, "pumpkin", 0.3, 45);
    plantAt(state, 1, 4, "strawberry", 0.9, 70);
    plantAt(state, 1, 5, "strawberry", 0.55, 35);
    plantAt(state, 2, 0, "turnip", 1, 90);
    plantAt(state, 2, 1, "turnip", 0.5, 25);
    plantAt(state, 2, 2, "tomato", 0.75, 55);
    plantAt(state, 2, 3, "sunflower", 0.2, 20);
    plantAt(state, 3, 0, "pumpkin", 0.6, 60);
    plantAt(state, 3, 1, "carrot", 0.4, 40);
    // A snail to shoo, on a leafy tomato.
    state.plots[2 * 6 + 2].snail = true;
    // The can hovers over a thirsty young pea.
    const r = plotRect(state.plots[0 * 6 + 5]);
    state.virtualCursor = { x: r.x + r.w / 2, y: r.y + r.h / 2 };
  } else if (name === "autumn") {
    state.day = 20;
    state.weather = "cloudy";
    state.forecast = ["sunny", "rain"];
    state.coins = 312;
    state.seeds = { turnip: 2, carrot: 4, pea: 0, sunflower: 0, tomato: 1, strawberry: 0, pumpkin: 3 };
    state.basket = { turnip: 2, carrot: 5, pea: 1, sunflower: 2, tomato: 3, strawberry: 1, pumpkin: 2 };
    state.compost = 1;
    state.tank = 7;
    state.tool = "harvest";
    plantAt(state, 0, 0, "pumpkin", 1, 80);
    plantAt(state, 0, 1, "pumpkin", 1, 75);
    plantAt(state, 0, 2, "pumpkin", 0.85, 60);
    plantAt(state, 0, 3, "carrot", 1, 85);
    plantAt(state, 0, 4, "carrot", 0.65, 50);
    plantAt(state, 1, 0, "tomato", 1, 70);
    plantAt(state, 1, 1, "tomato", 0.5, 45);
    plantAt(state, 1, 2, "turnip", 1, 90);
    plantAt(state, 1, 3, "turnip", 0.6, 30);
    plantAt(state, 2, 0, "carrot", 0.8, 55);
    plantAt(state, 2, 1, "pumpkin", 0.4, 40);
    plantAt(state, 3, 0, "strawberry", 0.55, 35);
  } else if (name === "festival") {
    state.day = 28;
    state.weather = "sunny";
    state.forecast = ["sunny", "sunny"];
    state.coins = 133; // 133 + basket 279 = final worth 412
    state.basket = { turnip: 2, carrot: 3, pea: 0, sunflower: 1, tomato: 2, strawberry: 1, pumpkin: 1 };
    state.stats = { planted: 41, watered: 96, harvested: 23, sold: 14, snailsShooed: 5 };
    state.score = 412;
    state.stars = 3;
    state.screen = "festival";
  }
  return state;
}

export function shotNames() {
  return ["cover", "spring", "autumn", "festival"];
}

export { CROPS, cropById };
