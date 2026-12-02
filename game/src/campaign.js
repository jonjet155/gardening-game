/* campaign.js — the fourteen named jobs on the hillside map, their goals and
   stars, the score breakdown for each try, the upgrade shop and the three saved
   bed layouts a gardener can load. */
(function (root) {
  'use strict';

  var C = root.SG.config;
  var crops = root.SG.crops;

  function freshStats() {
    return {
      harvestKg: 0,
      earned: 0,
      planted: 0,
      plantedKinds: {},
      byCrop: {},
      variety: {},
      waterDays: 0,
      wateredToday: 0,
      composted: 0,
      singleBest: 0,
      wilted: 0,
      pests: 0
    };
  }

  function freshJobs() {
    return C.jobs.map(function (job, i) {
      return { index: i, done: false, stars: 0, attempts: 0, best: 0 };
    });
  }

  function currentIndex(state) {
    for (var i = 0; i < state.jobs.length; i++) {
      if (!state.jobs[i].done) return i;
    }
    return state.jobs.length - 1;
  }

  // The year is one running count of 112 days; fairs are pinned to it.
  function absoluteDay(state) { return state.season * C.daysPerSeason + state.day; }

  function fairsOfSeason(season) {
    return C.fairs.filter(function (f) { return f.season === season; });
  }

  function fairAbsDay(fair) { return fair.season * C.daysPerSeason + fair.day; }

  function nextFair(state) {
    var now = absoluteDay(state);
    var list = C.fairs.slice().sort(function (a, b) { return fairAbsDay(a) - fairAbsDay(b); });
    for (var i = 0; i < list.length; i++) {
      if (fairAbsDay(list[i]) >= now) return list[i];
    }
    return list[list.length - 1];
  }

  function jobAt(state, i) { return C.jobs[i]; }

  function isUnlocked(state, i) {
    return i === 0 || state.jobs[i - 1].done;
  }

  function goalAmount(state, job) {
    return job.goal.amount;
  }

  function progressOf(state, job) {
    var s = state.jobStats;
    var have = 0;
    switch (job.goal.kind) {
      case 'crop': have = s.byCrop[job.goal.crop] || 0; break;
      case 'harvestKg': have = s.harvestKg; break;
      case 'earn': have = s.earned; break;
      case 'plant': have = s.planted; break;
      case 'waterDays': have = s.waterDays; break;
      case 'compost': have = s.composted; break;
      case 'singleHarvest': have = s.singleBest; break;
      case 'variety': have = Object.keys(s.variety).length; break;
      default: have = 0;
    }
    var need = goalAmount(state, job);
    return {
      have: have,
      need: need,
      pct: Math.max(0, Math.min(1, need ? have / need : 0)),
      text: fmt(have, job) + ' / ' + fmt(need, job) + ' ' + job.unit
    };
  }

  function fmt(v, job) {
    if (job.goal.kind === 'crop' || job.goal.kind === 'harvestKg' || job.goal.kind === 'singleHarvest') return v.toFixed(1);
    if (job.goal.kind === 'earn') return Math.round(v);
    return Math.round(v);
  }

  function starsFor(state, job) {
    var p = progressOf(state, job);
    if (p.have < p.need) return 0;
    if (p.have >= p.need * 2) return 3;
    if (p.have >= p.need * 1.5) return 2;
    return 1;
  }

  function breakdown(state, job, stars) {
    var s = state.jobStats;
    var seasonDay = state.day;
    var speed = Math.max(0, Math.round((28 - seasonDay) * 4));
    var rows = [
      { label: 'Harvest brought in', value: Math.round(s.harvestKg * 10), note: s.harvestKg.toFixed(1) + ' kg × 10' },
      { label: 'Water care', value: Math.max(0, Math.round(70 - Math.max(0, state.waterUsed - 24) * 1.2)), note: Math.round(state.waterUsed) + ' L used' },
      { label: 'Days to spare', value: speed, note: seasonDay + ' of 28 used' },
      { label: 'Nothing wilted', value: s.wilted === 0 ? 60 : Math.max(0, 60 - s.wilted * 25), note: s.wilted + ' wilted' }
    ];
    var total = rows.reduce(function (sum, r) { return sum + r.value; }, 0);
    return { rows: rows, total: total, stars: stars, jobId: job.id, jobName: job.name };
  }

  function checkComplete(state) {
    var i = currentIndex(state);
    var job = C.jobs[i];
    if (state.jobs[i].done) return null;
    if (progressOf(state, job).have < job.goal.amount) return null;
    return finishJob(state, i);
  }

  function finishJob(state, i) {
    var job = C.jobs[i];
    var entry = state.jobs[i];
    var stars = starsFor(state, job);
    var board = breakdown(state, job, stars);
    entry.done = true;
    entry.stars = Math.max(entry.stars, stars);
    entry.attempts += 1;
    entry.best = Math.max(entry.best, board.total);
    state.stars += stars;
    state.coins += job.reward;
    state.jobStats.earned += 0;
    var next = C.jobs[i + 1] || null;
    var result = {
      job: job,
      stars: stars,
      breakdown: board,
      reward: job.reward,
      next: next,
      day: state.day,
      season: state.season,
      replay: replayFor(state, job),
      historyLine: { job: job.name, stars: stars, score: board.total, day: state.day, season: state.season }
    };
    state.tries.unshift(result.historyLine);
    state.tries = state.tries.slice(0, 8);
    state.result = result;
    return result;
  }

  function replayFor(state, job) {
    var best = null;
    for (var i = 0; i < state.beds.length; i++) {
      var b = state.beds[i];
      if (b.totalHarvested > (best ? best.totalHarvested : 0)) best = b;
    }
    return {
      job: job.name,
      crop: state.lastHarvest ? state.lastHarvest.crop : 'pumpkin',
      kg: state.lastHarvest ? state.lastHarvest.kg : 9.8,
      bed: best ? best.index : 1,
      lines: [
        { at: 0.15, text: 'basket to the vine' },
        { at: 0.55, text: 'the giant comes free' },
        { at: 0.9, text: 'one pumpkin, 9.8 kg' }
      ]
    };
  }

  function buyUpgrade(state, id) {
    var up = C.upgrades.filter(function (u) { return u.id === id; })[0];
    if (!up) return { ok: false, msg: 'No such upgrade.' };
    if (state.upgrades.indexOf(id) >= 0) return { ok: false, msg: up.name + ' is already built.' };
    if (state.coins < up.cost) return { ok: false, msg: 'Need ' + up.cost + ' coins for the ' + up.name.toLowerCase() + '.' };
    state.coins -= up.cost;
    state.upgrades.push(id);
    if (id === 'rain-barrel') {
      state.tankMax = C.tankBig;
      state.tank = Math.max(state.tank, 52);
    }
    return { ok: true, msg: up.name + ' built — ' + up.effect };
  }

  function loadLayout(state, index) {
    var layout = C.layouts[index];
    if (!layout) return { ok: false, msg: 'No such layout.' };
    var planted = 0;
    for (var i = 0; i < state.beds.length; i++) {
      var bed = state.beds[i];
      var cropId = layout.beds[i];
      if (bed.crop) continue;
      if ((state.seeds[cropId] || 0) <= 0) continue;
      state.seeds[cropId] -= 1;
      bed.crop = cropId;
      bed.growth = 6;
      bed.pest = false;
      bed.wilted = false;
      bed.plantedOn = state.season * 28 + state.day;
      planted += 1;
      state.jobStats.planted += 1;
      state.jobStats.plantedKinds[cropId] = true;
    }
    if (!planted) return { ok: false, msg: 'No free bed or no packets for ' + layout.name + '.' };
    return { ok: true, msg: layout.name + ' laid out — ' + planted + ' bed' + (planted === 1 ? '' : 's') + ' sown.' };
  }

  function seedCount(state, cropId) { return state.seeds[cropId] || 0; }

  function stockedCrops(state) {
    var inSeason = C.crops.filter(function (c) { return c.seasons.indexOf(state.season) >= 0; });
    var rest = C.crops.filter(function (c) { return c.seasons.indexOf(state.season) < 0 && (state.seeds[c.id] || 0) > 0; });
    return inSeason.concat(rest).slice(0, 8);
  }

  root.SG = root.SG || {};
  root.SG.campaign = {
    freshStats: freshStats,
    freshJobs: freshJobs,
    currentIndex: currentIndex,
    absoluteDay: absoluteDay,
    fairsOfSeason: fairsOfSeason,
    fairAbsDay: fairAbsDay,
    nextFair: nextFair,
    jobAt: jobAt,
    isUnlocked: isUnlocked,
    progressOf: progressOf,
    starsFor: starsFor,
    breakdown: breakdown,
    checkComplete: checkComplete,
    finishJob: finishJob,
    buyUpgrade: buyUpgrade,
    loadLayout: loadLayout,
    seedCount: seedCount,
    stockedCrops: stockedCrops
  };
})(window);
