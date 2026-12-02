// state.js — one job: the session's state and the rules that move it
// from one day to the next (growth, weather, coins, the festival arc).

import {
  BEDS, COMPOST_START, CROPS, DAYS_PER_SEASON, FESTIVAL_GOAL, PLOTS_PER_BED,
  SEASON_DEMAND, SEASONS, SNAIL_CHANCE_PER_DAY, START_COINS, START_SEEDS,
  TANK_CAPACITY, WEATHER, YEAR_DAYS, cropById, seasonIndexOfDay, seasonOfDay,
} from "./config.js";
import { chance, mulberry32 } from "./random.js";

export function newGame(seed) {
  const rng = mulberry32(seed);
  const plots = [];
  for (let bed = 0; bed < BEDS; bed++) {
    for (let col = 0; col < PLOTS_PER_BED; col++) {
      plots.push({
        bed, col,
        crop: null,      // crop id or null
        growth: 0,       // 0..1, mature at 1
        moisture: 30,    // 0..100, carries between days
        dryDays: 0,      // consecutive days without water
        composted: false,
        snail: false,    // a snail is camping on this plot
        regrown: false,  // strawberry already gave its second harvest
        withered: false,
      });
    }
  }
  const state = {
    screen: "title", // title | play | dayEnd | festival
    seed,
    rng,
    day: 1,
    coins: START_COINS,
    seeds: { ...START_SEEDS },
    basket: {},      // crop id -> harvested count waiting to sell
    compost: COMPOST_START,
    tank: TANK_CAPACITY,
    plots,
    weather: rollWeather(rng, 1),
    forecast: [rollWeather(rng, 2), rollWeather(rng, 3)],
    tool: "plant",   // plant | water | harvest | hoe | compost
    selectedCrop: "turnip",
    log: [],
    dayReport: null, // summary shown after End Day
    score: 0,
    stars: 0,
    muted: false,
    stats: { planted: 0, watered: 0, harvested: 0, sold: 0, snailsShooed: 0 },
  };
  CROPS.forEach((c) => { state.basket[c.id] = 0; });
  return state;
}

export function rollWeather(rng, day) {
  const season = seasonOfDay(day);
  if (season.id === "winter") {
    const r = rng();
    if (r < 0.35) return "snow";
    if (r < 0.6) return "cloudy";
    return "sunny";
  }
  const r = rng();
  if (r < WEATHER.sunny.chance) return "sunny";
  if (r < WEATHER.sunny.chance + WEATHER.cloudy.chance) return "cloudy";
  return "rain";
}

export function seasonDemandCrop(state) {
  return SEASON_DEMAND[seasonOfDay(state.day).id];
}

export function sellPrice(state, cropId) {
  const crop = cropById(cropId);
  return crop.sell * (seasonDemandCrop(state) === cropId ? 2 : 1);
}

export function basketValue(state) {
  return CROPS.reduce((sum, c) => sum + state.basket[c.id] * sellPrice(state, c.id), 0);
}

export function totalWorth(state) {
  return state.coins + basketValue(state);
}

export function sellAll(state) {
  const value = basketValue(state);
  if (value <= 0) return 0;
  let count = 0;
  CROPS.forEach((c) => { count += state.basket[c.id]; state.basket[c.id] = 0; });
  state.coins += value;
  state.stats.sold += count;
  say(state, `Sold ${count} harvest for ${value} coins.`);
  return value;
}

export function buySeeds(state, cropId, n = 1) {
  const crop = cropById(cropId);
  const cost = crop.seedCost * n;
  if (state.coins < cost) { say(state, `Not enough coins for ${crop.name} seeds.`); return false; }
  state.coins -= cost;
  state.seeds[cropId] += n;
  say(state, `Bought ${n} ${crop.name} seed${n > 1 ? "s" : ""} for ${cost} coins.`);
  return true;
}

export function buyCompost(state) {
  if (state.coins < 8) { say(state, "Not enough coins for compost."); return false; }
  state.coins -= 8;
  state.compost += 1;
  say(state, "Bought compost — it hurries one plant along.");
  return true;
}

