// config.js — tuning for TUMBUH: crops, seasons, weather, economy.
// One job: every number the game balances on lives here and nowhere else.

export const CANVAS_W = 1280;
export const CANVAS_H = 720;

export const DAYS_PER_SEASON = 7;
export const SEASONS = [
  { id: "spring", name: "Spring", color: "#f7a8c4", dark: "#c96a92", soil: "#7a5230" },
  { id: "summer", name: "Summer", color: "#ffd94d", dark: "#c79a12", soil: "#8a5a2e" },
  { id: "autumn", name: "Autumn", color: "#ff9a3d", dark: "#c96a1e", soil: "#6e4a26" },
  { id: "winter", name: "Winter", color: "#a8d8f0", dark: "#5b8fb0", soil: "#5d4a38" },
];

export const YEAR_DAYS = 28;
export const FESTIVAL_GOAL = 400; // coins at day 28 for three stars

// A crop pays off on its own schedule. days = watered days to mature.
// stageCount = visible growth stages (seed, sprout, leafy, mature...).
// hardy crops still grow in winter; the rest stall until spring.
export const CROPS = [
  {
    id: "turnip", name: "Turnip", days: 2, stages: 3,
    seedCost: 3, sell: 8, favored: "spring", hardy: true, regrows: false,
    leaf: "#5da24a", fruit: "#f2ead8", fruitShape: "root",
    blurb: "Fast and humble. Ready in 2 days.",
  },
  {
    id: "carrot", name: "Carrot", days: 3, stages: 4,
    seedCost: 5, sell: 14, favored: "autumn", hardy: true, regrows: false,
    leaf: "#3f8f3a", fruit: "#ff8c2e", fruitShape: "root",
    blurb: "Sweet in autumn soil. 3 days.",
  },
  {
    id: "pea", name: "Pea", days: 4, stages: 4,
    seedCost: 6, sell: 18, favored: "spring", hardy: false, regrows: false,
    leaf: "#4da34d", fruit: "#7ed957", fruitShape: "pod",
    blurb: "Climbs a little trellis. 4 days.",
  },
  {
    id: "sunflower", name: "Sunflower", days: 4, stages: 4,
    seedCost: 7, sell: 20, favored: "summer", hardy: false, regrows: false,
    leaf: "#3e7d32", fruit: "#ffcf3d", fruitShape: "flower",
    blurb: "Turns to follow the sun. 4 days.",
  },
  {
    id: "tomato", name: "Tomato", days: 5, stages: 4,
    seedCost: 10, sell: 32, favored: "summer", hardy: false, regrows: false,
    leaf: "#2f7d33", fruit: "#e83a2e", fruitShape: "round",
    blurb: "The summer star. 5 days.",
  },
  {
    id: "strawberry", name: "Strawberry", days: 6, stages: 4,
    seedCost: 12, sell: 40, favored: "spring", hardy: false, regrows: true,
    leaf: "#2e7d32", fruit: "#ff4d6d", fruitShape: "berry",
    blurb: "Fruits twice — harvest, then it grows back.",
  },
  {
    id: "pumpkin", name: "Pumpkin", days: 7, stages: 4,
    seedCost: 14, sell: 55, favored: "autumn", hardy: false, regrows: false,
    leaf: "#2e6b2e", fruit: "#ff7a1a", fruitShape: "round",
    blurb: "Slow, huge, worth the wait. 7 days.",
  },
];

// The market wants one crop per season and pays double for it.
export const SEASON_DEMAND = {
  spring: "strawberry",
  summer: "tomato",
  autumn: "pumpkin",
  winter: "carrot",
};

export const WEATHER = {
  sunny: { name: "Sunny", dry: 40, icon: "☀", chance: 0.55 },
  cloudy: { name: "Cloudy", dry: 25, icon: "☁", chance: 0.25 },
  rain: { name: "Rain", dry: 0, icon: "🌧", chance: 0.20 },
  snow: { name: "Snow", dry: 0, icon: "❄", chance: 0.0 },
};

export const START_COINS = 40;
export const START_SEEDS = { turnip: 3, carrot: 2, pea: 1, sunflower: 0, tomato: 0, strawberry: 0, pumpkin: 0 };
export const TANK_CAPACITY = 12;
export const WATER_PER_PLOT = 1;
export const MOISTURE_WATERED = 60;
export const MOISTURE_MAX = 100;
export const DRY_DAYS_TO_WITHER = 2;
export const COMPOST_COST = 8;
export const COMPOST_START = 2;
export const SNAIL_CHANCE_PER_DAY = 0.3;

export const BEDS = 4;
export const PLOTS_PER_BED = 6;

// Garden geometry (canvas coordinates).
export const GARDEN = { x: 24, y: 84, w: 848, h: 560 };
export const SIDEBAR = { x: 888, y: 84, w: 368, h: 560 };
export const TOPBAR = { x: 0, y: 0, w: 1280, h: 64 };

export function cropById(id) {
  return CROPS.find((c) => c.id === id);
}

export function seasonOfDay(day) {
  return SEASONS[Math.min(3, Math.floor((day - 1) / DAYS_PER_SEASON))];
}

export function seasonIndexOfDay(day) {
  return Math.min(3, Math.floor((day - 1) / DAYS_PER_SEASON));
}
