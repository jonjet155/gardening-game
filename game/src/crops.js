/* crops.js — what each crop is worth, how its growth reads as a stage, and how
   it is drawn as flat vector art: a sprout, a growing plant, a flowering plant
   and a ripe one. Every crop has its own silhouette so beds read at a glance. */
(function (root) {
  'use strict';

  var C = root.SG.config;
  var byId = {};
  C.crops.forEach(function (crop) { byId[crop.id] = crop; });

  function crop(id) { return byId[id] || null; }

  function stageOf(progress) {
    if (progress >= 1) return 'ripe';
    if (progress >= 0.62) return 'flowering';
    if (progress >= 0.26) return 'growing';
    return 'sprout';
  }

  function stageIndex(progress) {
    var s = stageOf(progress);
    return s === 'ripe' ? 3 : s === 'flowering' ? 2 : s === 'growing' ? 1 : 0;
  }

  function stageName(progress) {
    return { sprout: 'Sprout', growing: 'Growing', flowering: 'Flowering', ripe: 'Ripe' }[stageOf(progress)];
  }

  function seasonFit(cropDef, season) {
    return cropDef.seasons.indexOf(season) >= 0 ? 1 : 0.55;
  }

  function isInSeason(cropDef, season) {
    return cropDef.seasons.indexOf(season) >= 0;
  }

  function growthPerDay(bed, season, upgrades) {
    var cropDef = crop(bed.crop);
    if (!cropDef) return 0;
    var fit = seasonFit(cropDef, season);
    // Well-tended beds hold close to a crop's published days; neglect slows it.
    var water = 0.55 + 0.45 * (bed.water / 100);
    var soil = 0.65 + 0.35 * (bed.soil / 100);
    var food = 0.7 + 0.3 * (bed.nutrient / 100);
    var cold = 1;
    if (season === 3 && upgrades.greenhouse && !isInSeason(cropDef, 3)) cold = 1.35;
    return (100 / cropDef.days) * fit * water * soil * food * cold;
  }

  function daysLeft(bed, season, upgrades) {
    if (!bed.crop) return null;
    var rate = growthPerDay(bed, season, upgrades);
    if (rate <= 0) return null;
    var left = Math.max(0, 1 - bed.growth / 100);
    return left === 0 ? 0 : Math.max(1, Math.ceil(left * 100 / rate));
  }

  function yieldForecast(bed, season, upgrades, weatherGrowth) {
    if (!bed.crop) return 0;
    var cropDef = crop(bed.crop);
    var soil = 0.72 + 0.28 * (bed.soil / 100);
    var food = 0.78 + 0.22 * (bed.nutrient / 100);
    var fit = 0.7 + 0.3 * seasonFit(cropDef, season);
    var bees = upgrades.beehive ? 1.12 : 1;
    var pest = bed.pest ? 0.8 : 1;
    var w = weatherGrowth === undefined ? 1 : weatherGrowth;
    return cropDef.kg * soil * food * fit * bees * pest * w;
  }

  // ---- drawing: one plant, four silhouettes ----

  function leaf(ctx, x, y, w, h, rot, fill, stroke) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(rot);
    ctx.beginPath();
    ctx.ellipse(0, 0, w, h, 0, 0, Math.PI * 2);
    ctx.fillStyle = fill;
    ctx.fill();
    if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = 1.2; ctx.stroke(); }
    ctx.restore();
  }

  function stem(ctx, x, baseY, topY, w, fill) {
    ctx.strokeStyle = fill;
    ctx.lineWidth = w;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(x, baseY);
    ctx.quadraticCurveTo(x + (w > 3 ? 2 : 1), (baseY + topY) / 2, x + 1, topY);
    ctx.stroke();
  }

  function blossom(ctx, x, y, r, fill, centre) {
    for (var i = 0; i < 5; i++) {
      var a = (i / 5) * Math.PI * 2;
      ctx.beginPath();
      ctx.arc(x + Math.cos(a) * r, y + Math.sin(a) * r, r * 0.72, 0, Math.PI * 2);
      ctx.fillStyle = fill;
      ctx.fill();
    }
    ctx.beginPath();
    ctx.arc(x, y, r * 0.62, 0, Math.PI * 2);
    ctx.fillStyle = centre;
    ctx.fill();
  }

  function ripeFruit(ctx, def, x, y, s, ripe) {
    ctx.save();
    if (def.art === 'radish') {
      ctx.beginPath(); ctx.arc(x, y + s * 0.28, s * 0.3, 0, Math.PI * 2);
      ctx.fillStyle = ripe ? '#cf5641' : '#e7b6a5'; ctx.fill();
      ctx.beginPath(); ctx.ellipse(x, y + s * 0.1, s * 0.12, s * 0.2, 0, 0, Math.PI * 2);
      ctx.fillStyle = '#f3e4cf'; ctx.fill();
    } else if (def.art === 'carrot') {
      ctx.beginPath(); ctx.moveTo(x - s * 0.2, y + s * 0.1);
      ctx.lineTo(x + s * 0.2, y + s * 0.1); ctx.lineTo(x, y + s * 0.62);
      ctx.closePath(); ctx.fillStyle = ripe ? '#d4842f' : '#e8c39b'; ctx.fill();
    } else if (def.art === 'beetroot') {
      ctx.beginPath(); ctx.arc(x, y + s * 0.2, s * 0.3, 0, Math.PI * 2);
      ctx.fillStyle = ripe ? '#8e3a52' : '#d3a7ae'; ctx.fill();
    } else if (def.art === 'tomato') {
      for (var i = 0; i < 3; i++) {
        var tx = x + (i - 1) * s * 0.27, ty = y + (i === 1 ? s * 0.02 : s * 0.2);
        ctx.beginPath(); ctx.arc(tx, ty, s * 0.19, 0, Math.PI * 2);
        ctx.fillStyle = ripe ? (i === 1 ? '#d9573f' : '#c34a35') : '#e9b0a0'; ctx.fill();
      }
    } else if (def.art === 'pumpkin') {
      ctx.beginPath();
      ctx.ellipse(x, y + s * 0.22, s * 0.48, s * 0.36, 0, 0, Math.PI * 2);
      ctx.fillStyle = ripe ? '#d98b2b' : '#e5bb7c'; ctx.fill();
      ctx.strokeStyle = 'rgba(120, 66, 16, 0.45)'; ctx.lineWidth = 2;
      for (var r = -1; r <= 1; r++) {
        ctx.beginPath(); ctx.ellipse(x + r * s * 0.18, y + s * 0.22, s * 0.1, s * 0.35, 0, 0, Math.PI * 2); ctx.stroke();
      }
      ctx.strokeStyle = '#6b5a2e'; ctx.lineWidth = 4;
      ctx.beginPath(); ctx.moveTo(x, y - s * 0.14); ctx.lineTo(x + 2, y - s * 0.28); ctx.stroke();
    } else if (def.art === 'squash') {
      ctx.beginPath();
      ctx.ellipse(x, y + s * 0.22, s * 0.42, s * 0.3, 0, 0, Math.PI * 2);
      ctx.fillStyle = ripe ? '#c78a3a' : '#e4c690'; ctx.fill();
      ctx.strokeStyle = 'rgba(110, 70, 20, 0.4)'; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.ellipse(x, y + s * 0.22, s * 0.16, s * 0.29, 0, 0, Math.PI * 2); ctx.stroke();
    } else if (def.art === 'courgette') {
      ctx.save(); ctx.translate(x, y + s * 0.3); ctx.rotate(-0.5);
      ctx.beginPath(); ctx.ellipse(0, 0, s * 0.16, s * 0.42, 0, 0, Math.PI * 2);
      ctx.fillStyle = ripe ? '#4d7a33' : '#a9c188'; ctx.fill(); ctx.restore();
    } else if (def.art === 'bean' || def.art === 'pea') {
      for (var p = 0; p < 2; p++) {
        ctx.save(); ctx.translate(x + (p ? 12 : -9), y + s * (0.18 + p * 0.16)); ctx.rotate(p ? 0.5 : -0.35);
        ctx.beginPath(); ctx.ellipse(0, 0, s * 0.08, s * 0.25, 0, 0, Math.PI * 2);
        ctx.fillStyle = def.art === 'pea' ? '#8fb56b' : '#5e8c4a'; ctx.fill(); ctx.restore();
      }
    } else if (def.art === 'leek') {
      ctx.fillStyle = '#e9ecd8';
      ctx.fillRect(x - s * 0.09, y + s * 0.08, s * 0.18, s * 0.42);
      ctx.fillStyle = ripe ? '#6f8f57' : '#9bb083';
      ctx.beginPath(); ctx.moveTo(x - s * 0.09, y + s * 0.1); ctx.lineTo(x, y - s * 0.34);
      ctx.lineTo(x + s * 0.09, y + s * 0.1); ctx.closePath(); ctx.fill();
    } else if (def.art === 'garlic') {
      ctx.beginPath(); ctx.ellipse(x, y + s * 0.3, s * 0.27, s * 0.24, 0, 0, Math.PI * 2);
      ctx.fillStyle = ripe ? '#efe6d0' : '#d9cfb8'; ctx.fill();
      ctx.strokeStyle = '#b9a88a'; ctx.lineWidth = 1.4;
      ctx.beginPath(); ctx.moveTo(x, y + s * 0.08); ctx.lineTo(x, y + s * 0.5); ctx.stroke();
    } else if (def.art === 'kale') {
      for (var k = 0; k < 5; k++) {
        var ka = -Math.PI / 2 + (k - 2) * 0.5;
        leaf(ctx, x + Math.cos(ka) * s * 0.22, y + Math.sin(ka) * s * 0.2 + s * 0.1, s * 0.1, s * 0.2, ka + Math.PI / 2, ripe ? '#3f6647' : '#7d9c72', '#31513a');
      }
    } else if (def.art === 'sprouting') {
      for (var q = 0; q < 4; q++) {
        var qa = -Math.PI / 2 + (q - 1.5) * 0.42;
        var bx = x + Math.cos(qa) * s * 0.24, by = y + Math.sin(qa) * s * 0.18;
        ctx.beginPath(); ctx.arc(bx, by, s * 0.09, 0, Math.PI * 2);
        ctx.fillStyle = ripe ? '#a7688c' : '#c2a0b4'; ctx.fill();
      }
    } else if (def.art === 'chive') {
      ctx.beginPath(); ctx.arc(x, y - s * 0.06, s * 0.16, 0, Math.PI * 2);
      ctx.fillStyle = ripe ? '#9a6690' : '#c4a0bb'; ctx.fill();
    } else if (def.art === 'basil') {
      for (var b = 0; b < 4; b++) {
        var ba = b * 1.55;
        leaf(ctx, x + Math.cos(ba) * s * 0.15, y + Math.sin(ba) * s * 0.14, s * 0.13, s * 0.09, ba, ripe ? '#3e7136' : '#8aa87a', '#2f5a2a');
      }
    }
    ctx.restore();
  }

  function drawCrop(ctx, cropId, cx, baseY, size, progress, opts) {
    var def = crop(cropId);
    if (!def) return;
    var stage = Math.min(3, stageIndex(progress));
    var s = size;
    var sway = opts && opts.sway !== undefined ? opts.sway : 0;
    var x = cx + sway;

    // mound of soil around the plant
    ctx.beginPath();
    ctx.ellipse(cx, baseY, s * 0.38, s * 0.1, 0, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(58, 39, 26, 0.18)';
    ctx.fill();

    var green = stage === 0 ? C.palette.leafLight : C.palette.leaf;
    var greenDark = stage === 0 ? C.palette.leaf : C.palette.leafDark;

    if (stage === 0) {
      stem(ctx, x, baseY, baseY - s * 0.16, 2.5, greenDark);
      leaf(ctx, x - s * 0.08, baseY - s * 0.18, s * 0.11, s * 0.055, -0.55, green);
      leaf(ctx, x + s * 0.08, baseY - s * 0.2, s * 0.11, s * 0.055, 0.55, green);
      if (progress > 0.1) {
        leaf(ctx, x, baseY - s * 0.25, s * 0.08, s * 0.05, 0, greenDark);
      }
      return;
    }

    // Four clearly different silhouettes: a low bush, a tall leafy plant, then
    // the same plant in flower and finally in fruit.
    var tall = s * (stage === 1 ? 0.3 : stage === 2 ? 0.46 : 0.53);
    stem(ctx, x, baseY, baseY - tall, 3.2, greenDark);
    var leafCount = stage === 1 ? 4 : 6;
    for (var i = 0; i < leafCount; i++) {
      var side = i % 2 === 0 ? -1 : 1;
      var ly = baseY - tall * (0.32 + 0.14 * i);
      leaf(ctx, x + side * s * 0.13, ly, s * 0.16, s * 0.075, side * 0.5, i % 3 === 0 ? greenDark : green, 'rgba(45,70,35,0.25)');
    }

    if (def.art === 'chive' || def.art === 'leek' || def.art === 'garlic' || def.art === 'kale' || def.art === 'salad') {
      for (var g = 0; g < 5; g++) {
        var ga = -1.1 + g * 0.55;
        leaf(ctx, x + Math.sin(ga) * s * 0.13, baseY - tall * 0.7, s * 0.08, s * 0.24, ga, g % 2 ? green : greenDark);
      }
    }

    if (stage === 2) {
      var flowerColor = def.art === 'tomato' ? '#f0c85a' : def.art === 'pumpkin' ? '#e9c34a' : '#f5e3a0';
      for (var f = 0; f < 4; f++) {
        var fa = -0.9 + f * 0.6;
        blossom(ctx, x + Math.sin(fa) * s * 0.17, baseY - tall * (0.72 + f * 0.07), s * 0.072, flowerColor, '#d19b34');
      }
      leaf(ctx, x, baseY - tall - s * 0.02, s * 0.11, s * 0.07, 0, green);
    } else if (stage === 3) {
      ripeFruit(ctx, def, x, baseY - tall * 0.6, s * 1.08, true);
      if (def.art === 'lettuce' || def.art === 'salad') {
        for (var r = 0; r < 6; r++) {
          var ra = (r / 6) * Math.PI * 2;
          leaf(ctx, x + Math.cos(ra) * s * 0.16, baseY - s * 0.2 + Math.sin(ra) * s * 0.1, s * 0.15, s * 0.09, ra, r % 2 ? green : C.palette.leafLight, '#3e6634');
        }
      }
    }
  }

  function drawSeedPacket(ctx, def, x, y, w, h, selected, showName) {
    ctx.save();
    ctx.translate(x, y);
    ctx.fillStyle = selected ? C.palette.mustard : '#fdf6e6';
    ctx.strokeStyle = selected ? C.palette.soilDark : '#cbb89a';
    ctx.lineWidth = selected ? 3 : 1.5;
    ctx.beginPath();
    if (ctx.roundRect) ctx.roundRect(0, 0, w, h, 7); else ctx.rect(0, 0, w, h);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = def.color;
    ctx.beginPath();
    if (ctx.roundRect) ctx.roundRect(6, 6, w - 12, h * 0.52, 4); else ctx.rect(6, 6, w - 12, h * 0.52);
    ctx.fill();
    drawCrop(ctx, def.id, w / 2, h * 0.58, Math.min(w, h) * 0.72, 0.45, { sway: 0 });
    if (showName !== false) {
      ctx.fillStyle = C.palette.ink;
      ctx.font = '700 9px Verdana, Tahoma, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(def.name, w / 2, h - 6);
    }
    ctx.restore();
  }

  root.SG = root.SG || {};
  root.SG.crops = {
    byId: byId,
    get: crop,
    stageOf: stageOf,
    stageIndex: stageIndex,
    stageName: stageName,
    seasonFit: seasonFit,
    isInSeason: isInSeason,
    growthPerDay: growthPerDay,
    daysLeft: daysLeft,
    yieldForecast: yieldForecast,
    drawCrop: drawCrop,
    drawSeedPacket: drawSeedPacket
  };
})(window);
