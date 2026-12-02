/* shots.js — four staged, deterministic scenes built from the game's own state:
   the campaign cover, a watering mid-action, the growth diary, and a finished
   job with its score breakdown and harvest replay. Opened as ?shot=cover etc. */
(function (root) {
  'use strict';

  var C = root.SG.config;
  var game = root.SG.game;
  var campaign = root.SG.campaign;

  function setBed(state, i, cropId, growth, extra) {
    var bed = state.beds[i];
    bed.crop = cropId;
    bed.growth = growth;
    bed.pest = !!extra.pest;
    bed.wilted = !!extra.wilted;
    bed.water = extra.water;
    bed.soil = extra.soil;
    bed.nutrient = extra.nutrient;
    bed.plantedOn = 0;
    bed.totalHarvested = extra.total || 0;
    return bed;
  }

  function finishJobs(state, upto, starList) {
    for (var i = 0; i < upto; i++) {
      state.jobs[i].done = true;
      state.jobs[i].stars = starList[i % starList.length];
      state.jobs[i].best = 520 + i * 34;
    }
  }

  function cover(state) {
    state.season = 0;
    state.day = 14;
    state.coins = 64;
    state.stars = 8;
    state.tank = 28;
    state.tankMax = 40;
    state.compost = 5;
    state.harvestKg = 12.4;
    state.waterUsed = 41;
    state.wilted = 0;
    state.harvested = { radish: 6, lettuce: 4, chive: 2 };
    state.seeds.radish = 2;
    state.seeds.lettuce = 3;
    state.seeds.chive = 4;
    state.seeds.pea = 2;
    finishJobs(state, 3, [3, 2, 3]);
    state.jobs[3].done = false;
    state.jobStats.planted = 4;
    state.jobStats.harvestKg = 12.4;
    state.jobStats.byCrop = { radish: 7.2, chive: 2.4 };
    state.lastHarvest = { crop: 'radish', name: 'Radish', kg: 7.2, coins: 36, bed: 0 };
    setBed(state, 0, 'radish', 100, { water: 64, soil: 72, nutrient: 58, total: 7.2 });
    setBed(state, 1, 'lettuce', 74, { water: 48, soil: 66, nutrient: 52 });
    setBed(state, 2, 'carrot', 42, { water: 71, soil: 59, nutrient: 44 });
    setBed(state, 3, 'pea', 14, { water: 38, soil: 74, nutrient: 36 });
    state.tool = 'can';
    state.selectedSeed = 'lettuce';
    state.pour = { bed: 1, at: 0 };
    state.anim.t = 0.42;
    state.mouse = { x: 820, y: 300 };
  }

  function play(state) {
    state.season = 1;
    state.day = 9;
    state.coins = 52;
    state.stars = 10;
    state.tank = 22;
    state.tankMax = 40;
    state.compost = 7;
    state.harvestKg = 24.8;
    state.waterUsed = 58;
    state.wilted = 1;
    state.harvested = { radish: 9, lettuce: 6, chive: 3, tomato: 4, basil: 2 };
    finishJobs(state, 4, [3, 2, 2, 3]);
    state.jobs[4].done = false;
    state.jobStats.byCrop = { tomato: 2.8 };
    setBed(state, 0, 'tomato', 68, { water: 44, soil: 63, nutrient: 49 });
    setBed(state, 1, 'basil', 31, { water: 36, soil: 70, nutrient: 42 });
    setBed(state, 2, 'tomato', 86, { water: 52, soil: 61, nutrient: 51, pest: true });
    setBed(state, 3, 'bean', 100, { water: 47, soil: 68, nutrient: 40, total: 2.4 });
    state.tool = 'can';
    state.selectedSeed = 'tomato';
    state.pour = { bed: 1, at: 0 };
    state.anim.t = 0.55;
    state.mouse = { x: 480, y: 250 };
    state.toast = { text: 'Bed 2 · Wall watered +34% — growth now 5.2% a day', age: 0.35 };
    state.ui.hoverBed = 1;
  }

  function growth(state) {
    state.season = 1;
    state.day = 19;
    state.coins = 88;
    state.stars = 13;
    state.tank = 34;
    state.tankMax = 40;
    state.compost = 4;
    state.harvestKg = 31.2;
    state.harvested = { tomato: 8, basil: 4, bean: 6, radish: 5, pea: 3 };
    state.seeds.tomato = 2;
    finishJobs(state, 5, [3, 2, 3, 2, 3]);
    state.jobs[5].done = false;
    setBed(state, 0, 'tomato', 74, { water: 61, soil: 58, nutrient: 47 });
    setBed(state, 1, 'pumpkin', 100, { water: 55, soil: 76, nutrient: 63, total: 11.2 });
    setBed(state, 2, 'basil', 48, { water: 42, soil: 64, nutrient: 38 });
    setBed(state, 3, 'bean', 16, { water: 68, soil: 70, nutrient: 44 });
    state.diaryBed = 0;
    state.screen = 'growth';
    state.tool = 'seeds';
    state.selectedSeed = 'tomato';
    state.anim.t = 0.4;
    state.mouse = { x: 700, y: 400 };
  }

  function end(state) {
    state.season = 2;
    state.day = 22;
    state.coins = 168;
    state.stars = 18;
    state.tank = 31;
    state.tankMax = 80;
    state.compost = 8;
    state.harvestKg = 54.2;
    state.waterUsed = 63;
    state.wilted = 0;
    state.harvested = { pumpkin: 16, beetroot: 7, squash: 9, leek: 4, tomato: 12 };
    state.upgrades = ['brass-can', 'copper-can', 'rain-barrel', 'compost-bin', 'beehive'];
    finishJobs(state, 8, [3, 2, 3, 3, 2, 3, 2, 3]);
    state.jobs[8].done = true;
    state.jobs[8].stars = 3;
    state.jobs[8].best = 531;
    state.tries = [
      { job: 'Midsummer Feast', stars: 3, score: 744, day: 17, season: 1 },
      { job: 'Bee Highway', stars: 2, score: 690, day: 12, season: 1 },
      { job: 'First Radishes', stars: 3, score: 640, day: 6, season: 0 }
    ];
    state.jobStats.harvestKg = 42.4;
    state.jobStats.singleBest = 16.4;
    state.jobStats.wilted = 0;
    state.jobStats.earned = 96;
    state.lastHarvest = { crop: 'pumpkin', name: 'Pumpkin', kg: 16.4, coins: 66, bed: 1 };
    setBed(state, 0, 'beetroot', 100, { water: 58, soil: 64, nutrient: 52, total: 3.1 });
    setBed(state, 1, 'pumpkin', 35, { water: 62, soil: 81, nutrient: 70, total: 16.4 });
    setBed(state, 2, 'squash', 82, { water: 45, soil: 67, nutrient: 46 });
    setBed(state, 3, 'leek', 55, { water: 51, soil: 72, nutrient: 41 });
    state.tool = 'basket';
    state.selectedSeed = 'pumpkin';
    state.anim.t = 0.4;
    state.mouse = { x: 700, y: 380 };
    campaign.finishJob(state, 8);
    state.screen = 'game';
  }

  var scenes = { cover: cover, play: play, growth: growth, end: end };

  function apply(state, name) {
    var fn = scenes[name] || scenes.cover;
    fn(state);
    state.freeze = true;
    state.shot = name;
    return state;
  }

  root.SG = root.SG || {};
  root.SG.shots = { scenes: scenes, apply: apply };
})(window);
