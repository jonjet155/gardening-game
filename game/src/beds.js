/* beds.js — the twelve raised beds and what carries between days: water drains
   with the weather, soil and nutrient fall as crops feed, pests arrive, a
   thirsty bed wilts, and every bed can say in one line what it needs next. */
(function (root) {
  'use strict';

  var C = root.SG.config;
  var crops = root.SG.crops;
  var P = C.palette;

  function clamp(v, lo, hi) { return Math.max(lo, Math.min(hi, v)); }

  function has(state, id) { return state.upgrades.indexOf(id) >= 0; }

  function freshBed(name, i) {
    return {
      name: name,
      index: i,
      crop: null,
      growth: 0,
      water: 56,
      soil: 68 + (i % 2) * 4,
      nutrient: 58 + (i % 2) * 5,
      pest: false,
      wilted: false,
      wateredToday: false,
      fedToday: false,
      plantedOn: null,
      totalHarvested: 0
    };
  }

  function makeBeds() {
    return C.bedNames.map(function (name, i) { return freshBed(name, i); });
  }

  function empty(bed) { return !bed.crop; }

  function ripe(bed) { return !!bed.crop && bed.growth >= 100; }

  function suggestion(state, bed) {
    if (bed.pest) return 'Aphids on ' + bed.name.split(' · ')[0] + ' — spray (3c)';
    if (bed.water < 32) return bed.name.split(' · ')[0] + ' thirsty — water now';
    if (bed.nutrient < 34) return 'Nitrogen low — add compost';
    if (bed.soil < 38) return 'Soil compacted — compost before planting';
    if (ripe(bed)) return 'Ready — lift with the basket';
    if (bed.crop && bed.growth < 12) return 'Sprouting — keep it damp';
    if (bed.crop && bed.growth < 30) return 'Seedling — water little and often';
    if (bed.crop && bed.growth >= 62) return 'Fruiting — keep water steady';
    if (bed.crop) {
      var days = crops.daysLeft(bed, state.season, state.upgrades);
      return 'On track — ' + days + ' day' + (days === 1 ? '' : 's') + ' to harvest';
    }
    return 'Empty — choose a seed packet';
  }

  function plant(state, i, cropId) {
    var bed = state.beds[i];
    var def = crops.get(cropId);
    if (!def) return { ok: false, msg: 'No such seed.' };
    if (!empty(bed)) return { ok: false, msg: bed.name.split(' · ')[0] + ' is already planted.' };
    if ((state.seeds[cropId] || 0) <= 0) return { ok: false, msg: 'No ' + def.name + ' packets left — order some in the shop.' };
    state.seeds[cropId] -= 1;
    bed.crop = cropId;
    bed.growth = 2;
    bed.pest = false;
    bed.wilted = false;
    bed.plantedOn = state.season * 28 + state.day;
    bed.water = clamp(bed.water - 4, 0, 100);
    state.jobStats.planted += 1;
    state.jobStats.plantedKinds[cropId] = true;
    var fit = crops.isInSeason(def, state.season);
    return {
      ok: true,
      msg: def.name + ' planted in ' + bed.name.split(' · ')[0] + (fit ? '.' : ' — out of season, it will sulk.'),
      fx: 'plant'
    };
  }

  function water(state, i) {
    var bed = state.beds[i];
    var can = has(state, 'copper-can') ? 1.15 : 1;
    var liters = 4;
    if (state.tank < liters) return { ok: false, msg: 'Tank is dry — end the day and hope for rain.' };
    if (bed.water >= 99) return { ok: false, msg: bed.name.split(' · ')[0] + ' is already soaked.' };
    state.tank -= liters;
    state.waterUsed += liters;
    bed.water = clamp(bed.water + 34 * can, 0, 100);
    bed.wilted = false;
    bed.wateredToday = true;
    state.jobStats.wateredToday += 1;
    return { ok: true, msg: bed.name.split(' · ')[0] + ' watered +' + Math.round(34 * can) + '%', fx: 'water' };
  }

  function compost(state, i) {
    var bed = state.beds[i];
    if (state.compost < 1) return { ok: false, msg: 'Compost bin is empty — the bin makes 2 kg a morning.' };
    state.compost -= 1;
    bed.nutrient = clamp(bed.nutrient + 26, 0, 100);
    bed.soil = clamp(bed.soil + 6, 0, 100);
    bed.fedToday = true;
    state.jobStats.composted += 1;
    return { ok: true, msg: 'Compost worked into ' + bed.name.split(' · ')[0] + ' — nitrogen +26', fx: 'compost' };
  }

  function spray(state, i) {
    var bed = state.beds[i];
    if (!bed.pest) return { ok: false, msg: 'No pests on that bed.' };
    if (state.coins < 3) return { ok: false, msg: 'A spray costs 3 coins.' };
    state.coins -= 3;
    state.coinsSpent += 3;
    bed.pest = false;
    return { ok: true, msg: 'Aphids cleared from ' + bed.name.split(' · ')[0] + '.', fx: 'spray' };
  }

  function harvest(state, i) {
    var bed = state.beds[i];
    if (!ripe(bed)) return { ok: false, msg: empty(bed) ? 'Nothing to lift there.' : 'Not ripe yet — ' + crops.daysLeft(bed, state.season, state.upgrades) + ' days to go.' };
    var def = crops.get(bed.crop);
    var kg = crops.yieldForecast(bed, state.season, state.upgrades, 1);
    var coins = Math.round(kg * def.price);
    state.coins += coins;
    state.harvestKg += kg;
    state.harvested[bed.crop] = (state.harvested[bed.crop] || 0) + Math.round(kg);
    bed.totalHarvested += kg;
    state.jobStats.harvestKg += kg;
    state.jobStats.earned += coins;
    state.jobStats.byCrop[bed.crop] = (state.jobStats.byCrop[bed.crop] || 0) + kg;
    state.jobStats.variety[bed.crop] = true;
    state.jobStats.singleBest = Math.max(state.jobStats.singleBest, kg);
    state.lastHarvest = { crop: def.id, name: def.name, kg: kg, coins: coins, bed: i };
    bed.crop = null;
    bed.growth = 0;
    bed.pest = false;
    bed.wilted = false;
    bed.soil = clamp(bed.soil - 6, 10, 100);
    bed.nutrient = clamp(bed.nutrient - 14, 0, 100);
    bed.water = clamp(bed.water - 6, 0, 100);
    return { ok: true, msg: def.name + ' lifted: ' + kg.toFixed(1) + ' kg → ' + coins + ' coins', fx: 'harvest' };
  }

  function tidy(state, i) {
    var bed = state.beds[i];
    if (empty(bed)) return { ok: false, msg: 'That bed is already clear.' };
    if (ripe(bed)) return { ok: false, msg: 'It is ripe — harvest it instead of digging it in.' };
    bed.crop = null;
    bed.growth = 0;
    bed.pest = false;
    bed.soil = clamp(bed.soil - 2, 10, 100);
    return { ok: true, msg: bed.name.split(' · ')[0] + ' cleared for the next sowing.' };
  }

  // What the plot is holding at the end of a day: water in the bed soil and
  // the soil condition itself carry into tomorrow and across a season change.
  function carried(state) {
    var water = 0, soil = 0;
    state.beds.forEach(function (bed) {
      water += bed.water / 100 * 3;
      soil += bed.soil;
    });
    return {
      water: Math.round(water),
      soil: Math.round(soil / state.beds.length)
    };
  }

  // One morning for all twelve beds. The weather has already been rolled.
  function tickMorning(state) {
    var evap = state.weather[0].evap;
    var rain = state.weather[0].rain || 0;
    var losses = has(state, 'drip-lines') ? 0.65 : 1;
    var today = state.weather[0];
    var notes = [];
    state.beds.forEach(function (bed) {
      if (bed.crop) {
        var gain = crops.growthPerDay(bed, state.season, state.upgrades) * today.growth * (bed.pest ? 0.7 : 1);
        bed.growth = clamp(bed.growth + gain, 0, 100);
      }
      bed.water = clamp(bed.water - evap * losses + rain, 0, 100);
      if (rain > 0) bed.water = clamp(bed.water + 3, 0, 100);
      bed.soil = clamp(bed.soil - (bed.crop ? 0.6 : 0.25), 10, 100);
      bed.nutrient = clamp(bed.nutrient - (bed.crop ? 2.2 : 0.8), 0, 100);
      if (bed.water < 16) {
        if (!bed.wilted) {
          bed.wilted = true;
          state.wilted += 1;
          state.jobStats.wilted += 1;
          if (bed.crop) bed.growth = clamp(bed.growth - 5, 0, 100);
          notes.push(bed.name.split(' · ')[0] + ' wilted overnight.');
        }
      } else {
        bed.wilted = false;
      }
      var pestChance = 0.07 + (today.pest || 0);
      if (has(state, 'scarecrow')) pestChance *= 0.5;
      if (!bed.pest && bed.crop && state.rand() < pestChance) {
        bed.pest = true;
        state.jobStats.pests += 1;
        notes.push('Aphids found on ' + bed.name.split(' · ')[0] + '.');
      }
      bed.wateredToday = false;
      bed.fedToday = false;
    });
    if (has(state, 'compost-bin')) state.compost = clamp(state.compost + 2, 0, 99);
    if (state.weather[0].tank) state.tank = clamp(state.tank + state.weather[0].tank, 0, state.tankMax);
    return notes;
  }

  function readout(state, bed) {
    return {
      water: Math.round(bed.water),
      soil: Math.round(bed.soil),
      nutrient: Math.round(bed.nutrient),
      growth: Math.round(bed.growth),
      days: bed.crop ? crops.daysLeft(bed, state.season, state.upgrades) : null,
      yield: bed.crop ? crops.yieldForecast(bed, state.season, state.upgrades, state.weather[0].growth) : 0,
      stage: bed.crop ? crops.stageName(bed.growth / 100) : 'Empty',
      suggestion: suggestion(state, bed)
    };
  }

  root.SG = root.SG || {};
  root.SG.beds = {
    makeBeds: makeBeds,
    empty: empty,
    ripe: ripe,
    suggestion: suggestion,
    plant: plant,
    water: water,
    compost: compost,
    spray: spray,
    harvest: harvest,
    tidy: tidy,
    tickMorning: tickMorning,
    carried: carried,
    readout: readout,
    clamp: clamp,
    has: has,
    palette: P
  };
})(window);
