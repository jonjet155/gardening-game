/* crops.js — what each crop is worth, how its growth reads as one of five
   stages, and how it is drawn as flat vector art: a two-leaf sprout, a low
   seedling, a tall leafy plant, the same plant in fruit, and finally the ripe
   crop. Every crop has its own silhouette so twelve beds read at a glance. */
(function (root) {
  'use strict';

  var C = root.SG.config;
  var byId = {};
  C.crops.forEach(function (crop) { byId[crop.id] = crop; });

  function crop(id) { return byId[id] || null; }

  // Five stages, each a visibly different silhouette.
  function stageOf(progress) {
    if (progress >= 1) return 'ripe';
    if (progress >= 0.62) return 'fruiting';
    if (progress >= 0.3) return 'growing';
    if (progress >= 0.12) return 'seedling';
    return 'sprout';
  }

  var ORDER = ['sprout', 'seedling', 'growing', 'fruiting', 'ripe'];
  var MARKS = [0.06, 0.2, 0.45, 0.8, 1];

  function stageIndex(progress) {
    return ORDER.indexOf(stageOf(progress));
  }

  function stageName(progress) {
    return { sprout: 'Sprout', seedling: 'Seedling', growing: 'Growing', fruiting: 'Fruiting', ripe: 'Ripe' }[stageOf(progress)];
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

  // ---- drawing helpers ----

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

  function head(ctx, x, y, r, fill, light, stroke) {
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fillStyle = fill;
    ctx.fill();
    if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = 1.2; ctx.stroke(); }
    ctx.beginPath();
    ctx.arc(x - r * 0.22, y - r * 0.26, r * 0.56, 0, Math.PI * 2);
    ctx.fillStyle = light;
    ctx.globalAlpha = 0.55;
    ctx.fill();
    ctx.globalAlpha = 1;
  }

  // The crop itself at the end of its season. `ripe` false paints the same
  // shape in its pale, unripe colour, which is what the fruiting stage shows.
  function ripeFruit(ctx, def, x, y, s, ripe) {
    ctx.save();
    if (def.art === 'radish') {
      ctx.beginPath(); ctx.arc(x, y + s * 0.28, s * 0.3, 0, Math.PI * 2);
      ctx.fillStyle = ripe ? '#cf5641' : '#dfc0a8'; ctx.fill();
      ctx.beginPath(); ctx.ellipse(x, y + s * 0.1, s * 0.12, s * 0.2, 0, 0, Math.PI * 2);
      ctx.fillStyle = '#f3e4cf'; ctx.fill();
    } else if (def.art === 'carrot') {
      ctx.beginPath(); ctx.moveTo(x - s * 0.2, y + s * 0.1);
      ctx.lineTo(x + s * 0.2, y + s * 0.1); ctx.lineTo(x, y + s * 0.62);
      ctx.closePath(); ctx.fillStyle = ripe ? '#d4842f' : '#cdbd8f'; ctx.fill();
    } else if (def.art === 'parsnip') {
      ctx.beginPath(); ctx.moveTo(x - s * 0.19, y + s * 0.08);
      ctx.lineTo(x + s * 0.19, y + s * 0.08); ctx.lineTo(x, y + s * 0.66);
      ctx.closePath(); ctx.fillStyle = ripe ? '#e4d3a6' : '#c6d0a8'; ctx.fill();
    } else if (def.art === 'beetroot') {
      ctx.beginPath(); ctx.arc(x, y + s * 0.2, s * 0.3, 0, Math.PI * 2);
      ctx.fillStyle = ripe ? '#8e3a52' : '#c2a4ab'; ctx.fill();
    } else if (def.art === 'onion') {
      ctx.beginPath(); ctx.ellipse(x, y + s * 0.3, s * 0.22, s * 0.24, 0, 0, Math.PI * 2);
      ctx.fillStyle = ripe ? '#f2ead6' : '#dfe6c8'; ctx.fill();
      ctx.strokeStyle = ripe ? '#c9bda0' : '#b7c49a'; ctx.lineWidth = 1.2;
      for (var on = -1; on <= 1; on++) {
        ctx.beginPath(); ctx.moveTo(x + on * s * 0.09, y + s * 0.1);
        ctx.quadraticCurveTo(x + on * s * 0.16, y - s * 0.18, x + on * s * 0.2, y - s * 0.3);
        ctx.stroke();
      }
    } else if (def.art === 'tomato') {
      for (var i = 0; i < 3; i++) {
        var tx = x + (i - 1) * s * 0.27, ty = y + (i === 1 ? s * 0.02 : s * 0.2);
        ctx.beginPath(); ctx.arc(tx, ty, s * 0.19, 0, Math.PI * 2);
        ctx.fillStyle = ripe ? (i === 1 ? '#d9573f' : '#c34a35') : '#b9c98f'; ctx.fill();
      }
    } else if (def.art === 'chilli') {
      for (var c2 = 0; c2 < 3; c2++) {
        ctx.save();
        ctx.translate(x + (c2 - 1) * s * 0.17, y + s * 0.08 + c2 * s * 0.06);
        ctx.rotate((c2 - 1) * 0.35);
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.quadraticCurveTo(s * 0.1, s * 0.2, s * 0.02, s * 0.34);
        ctx.quadraticCurveTo(-s * 0.1, s * 0.2, 0, 0);
        ctx.fillStyle = ripe ? '#c3341f' : '#a9c184';
        ctx.fill();
        ctx.restore();
      }
    } else if (def.art === 'cucumber') {
      ctx.save();
      ctx.translate(x, y + s * 0.3);
      ctx.rotate(-0.38);
      ctx.beginPath(); ctx.ellipse(0, 0, s * 0.11, s * 0.34, 0, 0, Math.PI * 2);
      ctx.fillStyle = ripe ? '#3f6c2f' : '#a6bf87'; ctx.fill();
      ctx.strokeStyle = ripe ? '#31571f' : '#93ad74'; ctx.lineWidth = 1.4;
      for (var b = -2; b <= 2; b++) {
        ctx.beginPath();
        ctx.arc(b * s * 0.05, b * s * 0.06, 1.1, 0, Math.PI * 2);
        ctx.stroke();
      }
      ctx.restore();
    } else if (def.art === 'pumpkin') {
      ctx.beginPath();
      ctx.ellipse(x, y + s * 0.22, s * 0.48, s * 0.36, 0, 0, Math.PI * 2);
      ctx.fillStyle = ripe ? '#d98b2b' : '#b7c07c'; ctx.fill();
      ctx.strokeStyle = ripe ? 'rgba(120, 66, 16, 0.45)' : 'rgba(90, 110, 45, 0.45)'; ctx.lineWidth = 2;
      for (var r = -1; r <= 1; r++) {
        ctx.beginPath(); ctx.ellipse(x + r * s * 0.18, y + s * 0.22, s * 0.1, s * 0.35, 0, 0, Math.PI * 2); ctx.stroke();
      }
      ctx.strokeStyle = '#6b5a2e'; ctx.lineWidth = 4;
      ctx.beginPath(); ctx.moveTo(x, y - s * 0.14); ctx.lineTo(x + 2, y - s * 0.28); ctx.stroke();
    } else if (def.art === 'squash') {
      ctx.beginPath();
      ctx.ellipse(x, y + s * 0.22, s * 0.42, s * 0.3, 0, 0, Math.PI * 2);
      ctx.fillStyle = ripe ? '#c78a3a' : '#c4c58f'; ctx.fill();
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
        ctx.fillStyle = ripe ? (def.art === 'pea' ? '#8fb56b' : '#5e8c4a') : '#b2c58c'; ctx.fill(); ctx.restore();
      }
    } else if (def.art === 'leek') {
      ctx.fillStyle = ripe ? '#f1f2e0' : '#dfe5c9';
      ctx.fillRect(x - s * 0.09, y + s * 0.08, s * 0.18, s * 0.42);
      ctx.fillStyle = ripe ? '#6f8f57' : '#9bb083';
      ctx.beginPath(); ctx.moveTo(x - s * 0.09, y + s * 0.1); ctx.lineTo(x, y - s * 0.34);
      ctx.lineTo(x + s * 0.09, y + s * 0.1); ctx.closePath(); ctx.fill();
    } else if (def.art === 'garlic') {
      ctx.beginPath(); ctx.ellipse(x, y + s * 0.3, s * 0.27, s * 0.24, 0, 0, Math.PI * 2);
      ctx.fillStyle = ripe ? '#efe6d0' : '#d3d9bf'; ctx.fill();
      ctx.strokeStyle = '#b9a88a'; ctx.lineWidth = 1.4;
      ctx.beginPath(); ctx.moveTo(x, y + s * 0.08); ctx.lineTo(x, y + s * 0.5); ctx.stroke();
    } else if (def.art === 'broccoli') {
      ctx.fillStyle = ripe ? '#4a7a45' : '#8ba97a';
      ctx.fillRect(x - s * 0.05, y + s * 0.18, s * 0.1, s * 0.3);
      for (var br = 0; br < 5; br++) {
        var bra = -Math.PI / 2 + (br - 2) * 0.45;
        ctx.beginPath();
        ctx.arc(x + Math.cos(bra) * s * 0.2, y + s * 0.1 + Math.sin(bra) * s * 0.12, s * 0.13, 0, Math.PI * 2);
        ctx.fillStyle = ripe ? (br % 2 ? '#4a7a45' : '#5c8c52') : '#9cb989';
        ctx.fill();
      }
    } else if (def.art === 'fennel') {
      ctx.beginPath(); ctx.ellipse(x, y + s * 0.3, s * 0.24, s * 0.2, 0, 0, Math.PI * 2);
      ctx.fillStyle = ripe ? '#eef0d4' : '#d5dcb8'; ctx.fill();
      ctx.strokeStyle = ripe ? '#93a860' : '#a8b77f'; ctx.lineWidth = 1.5;
      for (var fe = -2; fe <= 2; fe++) {
        ctx.beginPath();
        ctx.moveTo(x + fe * s * 0.07, y + s * 0.2);
        ctx.quadraticCurveTo(x + fe * s * 0.22, y - s * 0.12, x + fe * s * 0.3, y - s * 0.3);
        ctx.stroke();
      }
    } else if (def.art === 'kale' || def.art === 'spinach') {
      var dark = def.art === 'kale' ? (ripe ? '#3f6647' : '#7d9c72') : (ripe ? '#3a6b3f' : '#7fa273');
      for (var k = 0; k < 7; k++) {
        var ka = -Math.PI / 2 + (k - 3) * 0.42;
        leaf(ctx, x + Math.cos(ka) * s * 0.2, y + Math.sin(ka) * s * 0.16 + s * 0.12, s * 0.12, s * 0.23, ka + Math.PI / 2, dark, '#31513a');
      }
    } else if (def.art === 'lettuce' || def.art === 'salad') {
      head(ctx, x, y + s * 0.24, s * 0.29, ripe ? (def.art === 'salad' ? '#6f9a63' : '#93b96f') : '#b4c795', '#e9f0d4', '#6d8a4f');
      ctx.strokeStyle = 'rgba(80, 105, 55, 0.4)'; ctx.lineWidth = 1.2;
      for (var lh = 0; lh < 3; lh++) {
        ctx.beginPath();
        ctx.arc(x, y + s * 0.24, s * (0.12 + lh * 0.06), 0.4, Math.PI - 0.4);
        ctx.stroke();
      }
    } else if (def.art === 'sprouting') {
      for (var q = 0; q < 4; q++) {
        var qa = -Math.PI / 2 + (q - 1.5) * 0.42;
        var bx = x + Math.cos(qa) * s * 0.24, by = y + Math.sin(qa) * s * 0.18;
        ctx.beginPath(); ctx.arc(bx, by, s * 0.09, 0, Math.PI * 2);
        ctx.fillStyle = ripe ? '#a7688c' : '#bcc78f'; ctx.fill();
      }
    } else if (def.art === 'chive') {
      ctx.beginPath(); ctx.arc(x, y - s * 0.06, s * 0.16, 0, Math.PI * 2);
      ctx.fillStyle = ripe ? '#9a6690' : '#b7c48d'; ctx.fill();
    } else if (def.art === 'basil') {
      for (var ba = 0; ba < 7; ba++) {
        var ang = ba * 1.55;
        leaf(ctx, x + Math.cos(ang) * s * 0.16, y + Math.sin(ang) * s * 0.15, s * 0.14, s * 0.1, ang, ripe ? '#3e7136' : '#8aa87a', '#2f5a2a');
      }
      if (!ripe) {
        // in flower: a pale spike of buds above the bush
        stem(ctx, x, y - s * 0.12, y - s * 0.4, 1.2, '#7c9c6a');
        for (var bf = 0; bf < 3; bf++) {
          ctx.beginPath();
          ctx.arc(x + (bf % 2 ? 1.4 : -1.4), y - s * (0.22 + bf * 0.07), s * 0.022, 0, Math.PI * 2);
          ctx.fillStyle = '#f3efdc';
          ctx.fill();
        }
      }
    }
    ctx.restore();
  }

  function drawCrop(ctx, cropId, cx, baseY, size, progress, opts) {
    var def = crop(cropId);
    if (!def) return;
    var stage = stageIndex(progress);
    var s = size;
    var sway = opts && opts.sway !== undefined ? opts.sway : 0;
    var x = cx + sway;
    var green = stage === 0 ? C.palette.leafLight : C.palette.leaf;
    var greenDark = stage === 0 ? C.palette.leaf : C.palette.leafDark;

    // mound of soil around the plant
    ctx.beginPath();
    ctx.ellipse(cx, baseY, s * 0.38, s * 0.1, 0, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(58, 39, 26, 0.18)';
    ctx.fill();

    // 1. sprout: two seed leaves on a short stem
    if (stage === 0) {
      stem(ctx, x, baseY, baseY - s * 0.12, 2, greenDark);
      leaf(ctx, x - s * 0.07, baseY - s * 0.13, s * 0.09, s * 0.045, -0.7, green);
      leaf(ctx, x + s * 0.07, baseY - s * 0.15, s * 0.09, s * 0.045, 0.7, green);
      return;
    }

    // 2. seedling: a low rosette, wider than it is tall
    if (stage === 1) {
      stem(ctx, x, baseY, baseY - s * 0.16, 2.4, greenDark);
      for (var sl = 0; sl < 4; sl++) {
        var sa = -0.9 + sl * 0.6;
        leaf(ctx, x + Math.sin(sa) * s * 0.11, baseY - s * 0.16, s * 0.13, s * 0.06, sa, sl % 2 ? green : greenDark);
      }
      // a pair of young upright leaves makes the seedling taller than a sprout
      leaf(ctx, x - s * 0.035, baseY - s * 0.28, s * 0.05, s * 0.1, -0.45, green);
      leaf(ctx, x + s * 0.035, baseY - s * 0.28, s * 0.05, s * 0.1, 0.45, greenDark);
      return;
    }

    // 3. growing: a tall, leafy plant; 4. fruiting: flowers and pale fruit;
    // 5. ripe: the crop in its picking colours.
    var tall = s * (stage === 2 ? 0.34 : stage === 3 ? 0.48 : 0.55);
    stem(ctx, x, baseY, baseY - tall, 3.2, greenDark);
    var leafCount = stage === 2 ? 5 : 7;
    for (var i = 0; i < leafCount; i++) {
      var side = i % 2 === 0 ? -1 : 1;
      var ly = baseY - tall * (0.28 + 0.11 * i);
      leaf(ctx, x + side * s * 0.13, ly, s * 0.17, s * 0.075, side * 0.5, i % 3 === 0 ? greenDark : green, 'rgba(45,70,35,0.25)');
    }

    if (def.art === 'chive' || def.art === 'leek' || def.art === 'garlic' || def.art === 'onion' || def.art === 'fennel' || def.art === 'kale' || def.art === 'salad') {
      for (var g = 0; g < 5; g++) {
        var ga = -1.1 + g * 0.55;
        leaf(ctx, x + Math.sin(ga) * s * 0.13, baseY - tall * 0.7, s * 0.08, s * 0.24, ga, g % 2 ? green : greenDark);
      }
    }

    if (stage === 3) {
      // Only fruiting crops flower above the set fruit; herbs and heads carry
      // their own flowering silhouette inside ripeFruit.
      var flowers = { radish: 1, carrot: 1, parsnip: 1, beetroot: 1, tomato: 1, chilli: 1, cucumber: 1, pumpkin: 1, squash: 1, courgette: 1, bean: 1, pea: 1 };
      if (flowers[def.art]) {
        var flowerColor = def.art === 'tomato' ? '#f0c85a' : def.art === 'pumpkin' ? '#e9c34a' : '#f5e3a0';
        for (var f = 0; f < 3; f++) {
          var fa = -0.8 + f * 0.8;
          blossom(ctx, x + Math.sin(fa) * s * 0.17, baseY - tall * (0.78 + f * 0.05), s * 0.055, flowerColor, '#d19b34');
        }
      }
      ripeFruit(ctx, def, x, baseY - tall * 0.58, s * 0.94, false);
    } else if (stage === 4) {
      ripeFruit(ctx, def, x, baseY - tall * 0.6, s * 1.06, true);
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
      ctx.textAlign = 'center';
      ctx.font = '700 9px Verdana, Tahoma, sans-serif';
      var name = def.name;
      if (ctx.measureText(name).width > w - 8) {
        ctx.font = '700 7.6px Verdana, Tahoma, sans-serif';
        while (name.length > 1 && ctx.measureText(name).width > w - 8) name = name.slice(0, -1);
      }
      ctx.fillText(name, w / 2, h - 6);
    }
    ctx.restore();
  }

  root.SG = root.SG || {};
  root.SG.crops = {
    byId: byId,
    get: crop,
    order: ORDER,
    marks: MARKS,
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
