/* shots.js — four staged, deterministic scenes built from the game's own state:
   the campaign cover with all twelve beds, a watering mid-action, the growth
   diary, and a finished job with its score breakdown, harvest replay and the
   season's fair result. Opened as ?shot=cover etc. */
(function (root) {
  'use strict';

  var C = root.SG.config;
  var game = root.SG.game;
  var market = root.SG.market;
  var campaign = root.SG.campaign;

  // Stage the market counter for a scene: the lane's regulars in their usual
  // order, with the named orders already served and paid.
  function stageMarket(state, served) {
    state.market = market.create(state.season, state.day);
    var list = state.market.customers;
    var usual = ['mira', 'tomas', 'lia', 'rani', 'pip'];
    list.sort(function (a, b) { return usual.indexOf(a.id) - usual.indexOf(b.id); });
    for (var i = 0; i < served.length; i++) market.mark(state.market, served[i]);
    return state.market;
  }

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
    state.harvested = { radish: 6, lettuce: 4, chive: 2, pea: 1, onion: 1 };
    state.seeds.radish = 2;
    state.seeds.lettuce = 3;
    state.seeds.chive = 4;
    state.seeds.spinach = 2;
    state.seeds.pea = 2;
    state.seeds.onion = 1;
    finishJobs(state, 3, [3, 2, 3]);
    state.jobs[3].done = false;
    state.jobStats.planted = 4;
    state.jobStats.harvestKg = 12.4;
    state.jobStats.byCrop = { radish: 7.2, chive: 2.4 };
    state.lastHarvest = { crop: 'radish', name: 'Radish', kg: 7.2, coins: 36, bed: 0 };
    // Twelve beds, twelve different crops, all five stages on show.
    setBed(state, 0, 'radish', 100, { water: 64, soil: 72, nutrient: 58, total: 7.2 });
    setBed(state, 1, 'lettuce', 74, { water: 48, soil: 66, nutrient: 52 });
    setBed(state, 2, 'carrot', 42, { water: 71, soil: 59, nutrient: 44 });
    setBed(state, 3, 'pea', 14, { water: 38, soil: 74, nutrient: 36 });
    setBed(state, 4, 'chive', 5, { water: 58, soil: 70, nutrient: 48 });
    setBed(state, 5, 'spinach', 55, { water: 62, soil: 68, nutrient: 52 });
    setBed(state, 6, 'onion', 88, { water: 46, soil: 63, nutrient: 41 });
    setBed(state, 7, 'basil', 100, { water: 55, soil: 75, nutrient: 57, total: 1.1 });
    setBed(state, 8, 'tomato', 30, { water: 41, soil: 65, nutrient: 39 });
    setBed(state, 9, 'bean', 20, { water: 67, soil: 72, nutrient: 50 });
    setBed(state, 10, 'kale', 66, { water: 52, soil: 69, nutrient: 45 });
    setBed(state, 11, 'garlic', 96, { water: 44, soil: 80, nutrient: 61 });
    stageMarket(state, ['mira']);
    state.carry = { water: 26, soil: 69 };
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
    setBed(state, 4, 'cucumber', 55, { water: 60, soil: 66, nutrient: 47 });
    setBed(state, 5, 'chilli', 74, { water: 49, soil: 71, nutrient: 53 });
    setBed(state, 6, 'courgette', 22, { water: 58, soil: 64, nutrient: 38 });
    setBed(state, 7, 'fennel', 46, { water: 42, soil: 73, nutrient: 44 });
    setBed(state, 8, 'squash', 12, { water: 66, soil: 69, nutrient: 43 });
    setBed(state, 9, 'pumpkin', 8, { water: 39, soil: 76, nutrient: 50 });
    setBed(state, 10, 'salad', 92, { water: 55, soil: 62, nutrient: 46 });
    setBed(state, 11, 'kale', 30, { water: 47, soil: 70, nutrient: 41 });
    stageMarket(state, ['mira']);
    state.carry = { water: 24, soil: 67 };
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
    state.seeds.basil = 3;
    state.seeds.cucumber = 2;
    finishJobs(state, 5, [3, 2, 3, 2, 3]);
    state.jobs[5].done = false;
    setBed(state, 0, 'tomato', 74, { water: 61, soil: 58, nutrient: 47 });
    setBed(state, 1, 'pumpkin', 100, { water: 55, soil: 76, nutrient: 63, total: 11.2 });
    setBed(state, 2, 'basil', 48, { water: 42, soil: 64, nutrient: 38 });
    setBed(state, 3, 'bean', 16, { water: 68, soil: 70, nutrient: 44 });
    setBed(state, 4, 'cucumber', 63, { water: 57, soil: 67, nutrient: 50 });
    setBed(state, 5, 'chilli', 37, { water: 45, soil: 72, nutrient: 41 });
    setBed(state, 6, 'courgette', 88, { water: 51, soil: 65, nutrient: 48 });
    setBed(state, 7, 'fennel', 24, { water: 63, soil: 69, nutrient: 39 });
    setBed(state, 8, 'squash', 71, { water: 46, soil: 74, nutrient: 52 });
    setBed(state, 9, 'pumpkin', 9, { water: 40, soil: 78, nutrient: 55 });
    setBed(state, 10, 'salad', 96, { water: 58, soil: 60, nutrient: 44 });
    setBed(state, 11, 'kale', 52, { water: 49, soil: 71, nutrient: 43 });
    stageMarket(state, ['mira']);
    state.carry = { water: 22, soil: 68 };
    state.diaryBed = 2;
    state.screen = 'growth';
    state.tool = 'seeds';
    state.selectedSeed = 'basil';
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
    setBed(state, 4, 'beetroot', 46, { water: 60, soil: 70, nutrient: 49 });
    setBed(state, 5, 'broccoli', 71, { water: 48, soil: 66, nutrient: 44 });
    setBed(state, 6, 'parsnip', 34, { water: 57, soil: 75, nutrient: 52 });
    setBed(state, 7, 'pumpkin', 96, { water: 43, soil: 79, nutrient: 61, total: 12.2 });
    setBed(state, 8, 'squash', 18, { water: 65, soil: 68, nutrient: 40 });
    setBed(state, 9, 'leek', 88, { water: 52, soil: 71, nutrient: 47 });
    setBed(state, 10, 'garlic', 12, { water: 61, soil: 73, nutrient: 43 });
    setBed(state, 11, 'kale', 100, { water: 49, soil: 69, nutrient: 50, total: 2.6 });
    stageMarket(state, ['mira', 'tomas', 'lia', 'rani', 'pip']);
    state.carry = { water: 28, soil: 71 };
    state.fairs = {
      ribbons: 3,
      results: [
        { name: 'Harvest Fair', season: 2, day: 10, crop: 'pumpkin', kg: 16.4, place: 1, prize: '+90 c' },
        { name: 'Honey Fair', season: 1, day: 26, crop: 'basil', kg: 2.4, place: 2, prize: '+60 c' },
        { name: 'Midsummer Fair', season: 1, day: 12, crop: 'tomato', kg: 6.2, place: 1, prize: '+70 c' }
      ]
    };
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