export function say(state, text) {
  state.log.unshift(text);
  if (state.log.length > 4) state.log.pop();
}

// One watered day's growth for a plot, as a 0..1 fraction of the crop's
// whole life. Season-favoured crops grow half again as fast.
export function dailyGrowth(state, plot) {
  const crop = cropById(plot.crop);
  if (!crop) return 0;
  if (seasonOfDay(state.day).id === "winter" && !crop.hardy) return 0;
  let gain = 1 / crop.days;
  if (crop.favored === seasonOfDay(state.day).id) gain *= 1.5;
  if (plot.composted) gain += 1 / crop.days;
  return gain;
}

export function isMature(plot) {
  return plot.crop !== null && plot.growth >= 1 && !plot.withered;
}

export function stageOf(plot) {
  if (!plot.crop) return -1;
  const crop = cropById(plot.crop);
  if (plot.withered) return -2;
  return Math.min(crop.stages - 1, Math.floor(plot.growth * crop.stages));
}

// End the day: grow what was watered, dry the soil, roll tomorrow's
// weather, and let a snail nibble if one was left alone.
export function endDay(state) {
  const report = { grew: 0, matured: [], withered: [], snails: 0, rained: false };
  const season = seasonOfDay(state.day);
  const weather = state.weather;

  for (const plot of state.plots) {
    if (plot.snail) {
      // A snail left overnight eats a day of growth.
      plot.growth = Math.max(0, plot.growth - 1 / (plot.crop ? cropById(plot.crop).days : 1));
      report.snails += 1;
      plot.snail = false;
    }
    if (weather === "rain" || weather === "snow") {
      plot.moisture = 100;
      plot.dryDays = 0;
    } else {
      plot.moisture = Math.max(0, plot.moisture - WEATHER[weather].dry);
      if (plot.moisture <= 0) plot.dryDays += 1;
      else plot.dryDays = 0;
    }
    if (!plot.crop || plot.withered) continue;
    const wasMature = plot.growth >= 1;
    if (plot.moisture > 0 || weather === "rain" || weather === "snow") {
      plot.growth = Math.min(1, plot.growth + dailyGrowth(state, plot));
      report.grew += 1;
    }
    if (!wasMature && plot.growth >= 1) report.matured.push(plot.crop);
    if (plot.dryDays >= 2 && plot.growth < 1) {
      plot.withered = true;
      report.withered.push(plot.crop);
    }
    plot.composted = false;
  }
  if (weather === "rain" || weather === "snow") {
    report.rained = true;
    state.tank = TANK_CAPACITY;
  }

  // A new snail may move in overnight.
  if (chance(state.rng, SNAIL_CHANCE_PER_DAY)) {
    const growing = state.plots.filter((p) => p.crop && !p.withered && p.growth > 0 && p.growth < 1);
    if (growing.length) {
      growing[Math.floor(state.rng() * growing.length)].snail = true;
    }
  }

  state.day += 1;
  if (state.day > YEAR_DAYS) {
    finishFestival(state);
    return report;
  }
  state.weather = state.forecast[0];
  state.forecast = [state.forecast[1], rollWeather(state.rng, state.day + 2)];
  state.dayReport = report;
  state.screen = "dayEnd";
  return report;
}

export function finishFestival(state) {
  state.score = totalWorth(state);
  state.stars = state.score >= FESTIVAL_GOAL ? 3 : state.score >= 250 ? 2 : state.score >= 120 ? 1 : 0;
  state.screen = "festival";
  say(state, `Harvest Festival! Final worth ${state.score} coins — ${state.stars} star${state.stars === 1 ? "" : "s"}.`);
}

export function seasonDayLabel(day) {
  const season = seasonOfDay(day);
  const inSeason = ((day - 1) % DAYS_PER_SEASON) + 1;
  return `${season.name} ${inSeason}`;
}

export { SEASONS };
