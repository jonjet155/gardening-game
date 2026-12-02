/* game.js — the state of a run and every action the player can take: choose a
   tool, plant, water, compost, spray, harvest, end the day, build an upgrade,
   load a saved layout and clear a job's result. */
(function (root) {
  'use strict';

  var C = root.SG.config;
  var crops = root.SG.crops;
  var beds = root.SG.beds;
  var weather = root.SG.weather;
  var market = root.SG.market;
  var campaign = root.SG.campaign;

  var START_SEEDS = {
    radish: 4, chive: 3, spinach: 3, lettuce: 3, pea: 3, carrot: 2, onion: 2,
    basil: 2, bean: 2, cucumber: 1, courgette: 1, chilli: 1, fennel: 1, tomato: 2,
    beetroot: 2, broccoli: 1, leek: 1, squash: 1, parsnip: 1, pumpkin: 2,
    salad: 2, kale: 2, garlic: 2, sprouting: 1
  };

  function createState(seed) {
    var rand = root.SG.random.makeRandom(seed || 7);
    var state = {
      seed: seed || 7,
      rand: rand,
      season: 0,
      day: 1,
      coins: C.startCoins,
      stars: 0,
      tank: 34,
      tankMax: C.tankBase,
      compost: 6,
      waterUsed: 0,
      coinsSpent: 0,
      harvestKg: 0,
      wilted: 0,
      harvested: {},
      seeds: Object.assign({}, START_SEEDS),
      beds: beds.makeBeds(),
      jobs: campaign.freshJobs(),
      tries: [],
      jobStats: campaign.freshStats(),
      jobStartDay: 1,
      result: null,
      screen: 'game',
      tool: 'can',
      selectedSeed: 'radish',
      upgrades: ['brass-can'],
      weather: [],
      mouse: { x: 640, y: 360 },
      ui: { hoverBed: -1, hoverZone: null },
      anim: { t: 0 },
      pour: null,
      toast: null,
      diaryBed: 1,
      zones: {},
      bedRects: [],
      lastHarvest: null,
      carry: { water: 0, soil: 0 },
      fairs: { entries: [], ribbons: 0 },
      market: market.create(0, 1),
      freeze: false
    };
    state.weather = weather.forecastFor(0, 1, rand);
    state.carry = beds.carried(state);
    return state;
  }

  function makeActions(getState, redraw) {
    function s() { return getState(); }

    function say(text) {
      s().toast = { text: text, age: 0 };
    }

    function afterAction() {
      var state = s();
      if (state.toast) state.toast.age = 0;
      campaign.checkComplete(state);
      if (state.result) state.screen = 'game';
    }

    return {
      selectTool: function (id) {
        var state = s();
        if (state.result) return;
        state.tool = id;
        state.screen = 'game';
        say(id === 'seeds' ? 'Seed tool — ' + crops.get(state.selectedSeed).name + ' packet ready.' : (C.tools.filter(function (t) { return t.id === id; })[0].name + ' in hand.'));
      },
      selectSeed: function (id) {
        var state = s();
        state.selectedSeed = id;
        state.tool = 'seeds';
        say(crops.get(id).name + ' selected — click a free bed to sow.');
      },
      orderSeeds: function () {
        var state = s();
        if (state.coins < 6) return say('A seed order costs 6 coins.');
        state.coins -= 6;
        state.coinsSpent += 6;
        state.seeds[state.selectedSeed] = (state.seeds[state.selectedSeed] || 0) + 5;
        say('+5 ' + crops.get(state.selectedSeed).name + ' packets delivered.');
        afterAction();
      },
      serveCustomer: function (id) {
        var state = s();
        if (state.result) return;
        var res = market.serve(state, id);
        say(res.msg);
        if (res.ok) afterAction();
      },
      sprayFirstPest: function () {
        var state = s();
        var bed = state.beds.filter(function (b) { return b.pest; })[0];
        if (!bed) return say('No pests to spray.');
        var res = beds.spray(state, bed.index);
        say(res.msg);
        afterAction();
      },
      useToolOnBed: function (i) {
        var state = s();
        if (state.result) return;
        var bed = state.beds[i];
        var res;
        if (state.tool === 'can') {
          res = beds.water(state, i);
          if (res.ok) state.pour = { bed: i, at: state.anim.t };
        } else if (state.tool === 'seeds') {
          res = beds.plant(state, i, state.selectedSeed);
        } else if (state.tool === 'basket') {
          res = beds.harvest(state, i);
        } else if (state.tool === 'compost') {
          res = beds.compost(state, i);
        } else {
          res = beds.tidy(state, i);
        }
        say(res.msg);
        afterAction();
      },
      endDay: function () {
        var state = s();
        if (state.result) { this.dismissResult(); return; }
        if (state.screen !== 'game') { state.screen = 'game'; return; }
        state.pour = null;
        var notes = beds.tickMorning(state);
        var carried = beds.carried(state);
        state.carry = carried;
        var closedWatered = state.beds.every(function (b) { return b.water >= 55; });
        if (closedWatered) state.jobStats.waterDays += 1;
        say(notes.length ? notes[0] : 'Night falls. Beds carry ' + carried.water + ' L of water and ' + carried.soil + '% soil into tomorrow.');
        campaign.checkComplete(state);
        if (state.result) return;

        state.day += 1;
        if (state.day > C.daysPerSeason) {
          state.day = 1;
          state.season = (state.season + 1) % 4;
          state.jobStartDay = 1;
          state.weather = weather.forecastFor(state.season, state.day, state.rand);
          var first = campaign.stockedCrops(state)[0];
          state.selectedSeed = first.id;
          say('A new season on the hill: ' + C.seasons[state.season].name + ' — the beds carry their water and soil over.');
        } else {
          var prev = state.weather;
          state.weather = [prev[1], prev[2], weather.nextDay(state.season, state.day + 2, state.rand)];
        }
        state.beds.forEach(function (b) { b.wateredToday = false; });
        // The lane sets up a fresh market every morning; yesterday's takings
        // stay on yesterday's ledger.
        state.market = market.roll(state);
        campaign.checkComplete(state);
      },
      dismissResult: function () {
        var state = s();
        var next = state.result && state.result.next;
        state.result = null;
        state.jobStats = campaign.freshStats();
        state.jobStartDay = state.day;
        state.tries = state.tries;
        if (next && next.season !== state.season) {
          state.season = next.season;
          state.day = 1;
          state.weather = weather.forecastFor(state.season, state.day, state.rand);
          state.selectedSeed = campaign.stockedCrops(state)[0].id;
          say('Back on the map: ' + next.name + ' opens in ' + C.seasons[next.season].name + '.');
        } else {
          say(next ? next.name + ' is open on the map.' : 'Every job on the hill is done.');
        }
      },
      openScreen: function (name) {
        var state = s();
        if (state.result) return;
        state.screen = state.screen === name ? 'game' : name;
        state.tool = state.tool;
      },
      closeScreen: function () {
        var state = s();
        state.screen = 'game';
      },
      setTool: function (id) {
        s().screen = 'game';
        s().tool = id;
      },
      buyUpgrade: function (id) {
        var state = s();
        var res = campaign.buyUpgrade(state, id);
        say(res.msg);
      },
      loadLayout: function (index) {
        var state = s();
        var res = campaign.loadLayout(state, index);
        say(res.msg);
        if (res.ok) state.screen = 'game';
        afterAction();
      },
      inspectMap: function () {
        var state = s();
        var idx = campaign.currentIndex(state);
        var job = C.jobs[idx];
        say('Map: ' + C.seasons[job.season].name + ' job ' + (idx + 1) + ' — ' + job.blurb);
      },
      tick: function (dt) {
        var state = s();
        state.anim.t += dt;
        if (state.toast) state.toast.age += dt;
        if (state.pour && !state.freeze && state.anim.t - state.pour.at > 0.9) state.pour = null;
        if (state.screen === 'game' && !state.result && !state.pour && state.ui.hoverBed >= 0) {
          state.toolCursor = true;
        }
      }
    };
  }

  root.SG = root.SG || {};
  root.SG.game = { createState: createState, makeActions: makeActions, START_SEEDS: START_SEEDS };
})(window);
