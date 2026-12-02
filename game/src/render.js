/* render.js — everything the player sees, drawn flat on one 1280×720 canvas:
   the loop banner under the HUD, the hillside campaign map, the twelve hero
   beds, the 112-day year with its eight fairs, the market counter with today's
   customers, the seed and harvest inventories, the weather strip, carry-over
   telemetry, the tool bar and the result, shop and layout panels. */
(function (root) {
  'use strict';

  var C = root.SG.config;
  var P = C.palette;
  var crops = root.SG.crops;
  var beds = root.SG.beds;
  var weather = root.SG.weather;
  var campaign = root.SG.campaign;
  var SANS = '"DejaVu Sans", Verdana, Tahoma, sans-serif';
  var SERIF = 'Georgia, "DejaVu Serif", serif';

  var L = {
    hud: 52,
    banner: { x: 0, y: 52, w: 1280, h: 28 },
    map: { x: 8, y: 82, w: 224, h: 558 },
    garden: { x: 240, y: 82, w: 648, h: 558 },
    right: { x: 896, y: 82, w: 376 },
    toolbar: { x: 0, y: 646, w: 1280, h: 68 },
    beds: { x: 244, y: 102, w: 155, h: 164, gapX: 6, gapY: 6, cols: 4 }
  };

  function rr(ctx, x, y, w, h, r) {
    ctx.beginPath();
    if (ctx.roundRect) ctx.roundRect(x, y, w, h, r);
    else {
      var rad = Math.min(r, w / 2, h / 2);
      ctx.moveTo(x + rad, y);
      ctx.arcTo(x + w, y, x + w, y + h, rad);
      ctx.arcTo(x + w, y + h, x, y + h, rad);
      ctx.arcTo(x, y + h, x, y, rad);
      ctx.arcTo(x, y, x + w, y, rad);
      ctx.closePath();
    }
  }

  function card(ctx, x, y, w, h, fill, stroke) {
    ctx.save();
    ctx.shadowColor = P.shadow;
    ctx.shadowBlur = 6;
    ctx.shadowOffsetY = 2;
    rr(ctx, x, y, w, h, 10);
    ctx.fillStyle = fill || P.paper;
    ctx.fill();
    ctx.restore();
    if (stroke) {
      rr(ctx, x, y, w, h, 10);
      ctx.strokeStyle = stroke;
      ctx.lineWidth = 1.5;
      ctx.stroke();
    }
  }

  function text(ctx, s, x, y, size, color, font, align, weight) {
    ctx.font = (weight || '400') + ' ' + size + 'px ' + (font || SANS);
    ctx.fillStyle = color || P.ink;
    ctx.textAlign = align || 'left';
    ctx.textBaseline = 'alphabetic';
    ctx.fillText(s, x, y);
  }

  function textFit(ctx, s, x, y, size, maxW, color, align, weight) {
    ctx.font = (weight || '400') + ' ' + size + 'px ' + SANS;
    if (ctx.measureText(s).width > maxW) {
      var cut = s;
      while (cut.length > 1 && ctx.measureText(cut + '…').width > maxW) cut = cut.slice(0, -1);
      s = cut + '…';
    }
    text(ctx, s, x, y, size, color, SANS, align, weight);
  }

  function wrap(ctx, s, x, y, maxW, lineH, maxLines, size, color, weight) {
    ctx.font = (weight || '400') + ' ' + size + 'px ' + SANS;
    ctx.fillStyle = color || P.ink;
    ctx.textAlign = 'left';
    var words = s.split(' ');
    var line = '';
    var lines = [];
    for (var i = 0; i < words.length; i++) {
      var test = line ? line + ' ' + words[i] : words[i];
      if (ctx.measureText(test).width > maxW && line) {
        lines.push(line);
        line = words[i];
      } else line = test;
    }
    if (line) lines.push(line);
    for (var l = 0; l < Math.min(lines.length, maxLines || 2); l++) {
      ctx.fillText(lines[l], x, y + l * lineH);
    }
    return lines.length;
  }

  function bar(ctx, x, y, w, h, pct, color, track) {
    rr(ctx, x, y, w, h, h / 2);
    ctx.fillStyle = track || '#e3d6bd';
    ctx.fill();
    if (pct > 0) {
      rr(ctx, x, y, Math.max(h, w * Math.max(0, Math.min(1, pct))), h, h / 2);
      ctx.fillStyle = color;
      ctx.fill();
    }
  }

  function star(ctx, cx, cy, r, filled, color) {
    ctx.beginPath();
    for (var i = 0; i < 10; i++) {
      var rad = i % 2 === 0 ? r : r * 0.45;
      var a = -Math.PI / 2 + (i / 10) * Math.PI * 2;
      var x = cx + Math.cos(a) * rad;
      var y = cy + Math.sin(a) * rad;
      if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
    }
    ctx.closePath();
    if (filled) { ctx.fillStyle = color || P.mustard; ctx.fill(); }
    else { ctx.strokeStyle = '#c9b896'; ctx.lineWidth = 1.4; ctx.stroke(); }
  }

  function chip(ctx, x, y, w, h, fill, stroke) {
    rr(ctx, x, y, w, h, h / 2);
    ctx.fillStyle = fill;
    ctx.fill();
    if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = 1; ctx.stroke(); }
  }

  function absDay(state) { return campaign.absoluteDay(state); }

  // ---- small drawn objects ----

  function iconTrowel(ctx, x, y, s, color) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(-0.5);
    ctx.fillStyle = '#8a6444';
    ctx.fillRect(-s * 0.05, -s * 0.45, s * 0.1, s * 0.42);
    ctx.beginPath();
    ctx.moveTo(-s * 0.17, -s * 0.02);
    ctx.quadraticCurveTo(0, s * 0.5, s * 0.17, -s * 0.02);
    ctx.closePath();
    ctx.fillStyle = color || '#c9c2ad';
    ctx.fill();
    ctx.strokeStyle = P.inkSoft;
    ctx.lineWidth = 1;
    ctx.stroke();
    ctx.restore();
  }

  function iconCan(ctx, x, y, s, color) {
    ctx.save();
    ctx.translate(x, y);
    ctx.fillStyle = color || P.mustard;
    rr(ctx, -s * 0.3, -s * 0.2, s * 0.44, s * 0.5, 5);
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(s * 0.12, -s * 0.12);
    ctx.lineTo(s * 0.45, -s * 0.38);
    ctx.lineTo(s * 0.5, -s * 0.28);
    ctx.lineTo(s * 0.16, s * 0.02);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = color || P.mustard;
    ctx.lineWidth = s * 0.06;
    ctx.beginPath();
    ctx.arc(-s * 0.08, -s * 0.2, s * 0.18, Math.PI, 0);
    ctx.stroke();
    ctx.restore();
  }

  function iconBasket(ctx, x, y, s) {
    ctx.save();
    ctx.translate(x, y);
    ctx.strokeStyle = '#8a6444';
    ctx.lineWidth = s * 0.07;
    ctx.beginPath();
    ctx.arc(0, -s * 0.08, s * 0.24, Math.PI, 0);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(-s * 0.36, -s * 0.04);
    ctx.lineTo(s * 0.36, -s * 0.04);
    ctx.lineTo(s * 0.26, s * 0.38);
    ctx.lineTo(-s * 0.26, s * 0.38);
    ctx.closePath();
    ctx.fillStyle = '#c2955e';
    ctx.fill();
    ctx.strokeStyle = '#8a6444';
    ctx.lineWidth = 1.2;
    for (var i = -1; i <= 1; i++) {
      ctx.beginPath();
      ctx.moveTo(i * s * 0.14, 0);
      ctx.lineTo(i * s * 0.1, s * 0.34);
      ctx.stroke();
    }
    ctx.restore();
  }

  function iconCompost(ctx, x, y, s) {
    ctx.save();
    ctx.translate(x, y);
    ctx.fillStyle = '#7a5a3a';
    rr(ctx, -s * 0.32, -s * 0.22, s * 0.64, s * 0.6, 3);
    ctx.fill();
    ctx.fillStyle = '#4a3222';
    rr(ctx, -s * 0.36, -s * 0.3, s * 0.72, s * 0.12, 3);
    ctx.fill();
    ctx.fillStyle = '#5e8c4a';
    for (var i = 0; i < 3; i++) {
      ctx.beginPath();
      ctx.arc(-s * 0.18 + i * s * 0.18, -s * 0.3, s * 0.07, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  function drawToolIcon(ctx, id, x, y, s, seedId) {
    if (id === 'trowel') iconTrowel(ctx, x, y, s, '#d7d0bb');
    else if (id === 'can') iconCan(ctx, x, y, s, P.mustard);
    else if (id === 'seeds') crops.drawSeedPacket(ctx, crops.get(seedId || 'radish'), x - s * 0.32, y - s * 0.4, s * 0.64, s * 0.8, false, false);
    else if (id === 'basket') iconBasket(ctx, x, y - s * 0.05, s);
    else if (id === 'compost') iconCompost(ctx, x, y, s);
  }

  // ---- background ----

  function drawHills(ctx, x, y, w, h, season) {
    var s = C.seasons[season];
    var g = ctx.createLinearGradient(0, y, 0, y + h);
    g.addColorStop(0, s.sky);
    g.addColorStop(1, '#f1e8d4');
    ctx.fillStyle = g;
    ctx.fillRect(x, y, w, h);
    ctx.beginPath();
    ctx.moveTo(x, y + h * 0.62);
    ctx.quadraticCurveTo(x + w * 0.3, y + h * 0.46, x + w * 0.58, y + h * 0.6);
    ctx.quadraticCurveTo(x + w * 0.82, y + h * 0.7, x + w, y + h * 0.55);
    ctx.lineTo(x + w, y + h);
    ctx.lineTo(x, y + h);
    ctx.closePath();
    ctx.fillStyle = s.hill;
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(x, y + h * 0.78);
    ctx.quadraticCurveTo(x + w * 0.4, y + h * 0.66, x + w, y + h * 0.82);
    ctx.lineTo(x + w, y + h);
    ctx.lineTo(x, y + h);
    ctx.closePath();
    ctx.fillStyle = '#b7cc9c';
    ctx.globalAlpha = 0.55;
    ctx.fill();
    ctx.globalAlpha = 1;
  }

  // ---- HUD ----

  function hudChip(ctx, x, y, w, label, value, accent) {
    chip(ctx, x, y, w, 34, P.paper, '#d9c9ab');
    ctx.beginPath();
    ctx.arc(x + 17, y + 17, 10, 0, Math.PI * 2);
    ctx.fillStyle = accent;
    ctx.globalAlpha = 0.2;
    ctx.fill();
    ctx.globalAlpha = 1;
    text(ctx, label, x + 33, y + 13, 7.5, P.inkSoft, SANS, 'left', '700');
    text(ctx, value, x + 33, y + 27, 12, P.ink, SANS, 'left', '700');
  }

  function drawHUD(ctx, state) {
    ctx.fillStyle = '#fbf4e3';
    ctx.fillRect(0, 0, 1280, 52);
    ctx.fillStyle = '#e6d7b9';
    ctx.fillRect(0, 50, 1280, 2);

    ctx.save();
    ctx.translate(16, 27);
    ctx.beginPath();
    ctx.ellipse(0, 6, 13, 6, -0.4, 0, Math.PI * 2);
    ctx.fillStyle = P.leaf;
    ctx.fill();
    ctx.beginPath();
    ctx.ellipse(7, -2, 10, 5, -0.9, 0, Math.PI * 2);
    ctx.fillStyle = P.leafDark;
    ctx.fill();
    ctx.restore();
    text(ctx, 'SUNGROVE', 38, 30, 21, P.ink, SERIF, 'left', '700');
    text(ctx, 'HILLSIDE COMMUNITY GARDEN', 40, 44, 6.4, P.inkSoft, SANS, 'left', '700');

    var takings = state.market ? state.market.takings : 0;
    hudChip(ctx, 248, 9, 108, 'COINS', state.coins + ' c', P.mustard);
    hudChip(ctx, 360, 9, 96, 'TODAY', '+' + takings + ' c', P.leaf);
    var season = C.seasons[state.season];
    hudChip(ctx, 464, 9, 150, season.name.toUpperCase() + ' · CALENDAR', 'Day ' + absDay(state) + ' / 112', P.leaf);
    hudChip(ctx, 622, 9, 90, 'STARS', state.stars + ' / 42', P.mustard);
    hudChip(ctx, 720, 9, 116, 'WATER TANK', Math.round(state.tank) + ' / ' + state.tankMax + ' L', P.water);
    hudChip(ctx, 844, 9, 108, 'HARVEST', state.harvestKg.toFixed(1) + ' kg', P.rust);
    hudChip(ctx, 960, 9, 100, 'WILTED', state.wilted + (state.wilted === 1 ? ' bed' : ' beds'), state.wilted ? P.rust : P.leaf);

    // today's weather, at the far right of the HUD
    var today = state.weather[0];
    chip(ctx, 1068, 9, 196, 34, P.creamDeep, '#d9c9ab');
    weather.iconPath(ctx, today.icon, 1085, 26, 22, P.mustard);
    text(ctx, today.label.toUpperCase(), 1102, 18, 7.5, P.inkSoft, SANS, 'left', '700');
    text(ctx, today.high + '° / ' + today.low + '°', 1102, 33, 12, P.ink, SANS, 'left', '700');
    text(ctx, 'evap ' + today.evap + '%', 1186, 24, 8, P.inkSoft, SANS, 'left', '400');
    text(ctx, 'grow ×' + today.growth.toFixed(2), 1186, 35, 8, P.inkSoft, SANS, 'left', '400');
  }

  // ---- the loop banner ----

  // The four beats of the game, written once across the top in one line: grow,
  // harvest, serve at the market, earn coins. A pest alert keeps the right end.
  function drawBanner(ctx, state) {
    var b = L.banner;
    ctx.fillStyle = '#33261c';
    ctx.fillRect(b.x, b.y, b.w, b.h);
    ctx.fillStyle = P.mustard;
    ctx.fillRect(b.x, b.y, b.w, 2);

    var words = ['GROW', 'HARVEST', 'SERVE AT THE MARKET', 'EARN COINS'];
    var arrow = ' → ';
    ctx.font = '700 17px ' + SANS;
    var total = 0;
    var widths = [];
    for (var i = 0; i < words.length; i++) {
      widths.push(ctx.measureText(words[i]).width);
      total += widths[i];
      if (i < words.length - 1) total += ctx.measureText(arrow).width;
    }
    var x = (b.w - total) / 2;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'alphabetic';
    for (var j = 0; j < words.length; j++) {
      ctx.fillStyle = '#fdf3d8';
      ctx.fillText(words[j], x, b.y + 20);
      x += widths[j];
      if (j < words.length - 1) {
        ctx.fillStyle = P.mustard;
        ctx.fillText(arrow, x, b.y + 20);
        x += ctx.measureText(arrow).width;
      }
    }

    var infested = state.beds.filter(function (bd) { return bd.pest; });
    if (infested.length) {
      rr(ctx, 1024, b.y + 6, 240, 16, 8);
      ctx.fillStyle = P.rust;
      ctx.fill();
      var bedName = infested[0].name.split(' · ')[0];
      textFit(ctx, 'APHIDS · ' + bedName.toUpperCase() + ' — SPRAY 3c', 1144, b.y + 17, 7, 228, '#fff', 'center', '700');
      state.zones = state.zones || {};
      state.zones.spray = { x: 1024, y: b.y + 6, w: 240, h: 16 };
    }
  }

  // ---- campaign map ----

  function drawMap(ctx, state) {
    var m = L.map;
    card(ctx, m.x, m.y, m.w, m.h, '#f2e8d5', '#d9c9ab');
    text(ctx, 'CAMPAIGN MAP', m.x + 12, m.y + 20, 11, P.ink, SANS, 'left', '700');
    text(ctx, '14 JOBS · 4 SEASONS · 8 FAIRS', m.x + 12, m.y + 31, 6.8, P.inkSoft, SANS, 'left', '700');

    var top = m.y + 38;
    var bandH = 134;
    var cols = [m.x + 11, m.x + 115];
    var cardW = 98, cardH = 50;
    for (var s = 0; s < 4; s++) {
      var by = top + s * bandH;
      var season = C.seasons[s];
      if (s === state.season) {
        rr(ctx, m.x + 8, by - 3, m.w - 16, bandH - 4, 8);
        ctx.fillStyle = 'rgba(224, 169, 59, 0.12)';
        ctx.fill();
      }
      ctx.fillStyle = season.accent;
      rr(ctx, m.x + 12, by + 2, 4, 13, 2);
      ctx.fill();
      text(ctx, season.name.toUpperCase(), m.x + 21, by + 13, 8.5, P.ink, SANS, 'left', '700');
      var fairDays = campaign.fairsOfSeason(s).map(function (f) { return 'd' + f.day; }).join(', ');
      textFit(ctx, 'fair ' + fairDays, m.x + 82, by + 13, 5.9, 108, P.inkSoft, 'left', '400');
      text(ctx, s === state.season ? 'NOW' : (state.jobs[s * 4] && state.jobs[s * 4].done ? 'DONE' : 'LATER'), m.x + m.w - 12, by + 13, 6.5, s === state.season ? P.rust : P.inkSoft, SANS, 'right', '700');

      for (var j = 0; j < 4; j++) {
        var idx = s * 4 + j;
        if (idx >= C.jobs.length) break;
        var job = C.jobs[idx];
        var js = state.jobs[idx];
        var cx = cols[j % 2];
        var cy = by + 20 + Math.floor(j / 2) * (cardH + 4);
        var active = idx === campaign.currentIndex(state) && !js.done;
        var unlocked = campaign.isUnlocked(state, idx);
        ctx.save();
        if (!unlocked) ctx.globalAlpha = 0.45;
        rr(ctx, cx, cy, cardW, cardH, 7);
        ctx.fillStyle = js.done ? '#e9efdc' : active ? '#fff6df' : '#fbf5e8';
        ctx.fill();
        ctx.strokeStyle = active ? P.mustard : js.done ? '#a9bf8c' : '#d6c4a4';
        ctx.lineWidth = active ? 2.4 : 1;
        ctx.stroke();
        ctx.beginPath();
        ctx.arc(cx + 12, cy + 13, 8, 0, Math.PI * 2);
        ctx.fillStyle = js.done ? P.leaf : active ? P.mustard : '#d9c9ab';
        ctx.fill();
        text(ctx, String(idx + 1), cx + 12, cy + 16, 8, js.done ? '#fff' : P.ink, SANS, 'center', '700');
        wrap(ctx, job.name, cx + 23, cy + 12, cardW - 28, 9, 2, 7.5, P.ink, '700');
        if (js.done) {
          for (var st = 0; st < 3; st++) star(ctx, cx + 12 + st * 10, cy + 37, 4.2, st < js.stars, P.mustard);
          text(ctx, js.best + 'pts', cx + cardW - 6, cy + 39, 6.5, P.inkSoft, SANS, 'right', '700');
        } else if (active) {
          text(ctx, 'IN PROGRESS', cx + 8, cy + 40, 6.2, P.rust, SANS, 'left', '700');
        } else if (unlocked) {
          text(ctx, 'READY', cx + 8, cy + 40, 6.2, P.leafDark, SANS, 'left', '700');
        } else {
          text(ctx, 'LOCKED', cx + 8, cy + 40, 6.2, P.inkSoft, SANS, 'left', '700');
        }
        ctx.restore();
      }
    }
  }

  // ---- garden and beds ----

  function drawGardenGround(ctx, state) {
    var g = L.garden;
    drawHills(ctx, g.x, g.y, g.w, g.h, state.season);
    ctx.save();
    ctx.globalAlpha = 0.4;
    ctx.strokeStyle = P.leafDark;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(g.x + 8, g.y + 46);
    ctx.quadraticCurveTo(g.x + g.w / 2, g.y + 38, g.x + g.w - 8, g.y + 46);
    ctx.stroke();
    ctx.restore();
  }

  function stagePill(ctx, x, y, label, fill, w) {
    var width = w || 52;
    chip(ctx, x - width, y - 10, width, 15, fill, null);
    textFit(ctx, label, x - width / 2, y + 1, 5.8, width - 8, '#fff', 'center', '700');
  }

  function drawBed(ctx, state, bed, x, y, w, h) {
    var drows = beds.readout(state, bed);
    var active = state.ui.hoverBed === bed.index;
    var pouring = state.pour && state.pour.bed === bed.index;
    var cropDef = bed.crop ? crops.get(bed.crop) : null;

    ctx.save();
    ctx.shadowColor = 'rgba(51,38,28,0.18)';
    ctx.shadowBlur = 6;
    ctx.shadowOffsetY = 2;
    rr(ctx, x, y, w, h, 10);
    ctx.fillStyle = '#fdf7e9';
    ctx.fill();
    ctx.restore();

    rr(ctx, x, y, w, h, 10);
    ctx.strokeStyle = beds.ripe(bed) ? P.mustard : active ? P.leaf : '#d8c6a6';
    ctx.lineWidth = active || beds.ripe(bed) ? 2.2 : 1.3;
    ctx.stroke();

    textFit(ctx, bed.name, x + 9, y + 14, 8.2, w - 62, P.ink, 'left', '700');
    var stage = bed.crop ? crops.stageName(bed.growth / 100) : 'Empty';
    var pillColor = !bed.crop ? '#b9a98c' : beds.ripe(bed) ? P.mustard : stage === 'Fruiting' ? P.plum : stage === 'Seedling' ? P.leafDark : P.leaf;
    stagePill(ctx, x + w - 7, y + 12, stage.toUpperCase(), pillColor, 50);

    // the bed itself: timber frame, dark soil, two plants
    var fx = x + 8, fy = y + 19, fw = w - 16, fh = 66;
    rr(ctx, fx, fy, fw, fh, 5);
    ctx.fillStyle = '#8a6444';
    ctx.fill();
    rr(ctx, fx + 5, fy + 5, fw - 10, fh - 10, 3);
    ctx.fillStyle = '#5b3d29';
    ctx.fill();
    ctx.save();
    ctx.beginPath();
    ctx.rect(fx + 5, fy + 5, fw - 10, fh - 10);
    ctx.clip();
    ctx.strokeStyle = 'rgba(255,255,255,0.07)';
    ctx.lineWidth = 2;
    for (var r = 0; r < 3; r++) {
      ctx.beginPath();
      ctx.moveTo(fx + 8, fy + 20 + r * 16);
      ctx.lineTo(fx + fw - 8, fy + 17 + r * 16);
      ctx.stroke();
    }
    if (bed.crop) {
      var size = 58;
      var baseY = fy + fh - 13;
      var prog = bed.growth / 100;
      crops.drawCrop(ctx, bed.crop, fx + fw * 0.33, baseY, size, prog, { sway: 0 });
      crops.drawCrop(ctx, bed.crop, fx + fw * 0.69, baseY + 2, size * 1.06, prog, { sway: 0 });
      if (bed.pest) {
        ctx.fillStyle = '#b5422c';
        for (var p = 0; p < 5; p++) {
          ctx.beginPath();
          ctx.arc(fx + 22 + p * 24 + (p % 2) * 6, fy + 12 + (p % 3) * 7, 2.2, 0, Math.PI * 2);
          ctx.fill();
        }
      }
      if (bed.wilted) {
        ctx.fillStyle = 'rgba(120, 110, 90, 0.35)';
        ctx.fillRect(fx + 5, fy + 5, fw - 10, fh - 10);
      }
      if (beds.ripe(bed)) {
        ctx.fillStyle = 'rgba(242, 193, 78, 0.18)';
        ctx.fillRect(fx + 5, fy + 5, fw - 10, fh - 10);
      }
    } else {
      text(ctx, 'bare soil', fx + fw / 2, fy + fh / 2 - 1, 8, '#c9b79a', SANS, 'center', '700');
      text(ctx, 'ready for a packet', fx + fw / 2, fy + fh / 2 + 10, 6.4, '#b7a284', SANS, 'center', '400');
      ctx.strokeStyle = 'rgba(255,255,255,0.12)';
      ctx.setLineDash([4, 4]);
      rr(ctx, fx + fw / 2 - 24, fy + fh / 2 - 16, 48, 26, 4);
      ctx.stroke();
      ctx.setLineDash([]);
    }
    ctx.restore();
    if (pouring) drawPour(ctx, state, fx, fy, fw, fh);

    if (bed.pest) {
      chip(ctx, fx + 5, fy + 5, 36, 12, '#b5422c', null);
      text(ctx, 'APHIDS', fx + 23, fy + 14, 5.4, '#fff', SANS, 'center', '700');
    }

    // three meters in one compact row
    var meterDefs = [
      { label: 'WATER', v: bed.water, c: P.water },
      { label: 'SOIL', v: bed.soil, c: P.soilLight },
      { label: 'NUTRIENT', v: bed.nutrient, c: P.leaf }
    ];
    for (var i = 0; i < 3; i++) {
      var mx = x + 9 + i * 47;
      var md = meterDefs[i];
      text(ctx, md.label, mx, y + 94, 5.4, P.inkSoft, SANS, 'left', '700');
      text(ctx, Math.round(md.v) + '%', mx + 37, y + 101, 7.6, P.ink, SANS, 'right', '700');
      bar(ctx, mx, y + 104, 38, 4, md.v / 100, md.c);
    }

    // growth line
    if (bed.crop) {
      text(ctx, Math.round(bed.growth) + '%', x + 9, y + 131, 16, P.ink, SERIF, 'left', '700');
      text(ctx, 'GROWTH', x + 60, y + 119, 5.4, P.inkSoft, SANS, 'left', '700');
      textFit(ctx, drows.stage.toUpperCase(), x + 60, y + 128, 6.6, 56, cropDef.color, 'left', '700');
      text(ctx, drows.days + (drows.days === 1 ? ' day' : ' days'), x + w - 9, y + 120, 8, P.ink, SANS, 'right', '700');
      text(ctx, drows.yield.toFixed(1) + ' kg', x + w - 9, y + 131, 9, P.leafDark, SANS, 'right', '700');
      bar(ctx, x + 9, y + 134, w - 18, 4, bed.growth / 100, cropDef.color);
    } else {
      text(ctx, 'No crop', x + 9, y + 125, 11, P.inkSoft, SANS, 'left', '700');
    }

    // one fix suggestion per bed
    rr(ctx, x + 6, y + 142, w - 12, 17, 5);
    ctx.fillStyle = bed.pest || bed.water < 32 || bed.nutrient < 34 ? '#f7e2c2' : '#eef1de';
    ctx.fill();
    textFit(ctx, '→ ' + drows.suggestion, x + 14, y + 154, 6.6, w - 26, P.ink, 'left', '700');
  }

  // The gardener stands on the bed's near rim and the brass can hangs from a
  // closed fist on its handle: the whole figure is scaled to the compact bed.
  function drawPour(ctx, state, fx, fy, fw, fh) {
    var t = state.anim.t || 0;
    var base = fy + fh - 8;
    var gx = fx + fw * 0.8;
    ctx.save();
    ctx.translate(gx, base);
    ctx.scale(0.72, 0.72);

    // boots, trousers, shirt and apron
    ctx.fillStyle = '#4a3222';
    rr(ctx, -13, -9, 12, 9, 3); ctx.fill();
    rr(ctx, 1, -9, 12, 9, 3); ctx.fill();
    ctx.fillStyle = '#5b4838';
    rr(ctx, -14, -32, 29, 25, 5); ctx.fill();
    ctx.fillStyle = '#5e8c4a';
    rr(ctx, -16, -57, 33, 28, 8); ctx.fill();
    ctx.fillStyle = '#e0a93b';
    rr(ctx, -8, -47, 18, 20, 4); ctx.fill();

    // head and straw hat
    ctx.fillStyle = '#e8c39b';
    ctx.beginPath(); ctx.arc(0, -64, 9, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#e0a93b';
    ctx.beginPath(); ctx.ellipse(0, -72, 16, 4.5, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#f0c25a';
    ctx.beginPath(); ctx.ellipse(0, -76, 8, 5.5, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = P.ink;
    ctx.beginPath(); ctx.arc(-3, -65, 1.1, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(3, -65, 1.1, 0, Math.PI * 2); ctx.fill();

    // arm reaching to the can handle
    ctx.strokeStyle = '#e8c39b';
    ctx.lineWidth = 7;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-12, -50);
    ctx.quadraticCurveTo(-26, -62, -36, -69);
    ctx.stroke();

    // the brass can, held by that fist
    ctx.save();
    ctx.translate(-46, -58);
    ctx.strokeStyle = '#b5821f';
    ctx.lineWidth = 3.6;
    ctx.beginPath(); ctx.arc(16, -2, 10, Math.PI, 0); ctx.stroke();
    rr(ctx, -20, -3, 38, 27, 6);
    ctx.fillStyle = P.mustard; ctx.fill();
    ctx.strokeStyle = '#b5821f'; ctx.lineWidth = 2;
    rr(ctx, -20, -3, 38, 27, 6); ctx.stroke();
    ctx.fillStyle = 'rgba(51,38,28,0.18)';
    ctx.fillRect(-20, 8, 38, 4);
    ctx.beginPath();
    ctx.moveTo(-20, 2); ctx.lineTo(-46, -12); ctx.lineTo(-50, -3); ctx.lineTo(-22, 12);
    ctx.closePath();
    ctx.fillStyle = P.mustard; ctx.fill();
    ctx.strokeStyle = '#b5821f'; ctx.lineWidth = 1.5; ctx.stroke();
    ctx.beginPath(); ctx.ellipse(-50, -8, 5, 6.5, 0.5, 0, Math.PI * 2);
    ctx.fillStyle = '#b5821f'; ctx.fill();
    // water falling on the crop
    ctx.strokeStyle = P.water;
    ctx.lineWidth = 2;
    for (var i = 0; i < 4; i++) {
      var dx = -48 - (i % 2) * 5;
      var dropY = 2 + ((t * 46 + i * 13) % 54);
      ctx.beginPath(); ctx.moveTo(dx, dropY); ctx.lineTo(dx - 2, dropY + 8); ctx.stroke();
      ctx.beginPath(); ctx.arc(dx - 2, dropY + 11, 1.7, 0, Math.PI * 2);
      ctx.fillStyle = P.waterLight; ctx.fill();
    }
    ctx.restore();

    // fist closed round the handle
    ctx.fillStyle = '#e8c39b';
    ctx.beginPath(); ctx.ellipse(-36, -69, 5.5, 4.6, -0.2, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#c9a97c'; ctx.lineWidth = 1;
    ctx.beginPath(); ctx.ellipse(-36, -69, 5.5, 4.6, -0.2, 0, Math.PI * 2); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(-40, -67); ctx.lineTo(-36, -66); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(-39, -71); ctx.lineTo(-34, -70); ctx.stroke();
    ctx.restore();
  }

  function drawGarden(ctx, state) {
    var g = L.garden;
    drawGardenGround(ctx, state);

    var idx = campaign.currentIndex(state);
    var job = C.jobs[idx];
    var prog = campaign.progressOf(state, job);
    // The toast borrows this strip while it is up, so the job line is either
    // fully readable or not drawn at all — never cut in half by the pill.
    var toastUp = state.toast && state.toast.age <= 2.6;
    if (!state.result && !toastUp) {
      // One slim strip carries the job now that the loop banner has the top: the
      // bed grid keeps its exact size and position underneath.
      rr(ctx, g.x + 4, g.y + 2, g.w - 8, 16, 5);
      ctx.fillStyle = 'rgba(253, 247, 233, 0.92)';
      ctx.fill();
      textFit(ctx, 'JOB ' + (idx + 1) + '/14 · ' + C.seasons[job.season].name.toUpperCase() + ' · ' + job.name.toUpperCase(), g.x + 11, g.y + 13, 7.4, 240, P.rust, 'left', '700');
      bar(ctx, g.x + g.w - 172, g.y + 6, 96, 6, prog.pct, P.mustard);
      textFit(ctx, prog.text + ' · ' + Math.round(prog.pct * 100) + '%', g.x + g.w - 12, g.y + 13, 7, 150, P.ink, 'right', '700');
    }

    var bg = L.beds;
    var positions = [];
    for (var row = 0; row < 3; row++) {
      for (var col = 0; col < 4; col++) {
        positions.push({
          x: bg.x + col * (bg.w + bg.gapX),
          y: bg.y + row * (bg.h + bg.gapY)
        });
      }
    }
    state.beds.forEach(function (bed, i) {
      drawBed(ctx, state, bed, positions[i].x, positions[i].y, bg.w, bg.h);
    });
    state.bedRects = positions.map(function (p) { return { x: p.x, y: p.y, w: bg.w, h: bg.h }; });
  }

  // ---- right column ----

  function arcPoint(t, ax0, ax1, ay, amp) {
    return {
      x: ax0 + t * (ax1 - ax0),
      y: ay - Math.sin(Math.PI * t) * amp
    };
  }

  // A Year in Sungrove: 112 days on one arc, four season bands, eight fairs.
  function drawYearArc(ctx, state, x, y, w) {
    var ax0 = x + 16, ax1 = x + w - 16, ay = y + 66, amp = 16;
    for (var s = 0; s < 4; s++) {
      var t0 = s * C.daysPerSeason / C.daysPerYear;
      var t1 = (s + 1) * C.daysPerSeason / C.daysPerYear;
      ctx.save();
      ctx.globalAlpha = s === state.season ? 1 : 0.34;
      ctx.strokeStyle = C.seasons[s].accent;
      ctx.lineWidth = s === state.season ? 8 : 6;
      ctx.lineCap = 'round';
      ctx.beginPath();
      for (var i = 0; i <= 16; i++) {
        var p = arcPoint(t0 + (t1 - t0) * (i / 16), ax0, ax1, ay, amp);
        if (i === 0) ctx.moveTo(p.x, p.y); else ctx.lineTo(p.x, p.y);
      }
      ctx.stroke();
      var mid = arcPoint((t0 + t1) / 2, ax0, ax1, ay, amp);
      text(ctx, C.seasons[s].name.toUpperCase(), mid.x, ay + 14, 6.2, s === state.season ? P.ink : P.inkSoft, SANS, 'center', '700');
      ctx.restore();
    }
    // fair markers
    C.fairs.forEach(function (fair) {
      var abs = campaign.fairAbsDay(fair);
      var past = abs < absDay(state);
      var p = arcPoint((abs - 0.5) / C.daysPerYear, ax0, ax1, ay, amp);
      ctx.beginPath();
      ctx.arc(p.x, p.y, 3.2, 0, Math.PI * 2);
      ctx.fillStyle = past ? P.rust : '#fffaf0';
      ctx.fill();
      ctx.strokeStyle = past ? '#8f3a27' : P.mustard;
      ctx.lineWidth = 1.6;
      ctx.stroke();
    });
    // today
    var now = arcPoint((absDay(state) - 0.5) / C.daysPerYear, ax0, ax1, ay, amp);
    ctx.beginPath();
    ctx.arc(now.x, now.y, 5, 0, Math.PI * 2);
    ctx.fillStyle = '#fff';
    ctx.fill();
    ctx.strokeStyle = P.ink;
    ctx.lineWidth = 2;
    ctx.stroke();
  }

  function drawCalendar(ctx, state) {
    var x = L.right.x, y = L.right.y, w = L.right.w, h = 172;
    card(ctx, x, y, w, h, P.paper, '#d9c9ab');
    text(ctx, 'A YEAR IN SUNGROVE', x + 14, y + 17, 10, P.ink, SANS, 'left', '700');
    text(ctx, 'DAY ' + absDay(state) + ' / 112', x + w - 14, y + 17, 9, P.rust, SANS, 'right', '700');
    text(ctx, '8 FAIRS · 4 SEASONS · 28 DAYS EACH', x + 14, y + 28, 6, P.inkSoft, SANS, 'left', '700');

    drawYearArc(ctx, state, x, y, w);

    // the current season's month grid
    var season = C.seasons[state.season];
    var gx = x + 14, gy = y + 86;
    var cw = (w - 28) / 7;
    var fairDaysThis = campaign.fairsOfSeason(state.season).map(function (f) { return f.day; });
    for (var d = 0; d < 7; d++) {
      text(ctx, ['M', 'T', 'W', 'T', 'F', 'S', 'S'][d], gx + cw * d + cw / 2, gy + 6, 6, P.inkSoft, SANS, 'center', '700');
    }
    for (var i = 0; i < 28; i++) {
      var col = i % 7, row = Math.floor(i / 7);
      var cx = gx + cw * col + cw / 2;
      var cy = gy + 18 + row * 12;
      var dayNo = i + 1;
      if (dayNo === state.day) {
        ctx.beginPath(); ctx.arc(cx, cy - 3, 7.5, 0, Math.PI * 2);
        ctx.fillStyle = P.mustard; ctx.fill();
        text(ctx, String(dayNo), cx, cy, 7.6, '#fff', SANS, 'center', '700');
      } else {
        text(ctx, String(dayNo), cx, cy, 7.2, dayNo < state.day ? '#a5967e' : P.ink, SANS, 'center', dayNo < state.day ? '400' : '700');
      }
      if (fairDaysThis.indexOf(dayNo) >= 0) {
        ctx.beginPath(); ctx.arc(cx, cy - 2.6, 8.4, 0, Math.PI * 2);
        ctx.fillStyle = 'rgba(196, 85, 59, 0.16)'; ctx.fill();
        ctx.beginPath(); ctx.arc(cx + 7.6, cy - 7.6, 2, 0, Math.PI * 2);
        ctx.fillStyle = P.rust; ctx.fill();
      }
    }
    text(ctx, 'TODAY · ' + season.name + ' ' + state.day, x + 14, y + h - 9, 7, P.inkSoft, SANS, 'left', '700');
    var fair = campaign.nextFair(state);
    text(ctx, 'NEXT FAIR · ' + fair.name + ' d' + campaign.fairAbsDay(fair), x + w - 14, y + h - 9, 6.8, P.inkSoft, SANS, 'right', '400');
  }

  // The planner, boiled down to one line under the year: what to sow now and
  // what the season is paying for.
  function drawPlannerLine(ctx, state) {
    var x = L.right.x, y = L.right.y + 175, w = L.right.w, h = 20;
    var job = C.jobs[campaign.currentIndex(state)];
    var inSeason = C.crops.filter(function (c) { return c.seasons.indexOf(state.season) >= 0; });
    var sow = null;
    if (job.goal.crop) sow = crops.get(job.goal.crop);
    if (!sow || sow.seasons.indexOf(state.season) < 0) {
      sow = crops.get(state.selectedSeed);
      if (!sow || sow.seasons.indexOf(state.season) < 0) sow = inSeason[0];
    }
    rr(ctx, x, y, w, h, 6);
    ctx.fillStyle = '#f3e6c6';
    ctx.fill();
    ctx.strokeStyle = '#e2d3b7';
    ctx.lineWidth = 1;
    ctx.stroke();
    textFit(ctx, 'PLANNER: Sow ' + sow.name + ' · Season reward ' + job.name + ' +' + job.reward + ' c', x + 10, y + 13, 7.2, w - 20, P.ink, 'left', '700');
  }

  // ---- the market counter ----

  // Today's customers, their orders and the coins each one pays. One served
  // order shows its takings; the rest wait for the basket to hold their kilos.
  function drawMarket(ctx, state) {
    var x = L.right.x, y = L.right.y + 198, w = L.right.w, h = 166;
    var m = state.market || { customers: [], served: 0, takings: 0, bestseller: null };
    card(ctx, x, y, w, h, P.paper, '#d9c9ab');
    text(ctx, "MARKET — TODAY'S CUSTOMERS", x + 12, y + 17, 9.2, P.ink, SANS, 'left', '700');
    rr(ctx, x + w - 112, y + 5, 100, 16, 8);
    ctx.fillStyle = '#f7e3b4';
    ctx.fill();
    text(ctx, 'TAKINGS +' + m.takings + ' c', x + w - 62, y + 16, 7, P.ink, SANS, 'center', '700');

    var rows = m.customers.slice(0, 3);
    for (var i = 0; i < rows.length; i++) {
      var c = rows[i];
      var ry = y + 22 + i * 42;
      var served = c.status === 'served';
      rr(ctx, x + 10, ry, w - 20, 38, 7);
      ctx.fillStyle = served ? '#e9f0da' : '#f7f0df';
      ctx.fill();
      ctx.strokeStyle = served ? '#a9bf8c' : '#e2d3b7';
      ctx.lineWidth = 1;
      ctx.stroke();

      ctx.beginPath();
      ctx.arc(x + 28, ry + 19, 10, 0, Math.PI * 2);
      ctx.fillStyle = crops.get(c.crop).color;
      ctx.fill();
      text(ctx, c.name.charAt(0), x + 28, ry + 22, 8.6, '#fff', SANS, 'center', '700');

      textFit(ctx, c.name, x + 43, ry + 14, 8, 132, P.ink, 'left', '700');
      textFit(ctx, c.kg + ' kg ' + c.cropName + ' · pays ' + c.price + ' c', x + 43, ry + 27, 7, 145, P.inkSoft, 'left', '400');

      if (served) {
        rr(ctx, x + w - 86, ry + 9, 74, 20, 6);
        ctx.fillStyle = '#3e6634';
        ctx.fill();
        text(ctx, 'SERVED +' + c.paid + ' c', x + w - 49, ry + 23, 6.2, '#fff', SANS, 'center', '700');
      } else {
        rr(ctx, x + w - 86, ry + 9, 74, 20, 6);
        ctx.fillStyle = state.ui.hoverZone === 'serve-' + c.id ? '#d09a2c' : P.mustard;
        ctx.fill();
        text(ctx, 'SERVE', x + w - 49, ry + 23, 7.6, P.ink, SANS, 'center', '700');
        state.zones['serve-' + c.id] = { x: x + w - 86, y: ry + 9, w: 74, h: 20 };
      }
    }

    var waitingHere = rows.filter(function (r) { return r.status !== 'served'; }).length;
    text(ctx, m.served + ' served · ' + waitingHere + ' waiting at the stall · ' + m.customers.length + ' orders today', x + 12, y + 159, 6.4, P.inkSoft, SANS, 'left', '700');
  }

  function drawSeeds(ctx, state) {
    var x = L.right.x, y = L.right.y + 367, w = L.right.w, h = 94;
    card(ctx, x, y, w, h, P.paper, '#d9c9ab');
    text(ctx, 'SEED INVENTORY', x + 14, y + 17, 10, P.ink, SANS, 'left', '700');
    text(ctx, '24 KINDS · 5 SHOWN', x + w - 14, y + 17, 6.6, P.inkSoft, SANS, 'right', '700');

    var list = campaign.stockedCrops(state).slice(0, 5);
    // always keep the packet in hand visible, even if it is out of season
    var shown = list.map(function (d) { return d.id; });
    if (shown.indexOf(state.selectedSeed) < 0) {
      var sel = crops.get(state.selectedSeed);
      if (sel) list[list.length - 1] = sel;
    }
    for (var i = 0; i < list.length; i++) {
      var def = list[i];
      var px = x + 12 + i * 70;
      var py = y + 21;
      var selected = state.selectedSeed === def.id;
      crops.drawSeedPacket(ctx, def, px, py, 64, 54, selected);
      var count = state.seeds[def.id] || 0;
      ctx.beginPath();
      ctx.arc(px + 56, py + 8, 9, 0, Math.PI * 2);
      ctx.fillStyle = count > 0 ? P.soilDark : '#b5422c';
      ctx.fill();
      text(ctx, String(count), px + 56, py + 11, 7.4, '#fff', SANS, 'center', '700');
      state.zones['seed-' + def.id] = { x: px, y: py, w: 64, h: 54 };
    }
    text(ctx, '24 crops in 4 seasons', x + 12, y + 86, 6.2, P.inkSoft, SANS, 'left', '400');
    rr(ctx, x + w - 100, y + 74, 88, 14, 7);
    ctx.fillStyle = state.ui.hoverZone === 'seed-order' ? P.mustard : '#f0e3c6';
    ctx.fill();
    text(ctx, 'ORDER +5 · 6c', x + w - 56, y + 84, 6.4, P.ink, SANS, 'center', '700');
    state.zones['seed-order'] = { x: x + w - 100, y: y + 74, w: 88, h: 14 };
  }

  function drawHarvest(ctx, state) {
    var x = L.right.x, y = L.right.y + 464, w = L.right.w, h = 62;
    card(ctx, x, y, w, h, P.paper, '#d9c9ab');
    iconBasket(ctx, x + 19, y + 17, 20);
    text(ctx, 'HARVEST INVENTORY', x + 36, y + 14, 8.8, P.ink, SANS, 'left', '700');
    var ids = Object.keys(state.harvested);
    var worth = 0;
    for (var k = 0; k < ids.length; k++) worth += root.SG.market.coinValue(ids[k], state.harvested[ids[k]]);
    text(ctx, state.harvestKg.toFixed(1) + ' kg · ' + worth + ' c at the stall', x + w - 12, y + 14, 6.6, P.inkSoft, SANS, 'right', '400');
    if (!ids.length) {
      text(ctx, 'Nothing lifted yet — pick a ripe bed with the basket.', x + 12, y + 40, 7.2, P.inkSoft, SANS, 'left', '400');
      return;
    }
    ids = ids.slice(0, 5);
    for (var i = 0; i < ids.length; i++) {
      var def = crops.get(ids[i]);
      var cx = x + 12 + i * 70;
      rr(ctx, cx, y + 20, 64, 36, 6);
      ctx.fillStyle = '#f1e6cd';
      ctx.fill();
      ctx.beginPath();
      ctx.arc(cx + 10, y + 31, 4.6, 0, Math.PI * 2);
      ctx.fillStyle = def.color;
      ctx.fill();
      var shortName = def.name.indexOf(' ') > 0 ? def.name.split(' ').pop() : def.name;
      textFit(ctx, shortName, cx + 16, y + 32, 6.2, 46, P.ink, 'left', '700');
      text(ctx, state.harvested[ids[i]] + ' kg', cx + 16, y + 47, 6.2, P.inkSoft, SANS, 'left', '700');
      text(ctx, '→ ' + root.SG.market.coinValue(ids[i], state.harvested[ids[i]]) + ' c', cx + 60, y + 47, 7, P.mustard, SANS, 'right', '700');
    }
  }

  // The three-day forecast sits under the beds, where the beds end and the
  // toolbar begins, so the right column keeps its room for the market.
  function drawWeatherStrip(ctx, state) {
    var g = L.garden;
    var x = g.x + 4, y = g.y + g.h - 32, w = g.w - 8, h = 30;
    rr(ctx, x, y, w, h, 6);
    ctx.fillStyle = '#fbf4e3';
    ctx.fill();
    ctx.strokeStyle = '#d8c6a6';
    ctx.lineWidth = 1;
    ctx.stroke();
    text(ctx, 'WEATHER', x + 10, y + 12, 6.6, P.inkSoft, SANS, 'left', '700');
    text(ctx, '3 DAYS', x + 10, y + 23, 6.6, P.inkSoft, SANS, 'left', '400');
    for (var i = 0; i < 3; i++) {
      var d = state.weather[i];
      var cx = x + 74 + i * 172;
      rr(ctx, cx, y + 4, 166, 22, 5);
      ctx.fillStyle = i === 0 ? '#f6e9c8' : '#f7f1e3';
      ctx.fill();
      if (i === 0) {
        ctx.strokeStyle = P.mustard;
        ctx.lineWidth = 1.2;
        rr(ctx, cx, y + 4, 166, 22, 5);
        ctx.stroke();
      }
      weather.iconPath(ctx, d.icon, cx + 13, y + 15, 15, i === 0 ? P.mustard : P.inkSoft);
      text(ctx, (i === 0 ? 'TODAY · ' : i === 1 ? 'TOMORROW · ' : 'NEXT · ') + d.label.toUpperCase(), cx + 28, y + 12, 6, P.inkSoft, SANS, 'left', '700');
      text(ctx, d.high + '°/' + d.low + '° · ' + (d.rain ? '+rain, tank fills' : 'evap ' + d.evap + '%'), cx + 28, y + 22, 6.8, P.ink, SANS, 'left', '700');
    }
  }

  function drawTelemetry(ctx, state) {
    var x = L.right.x, y = L.right.y + 529, w = L.right.w, h = 28;
    rr(ctx, x, y, w, h, 6);
    ctx.fillStyle = '#3f2c1f';
    ctx.fill();
    var carry = state.carry || { water: 0, soil: 0 };
    text(ctx, 'CARRIED: water ' + carry.water + ' L · soil ' + carry.soil + '%', x + 12, y + 11, 7.2, '#f6d27b', SANS, 'left', '700');
    var parts = [
      'DAY ' + absDay(state) + '/112',
      'TANK ' + Math.round(state.tank) + '/' + state.tankMax + ' L',
      'USED ' + Math.round(state.waterUsed) + ' L',
      'COMPOST ' + Math.round(state.compost) + ' kg',
      'WILTED ' + state.wilted
    ];
    textFit(ctx, parts.join('  ·  '), x + 12, y + 23, 6.4, w - 24, '#f3e6c8', 'left', '700');
  }

  // ---- toolbar ----

  function drawToolbar(ctx, state) {
    var t = L.toolbar;
    ctx.fillStyle = '#3a291c';
    ctx.fillRect(0, t.y, t.w, t.h);
    ctx.fillStyle = '#5b412c';
    ctx.fillRect(0, t.y, t.w, 2);
    for (var i = 0; i < C.tools.length; i++) {
      var tool = C.tools[i];
      var x = 8 + i * 144;
      var y = t.y + 8;
      var active = state.tool === tool.id;
      rr(ctx, x, y, 136, 52, 8);
      ctx.fillStyle = active ? P.mustard : '#4b3524';
      ctx.fill();
      if (active) {
        ctx.strokeStyle = '#f6d27b';
        ctx.lineWidth = 1.5;
        ctx.stroke();
      }
      drawToolIcon(ctx, tool.id, x + 28, y + 26, 34, state.selectedSeed);
      text(ctx, tool.name, x + 50, y + 21, 9.5, active ? P.ink : '#f6eedd', SANS, 'left', '700');
      // The seeds button names the packet in hand on its own line, so the
      // chosen seed never sits on top of the button's icon or label.
      var price = tool.id === 'seeds' ? crops.get(state.selectedSeed).name + ' packet' : tool.price;
      textFit(ctx, price, x + 50, y + 33, 7.2, 58, active ? '#5b412c' : '#c9b79a', 'left', '400');
      text(ctx, tool.hint, x + 50, y + 44, 6.6, active ? '#5b412c' : '#9f8b72', SANS, 'left', '400');
      // key legend sits on the price row, clear of the tool's name
      rr(ctx, x + 112, y + 22, 18, 15, 4);
      ctx.fillStyle = active ? 'rgba(51,38,28,0.18)' : 'rgba(255,255,255,0.1)';
      ctx.fill();
      text(ctx, tool.key, x + 121, y + 33, 7.5, active ? P.ink : '#e8dcc4', SANS, 'center', '700');
    }

    // end day
    var ex = 736, ey = t.y + 8;
    rr(ctx, ex, ey, 158, 52, 8);
    ctx.fillStyle = P.leaf;
    ctx.fill();
    text(ctx, 'END THE DAY', ex + 78, ey + 22, 12, '#fff', SANS, 'center', '700');
    text(ctx, 'grow, drain, weather  [Enter]', ex + 78, ey + 38, 6.8, '#dfeccf', SANS, 'center', '400');

    var buttons = [
      { id: 'shop', label: 'SHOP', key: 'S', x: 904, w: 82 },
      { id: 'layouts', label: 'LAYOUTS', key: 'L', x: 994, w: 96 },
      { id: 'growth', label: 'GROWTH', key: 'G', x: 1098, w: 92 }
    ];
    for (var b = 0; b < buttons.length; b++) {
      var bt = buttons[b];
      rr(ctx, bt.x, ey, bt.w, 52, 8);
      ctx.fillStyle = state.ui.hoverZone === bt.id ? '#6b4a32' : '#4b3524';
      ctx.fill();
      ctx.strokeStyle = '#6f5439';
      ctx.lineWidth = 1;
      ctx.stroke();
      text(ctx, bt.label, bt.x + bt.w / 2, ey + 24, 9, '#f6eedd', SANS, 'center', '700');
      text(ctx, '[' + bt.key + ']', bt.x + bt.w / 2, ey + 38, 7, '#c9b79a', SANS, 'center', '400');
    }
    text(ctx, 'Click a bed to act', 1272, ey + 22, 7.2, '#c9b79a', SANS, 'right', '400');
    text(ctx, '1–5 tools · Enter day', 1272, ey + 34, 6.8, '#8f7a63', SANS, 'right', '400');
  }

  // ---- cursor ----

  function drawCursor(ctx, state) {
    var m = state.mouse || { x: 640, y: 360 };
    if (state.pour) return; // the can already sits over the bed
    ctx.save();
    ctx.translate(m.x, m.y);
    if (state.tool === 'can') iconCan(ctx, 6, 4, 30, P.mustard);
    else if (state.tool === 'trowel') iconTrowel(ctx, 4, 2, 26, '#d7d0bb');
    else if (state.tool === 'seeds') crops.drawSeedPacket(ctx, crops.get(state.selectedSeed || 'radish'), -12, -18, 26, 32, false);
    else if (state.tool === 'basket') iconBasket(ctx, 0, 0, 26);
    else if (state.tool === 'compost') iconCompost(ctx, 0, 0, 26);
    ctx.restore();
  }

  // ---- overlays ----

  function dim(ctx) {
    ctx.fillStyle = 'rgba(38, 27, 18, 0.68)';
    ctx.fillRect(0, 0, 1280, 720);
  }

  // A little market stall: striped awning, two posts, a trestle of produce and
  // a prize rosette — the fair, drawn rather than written down.
  function drawStall(ctx, x, y, w, h, fair) {
    ctx.save();
    // posts behind the counter
    ctx.fillStyle = '#8a6444';
    ctx.fillRect(x + 6, y + 16, 4, h - 26);
    ctx.fillRect(x + w - 10, y + 16, 4, h - 26);
    // back board
    rr(ctx, x + 3, y + 24, w - 6, h - 44, 3);
    ctx.fillStyle = '#f6ebd2'; ctx.fill();
    ctx.strokeStyle = '#d9c4a0'; ctx.lineWidth = 1; ctx.stroke();
    // awning shadow, counter and trestle legs
    ctx.fillStyle = 'rgba(90, 65, 40, 0.10)';
    ctx.fillRect(x + 4, y + 18, w - 8, 5);
    ctx.fillStyle = '#8a6444';
    ctx.fillRect(x + 2, y + h - 32, w - 4, 9);
    ctx.fillStyle = '#a87c50';
    ctx.fillRect(x + 2, y + h - 32, w - 4, 2);
    ctx.fillRect(x + 16, y + h - 23, 3, 16);
    ctx.fillRect(x + w - 20, y + h - 23, 3, 16);
    // striped awning with a scalloped hem
    var stripes = 6, sw = w / stripes;
    for (var i = 0; i < stripes; i++) {
      ctx.fillStyle = i % 2 ? '#f6eedd' : P.mustard;
      ctx.fillRect(x + i * sw, y + 2, sw + 0.5, 15);
      ctx.beginPath();
      ctx.arc(x + i * sw + sw / 2, y + 17, sw / 2, 0, Math.PI);
      ctx.fill();
    }
    ctx.strokeStyle = '#c99a35';
    ctx.lineWidth = 1;
    ctx.beginPath(); ctx.moveTo(x, y + 2); ctx.lineTo(x + w, y + 2); ctx.stroke();
    // jars and pumpkins on the counter
    rr(ctx, x + 18, y + h - 48, 11, 16, 2);
    ctx.fillStyle = '#e9dfc2'; ctx.fill();
    ctx.strokeStyle = '#b9a88a'; ctx.lineWidth = 1; ctx.stroke();
    ctx.fillStyle = P.rust; ctx.fillRect(x + 19, y + h - 54, 9, 7);
    var c = crops.get(fair && fair.crop ? fair.crop : 'pumpkin');
    ctx.beginPath(); ctx.ellipse(x + 52, y + h - 38, 15, 11, 0, 0, Math.PI * 2);
    ctx.fillStyle = c ? c.color : '#d98b2b'; ctx.fill();
    ctx.strokeStyle = 'rgba(110, 70, 20, 0.35)'; ctx.lineWidth = 1.2;
    ctx.beginPath(); ctx.ellipse(x + 52, y + h - 38, 6, 10, 0, 0, Math.PI * 2); ctx.stroke();
    ctx.strokeStyle = '#6b5a2e'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(x + 52, y + h - 49); ctx.lineTo(x + 54, y + h - 55); ctx.stroke();
    ctx.beginPath(); ctx.arc(x + 82, y + h - 38, 7, 0, Math.PI * 2);
    ctx.fillStyle = '#c4553b'; ctx.fill();
    ctx.beginPath(); ctx.arc(x + 94, y + h - 38, 6, 0, Math.PI * 2);
    ctx.fillStyle = '#8fb56b'; ctx.fill();
    // prize rosette pinned to the awning
    var rx = x + w - 22, ry = y + 24;
    ctx.fillStyle = P.rust;
    ctx.beginPath(); ctx.moveTo(rx, ry); ctx.lineTo(rx - 7, ry + 18); ctx.lineTo(rx + 1, ry + 13); ctx.closePath(); ctx.fill();
    ctx.beginPath(); ctx.moveTo(rx, ry); ctx.lineTo(rx + 8, ry + 18); ctx.lineTo(rx, ry + 13); ctx.closePath(); ctx.fill();
    ctx.beginPath(); ctx.arc(rx, ry, 7.5, 0, Math.PI * 2);
    ctx.fillStyle = P.mustard; ctx.fill();
    ctx.strokeStyle = '#b5821f'; ctx.lineWidth = 1.4; ctx.stroke();
    text(ctx, '1', rx, ry + 3, 7, P.ink, SANS, 'center', '700');
    ctx.restore();
  }

  function drawResult(ctx, state) {
    var r = state.result;
    if (!r) return;
    dim(ctx);
    var x = 176, y = 54, w = 928, h = 612;
    card(ctx, x, y, w, h, P.paper, '#c9a86f');
    // header
    rr(ctx, x, y, w, 74, 10);
    ctx.fillStyle = P.leaf;
    ctx.fill();
    text(ctx, 'JOB COMPLETE', x + 24, y + 22, 9, '#dfeccf', SANS, 'left', '700');
    text(ctx, r.job.name, x + 24, y + 50, 26, '#fff', SERIF, 'left', '700');
    text(ctx, 'Season ' + (r.season + 1) + ' · day ' + absDay(state) + ' of 112 · +' + r.reward + ' coins', x + 24, y + 66, 8.5, '#e8f1da', SANS, 'left', '700');
    for (var s = 0; s < 3; s++) star(ctx, x + w - 140 + s * 38, y + 36, 15, s < r.stars, '#ffd76a');

    // score breakdown
    text(ctx, 'SCORE BREAKDOWN', x + 24, y + 96, 9, P.inkSoft, SANS, 'left', '700');
    text(ctx, 'kept on the campaign map', x + 300, y + 96, 7, P.inkSoft, SANS, 'left', '400');
    var rows = r.breakdown.rows;
    for (var i = 0; i < rows.length; i++) {
      var ry = y + 108 + i * 34;
      rr(ctx, x + 24, ry, 444, 29, 5);
      ctx.fillStyle = i % 2 ? '#f7f0df' : '#f2e9d4';
      ctx.fill();
      text(ctx, rows[i].label, x + 34, ry + 19, 9.5, P.ink, SANS, 'left', '700');
      text(ctx, rows[i].note, x + 224, ry + 19, 7.6, P.inkSoft, SANS, 'left', '400');
      text(ctx, '+' + rows[i].value, x + 454, ry + 20, 12.5, P.leafDark, SANS, 'right', '700');
    }
    rr(ctx, x + 24, y + 252, 444, 38, 6);
    ctx.fillStyle = '#f3e2b8';
    ctx.fill();
    text(ctx, 'TOTAL', x + 34, y + 276, 11, P.ink, SANS, 'left', '700');
    text(ctx, r.breakdown.total + ' pts', x + 456, y + 278, 19, P.ink, SERIF, 'right', '700');

    // next job unlocked
    rr(ctx, x + 24, y + 300, 444, 56, 7);
    ctx.fillStyle = '#edf2e2';
    ctx.fill();
    ctx.strokeStyle = '#b9cf9e';
    ctx.lineWidth = 1.4;
    ctx.stroke();
    text(ctx, r.next ? 'NEXT JOB UNLOCKED' : 'THE SEASONS ARE YOURS', x + 34, y + 316, 7.2, P.leafDark, SANS, 'left', '700');
    text(ctx, r.next ? r.next.name : 'Seed Swap complete', x + 34, y + 334, 12.5, P.ink, SERIF, 'left', '700');
    text(ctx, r.next ? 'Season ' + (r.next.season + 1) + ' · ' + C.seasons[r.next.season].name + ' · target ' + r.next.goal.amount + ' ' + r.next.unit : 'All 14 jobs cleared.', x + 34, y + 348, 7.2, P.inkSoft, SANS, 'left', '400');

    // try history
    text(ctx, 'RECENT TRIES', x + 24, y + 380, 8, P.inkSoft, SANS, 'left', '700');
    var hist = state.tries.slice(0, 3);
    if (!hist.length) hist = [{ job: r.job.name, stars: r.stars, score: r.breakdown.total, day: r.day, season: r.season }];
    for (var t = 0; t < hist.length; t++) {
      var hy = y + 390 + t * 24;
      text(ctx, hist[t].job, x + 24, hy + 11, 7.8, P.ink, SANS, 'left', '700');
      text(ctx, 'S' + (hist[t].season + 1) + ' d' + hist[t].day, x + 200, hy + 11, 6.8, P.inkSoft, SANS, 'left', '400');
      text(ctx, '★'.repeat(hist[t].stars) + '☆'.repeat(3 - hist[t].stars), x + 258, hy + 11, 7.8, P.mustard, SANS, 'left', '400');
      text(ctx, hist[t].score + ' pts', x + 350, hy + 11, 7.8, P.ink, SANS, 'right', '700');
      ctx.fillStyle = '#e7dcc4';
      ctx.fillRect(x + 24, hy + 19, 444, 1);
    }

    // the eight fairs of the year, two per season
    drawFairStrip(ctx, x + 24, y + 500, 444, state);

    // replay inset
    drawReplay(ctx, x + 492, y + 88, 412, 196, state, r);

    // fair results with a stall
    drawFairCard(ctx, x + 492, y + 296, 412, 196, state);

    // the market day, tucked between the fair card and CONTINUE
    var mk = state.market || { served: 0, takings: 0, bestseller: null };
    rr(ctx, x + 492, y + 498, 412, 48, 8);
    ctx.fillStyle = '#fbf2da';
    ctx.fill();
    ctx.strokeStyle = '#e0c98d';
    ctx.lineWidth = 1.4;
    ctx.stroke();
    text(ctx, 'MARKET DAY · ' + C.seasons[state.season].name.toUpperCase() + ' d' + state.day, x + 506, y + 511, 7, P.rust, SANS, 'left', '700');
    text(ctx, 'coins in the tin', x + 890, y + 511, 6.4, P.inkSoft, SANS, 'right', '400');
    text(ctx, mk.served + ' customers served · +' + mk.takings + ' c', x + 506, y + 528, 12.5, P.ink, SERIF, 'left', '700');
    text(ctx, 'Best seller: ' + (mk.bestseller || 'Tomato Soup'), x + 506, y + 541, 7.6, P.leafDark, SANS, 'left', '700');

    // continue
    rr(ctx, x + 492, y + h - 68, 412, 40, 8);
    ctx.fillStyle = P.mustard;
    ctx.fill();
    text(ctx, 'CONTINUE  [Enter]', x + 698, y + h - 43, 11, P.ink, SANS, 'center', '700');
    state.zones = state.zones || {};
    state.zones['result-continue'] = { x: x + 492, y: y + h - 68, w: 412, h: 40 };
  }

  function drawFairStrip(ctx, x, y, w, state) {
    text(ctx, 'THE EIGHT FAIRS OF THE YEAR', x, y, 8, P.inkSoft, SANS, 'left', '700');
    var now = absDay(state);
    for (var i = 0; i < C.fairs.length; i++) {
      var f = C.fairs[i];
      var cx = x + (i % 4) * 112;
      var cy = y + 10 + Math.floor(i / 4) * 50;
      var abs = campaign.fairAbsDay(f);
      var past = abs < now;
      var isNext = campaign.nextFair(state) === f;
      rr(ctx, cx, cy, 106, 44, 6);
      ctx.fillStyle = past ? '#edf2e2' : isNext ? '#fdf0cd' : '#f7f0df';
      ctx.fill();
      ctx.strokeStyle = isNext ? P.mustard : past ? '#b9cf9e' : '#e2d3b7';
      ctx.lineWidth = isNext ? 1.8 : 1;
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(cx + 9, cy + 11, 3.4, 0, Math.PI * 2);
      ctx.fillStyle = C.seasons[f.season].accent;
      ctx.fill();
      textFit(ctx, f.name, cx + 16, cy + 14, 6.8, 84, P.ink, 'left', '700');
      text(ctx, C.seasons[f.season].name + ' · day ' + abs, cx + 7, cy + 27, 5.8, P.inkSoft, SANS, 'left', '400');
      text(ctx, past ? 'attended' : isNext ? 'next up' : 'ahead', cx + 7, cy + 38, 5.8, past ? P.leafDark : isNext ? P.rust : P.inkSoft, SANS, 'left', '700');
    }
  }

  function drawFairCard(ctx, x, y, w, h, state) {
    var fairs = state.fairs && state.fairs.results ? state.fairs.results : [];
    rr(ctx, x, y, w, h, 8);
    ctx.fillStyle = '#f7f0df';
    ctx.fill();
    ctx.strokeStyle = '#dccbaa';
    ctx.lineWidth = 1.2;
    ctx.stroke();
    text(ctx, 'SEASON FAIRS', x + 14, y + 18, 8.5, P.inkSoft, SANS, 'left', '700');
    var attended = C.fairs.filter(function (f) { return campaign.fairAbsDay(f) < absDay(state); }).length;
    var ribbons = state.fairs && state.fairs.ribbons ? state.fairs.ribbons : 0;
    text(ctx, attended + ' OF 8 ATTENDED · ' + ribbons + ' RIBBONS', x + w - 14, y + 18, 6.4, P.inkSoft, SANS, 'right', '700');
    var fair = fairs.length ? fairs[0] : null;
    drawStall(ctx, x + 12, y + 26, 128, 94, fair);
    if (!fairs.length) {
      text(ctx, 'No fair yet this season.', x + 152, y + 50, 8, P.inkSoft, SANS, 'left', '400');
      return;
    }
    for (var i = 0; i < Math.min(3, fairs.length); i++) {
      var f = fairs[i];
      var ry = y + 34 + i * 38;
      var def = crops.get(f.crop);
      textFit(ctx, f.name + ' · day ' + campaign.fairAbsDay({ season: f.season, day: f.day }), x + 152, ry + 10, 7.4, 250, P.ink, 'left', '700');
      ctx.beginPath();
      ctx.arc(x + 160, ry + 22, 6, 0, Math.PI * 2);
      ctx.fillStyle = def ? def.color : P.mustard;
      ctx.fill();
      text(ctx, ['', '1st', '2nd', '3rd'][f.place] + ' · ' + (def ? def.name : 'crop') + ' ' + f.kg.toFixed(1) + ' kg', x + 170, ry + 25, 6.8, P.inkSoft, SANS, 'left', '400');
      text(ctx, f.prize, x + w - 14, ry + 18, 7, P.leafDark, SANS, 'right', '700');
      ctx.fillStyle = '#e7dcc4';
      ctx.fillRect(x + 152, ry + 31, w - 166, 1);
    }
  }

  function drawReplay(ctx, x, y, w, h, state, result) {
    var r = result || { replay: { crop: 'pumpkin', kg: 9.8 } };
    rr(ctx, x, y, w, h, 8);
    ctx.fillStyle = '#2a1d13';
    ctx.fill();
    ctx.strokeStyle = '#8a6444';
    ctx.lineWidth = 2;
    ctx.stroke();
    text(ctx, 'HARVEST REPLAY ×0.5', x + 12, y + 18, 8, '#f3e6c8', SANS, 'left', '700');
    // a small frame of the bed at the moment the crop came free
    rr(ctx, x + 12, y + 26, w - 24, h - 66, 5);
    ctx.fillStyle = '#c9dab4';
    ctx.fill();
    ctx.save();
    ctx.beginPath();
    rr(ctx, x + 12, y + 26, w - 24, h - 66, 5);
    ctx.clip();
    ctx.fillStyle = '#b7cc9c';
    ctx.fillRect(x + 12, y + 26, w - 24, 44);
    ctx.fillStyle = '#6b4a32';
    ctx.fillRect(x + 12, y + h - 92, w - 24, 30);
    var pc = r.replay.crop || 'pumpkin';
    crops.drawCrop(ctx, pc, x + w / 2, y + h - 62, 86, 1, { sway: 0 });
    ctx.fillStyle = '#c9a97c';
    rr(ctx, x + w / 2 - 72, y + h - 92, 44, 15, 8);
    ctx.fill();
    rr(ctx, x + w / 2 + 28, y + h - 92, 44, 15, 8);
    ctx.fill();
    ctx.strokeStyle = '#8a6444';
    ctx.lineWidth = 2;
    for (var hh = 0; hh < 3; hh++) {
      ctx.beginPath();
      ctx.moveTo(x + w / 2 - 64 + hh * 9, y + h - 90);
      ctx.lineTo(x + w / 2 - 60 + hh * 9, y + h - 81);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(x + w / 2 + 34 + hh * 9, y + h - 90);
      ctx.lineTo(x + w / 2 + 38 + hh * 9, y + h - 81);
      ctx.stroke();
    }
    text(ctx, 'the giant comes free', x + 18, y + 44, 7.4, '#3e6634', SANS, 'left', '700');
    ctx.restore();
    ctx.strokeStyle = 'rgba(42,29,19,0.6)';
    ctx.lineWidth = 2;
    ctx.strokeRect(x + 12, y + 26, w - 24, h - 66);
    // scrubber
    var sx = x + 14, sw = w - 46, sy = y + h - 28;
    ctx.fillStyle = '#5b412c';
    ctx.fillRect(sx, sy, sw, 3);
    ctx.fillStyle = P.mustard;
    ctx.fillRect(sx, sy, sw * 0.62, 3);
    ctx.beginPath();
    ctx.arc(sx + sw * 0.62, sy + 1.5, 5, 0, Math.PI * 2);
    ctx.fillStyle = P.mustard;
    ctx.fill();
    text(ctx, '0:00', sx, sy + 14, 6.5, '#c9b79a', SANS, 'left', '400');
    text(ctx, '0:03', sx + sw, sy + 14, 6.5, '#c9b79a', SANS, 'right', '400');
    text(ctx, (r.replay.kg || 9.8).toFixed(1) + ' kg lifted', x + w - 14, y + 44, 7, '#3e6634', SANS, 'right', '700');
  }

  function drawShop(ctx, state) {
    dim(ctx);
    var x = 158, y = 82, w = 964, h = 556;
    card(ctx, x, y, w, h, P.paper, '#c9a86f');
    text(ctx, 'ALLOTMENT SHOP', x + 24, y + 36, 22, P.ink, SERIF, 'left', '700');
    text(ctx, 'BUILD ONCE · EVERY UPGRADE STAYS', x + 24, y + 52, 8, P.inkSoft, SANS, 'left', '700');
    text(ctx, state.coins + ' coins', x + w - 24, y + 36, 16, P.mustard, SANS, 'right', '700');
    text(ctx, '[S] or click outside to close', x + w - 24, y + 52, 7, P.inkSoft, SANS, 'right', '400');

    for (var i = 0; i < C.upgrades.length; i++) {
      var up = C.upgrades[i];
      var col = i % 2, row = Math.floor(i / 2);
      var ux = x + 24 + col * 462, uy = y + 74 + row * 108;
      var owned = state.upgrades.indexOf(up.id) >= 0;
      rr(ctx, ux, uy, 446, 96, 8);
      ctx.fillStyle = owned ? '#edf2e2' : '#f7f0df';
      ctx.fill();
      ctx.strokeStyle = owned ? '#b9cf9e' : '#dccbaa';
      ctx.lineWidth = 1.2;
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(ux + 30, uy + 30, 18, 0, Math.PI * 2);
      ctx.fillStyle = owned ? P.leaf : '#e9dcc1';
      ctx.fill();
      text(ctx, owned ? '✓' : String(up.cost), ux + 30, uy + 35, owned ? 15 : 10, owned ? '#fff' : P.ink, SANS, 'center', '700');
      text(ctx, up.name, ux + 58, uy + 28, 13, P.ink, SERIF, 'left', '700');
      text(ctx, up.effect, ux + 58, uy + 44, 8, P.leafDark, SANS, 'left', '700');
      wrap(ctx, up.blurb, ux + 58, uy + 60, 280, 12, 2, 8, P.inkSoft);
      if (!owned) {
        rr(ctx, ux + 352, uy + 30, 76, 34, 8);
        ctx.fillStyle = state.coins >= up.cost ? P.mustard : '#d9c9ab';
        ctx.fill();
        text(ctx, 'BUY', ux + 390, uy + 52, 10, P.ink, SANS, 'center', '700');
        state.zones = state.zones || {};
        state.zones['buy-' + up.id] = { x: ux + 352, y: uy + 30, w: 76, h: 34 };
      } else {
        text(ctx, 'BUILT', ux + 390, uy + 52, 9, P.leaf, SANS, 'center', '700');
      }
    }
  }

  function drawLayouts(ctx, state) {
    dim(ctx);
    var x = 300, y = 138, w = 680, h = 444;
    card(ctx, x, y, w, h, P.paper, '#c9a86f');
    text(ctx, 'SAVED LAYOUTS', x + 24, y + 34, 20, P.ink, SERIF, 'left', '700');
    text(ctx, 'LOAD A PLANNED 12-BED SET INTO EMPTY BEDS', x + 24, y + 50, 8, P.inkSoft, SANS, 'left', '700');
    text(ctx, '[L] to close', x + w - 24, y + 34, 7, P.inkSoft, SANS, 'right', '400');
    for (var i = 0; i < C.layouts.length; i++) {
      var lay = C.layouts[i];
      var ly = y + 70 + i * 108;
      rr(ctx, x + 24, ly, w - 48, 92, 8);
      ctx.fillStyle = '#f7f0df';
      ctx.fill();
      ctx.strokeStyle = '#dccbaa';
      ctx.lineWidth = 1.2;
      ctx.stroke();
      text(ctx, lay.name, x + 40, ly + 20, 13, P.ink, SERIF, 'left', '700');
      text(ctx, i === 0 ? 'quick spring successions across twelve beds' : i === 1 ? 'the high-value bed plan' : 'flowers and herbs for the bees', x + 40, ly + 33, 7, P.inkSoft, SANS, 'left', '400');
      for (var b = 0; b < 12; b++) {
        var def = crops.get(lay.beds[b]);
        var bx = x + 40 + (b % 6) * 84;
        var by = ly + 40 + Math.floor(b / 6) * 24;
        rr(ctx, bx, by, 78, 20, 4);
        ctx.fillStyle = '#efe4ca';
        ctx.fill();
        ctx.beginPath();
        ctx.arc(bx + 9, by + 10, 5, 0, Math.PI * 2);
        ctx.fillStyle = def.color;
        ctx.fill();
        textFit(ctx, def.name, bx + 17, by + 13, 6.2, 58, P.ink, 'left', '700');
      }
      rr(ctx, x + w - 130, ly + 28, 90, 36, 8);
      ctx.fillStyle = P.mustard;
      ctx.fill();
      text(ctx, 'LOAD', x + w - 85, ly + 51, 10, P.ink, SANS, 'center', '700');
      state.zones = state.zones || {};
      state.zones['layout-' + i] = { x: x + w - 130, y: ly + 28, w: 90, h: 36 };
    }
  }

  // The diary always follows the crop the active job asks for: if the bed the
  // player last opened grows something else, fall back to the bed the job names.
  function diaryBedOf(state) {
    var chosen = state.beds[state.diaryBed] || state.beds[0];
    var job = C.jobs[campaign.currentIndex(state)];
    var want = job && job.goal && job.goal.kind === 'crop' ? job.goal.crop : null;
    if (!want || chosen.crop === want) return chosen;
    var match = state.beds.filter(function (b) { return b.crop === want; })[0];
    return match || chosen;
  }

  function stageBands(days) {
    var fracs = [0, 0.12, 0.3, 0.62, 0.86, 1];
    var edges = fracs.map(function (f) { return Math.round(days * f); });
    for (var i = 1; i < edges.length; i++) {
      if (edges[i] <= edges[i - 1]) edges[i] = edges[i - 1] + 1;
    }
    var out = [];
    for (var b = 0; b < 5; b++) {
      var from = edges[b], to = edges[b + 1];
      out.push({
        p: crops.marks[b],
        key: crops.order[b],
        day: from === to ? 'Day ' + to : 'Day ' + from + '–' + to,
        span: to - from
      });
    }
    return out;
  }

  function drawGrowthDiary(ctx, state) {
    var g = L.garden;
    dim(ctx);
    var x = g.x + 10, y = 100, w = g.w - 20, h = 520;
    card(ctx, x, y, w, h, P.paper, '#c9a86f');
    var bed = diaryBedOf(state);
    var def = crops.get(bed.crop || 'tomato');
    text(ctx, 'GROWTH DIARY · ' + def.name.toUpperCase(), x + 20, y + 30, 18, P.ink, SERIF, 'left', '700');
    text(ctx, 'BED ' + (bed.index + 1) + ' · ' + Math.round(bed.growth) + '% · ' + crops.stageName(bed.growth / 100).toUpperCase(), x + 20, y + 46, 8, P.inkSoft, SANS, 'left', '700');
    text(ctx, '24 CROPS × 5 STAGES', x + w - 20, y + 30, 8, P.leafDark, SANS, 'right', '700');
    text(ctx, 'growth ×' + state.weather[0].growth.toFixed(2) + ' today · [G] to close', x + w - 20, y + 44, 7, P.inkSoft, SANS, 'right', '400');

    var stages = stageBands(def.days);
    var active = crops.stageIndex(bed.growth / 100);
    for (var i = 0; i < 5; i++) {
      var sx = x + 20 + i * 120;
      var sy = y + 66;
      rr(ctx, sx, sy, 112, 292, 8);
      ctx.fillStyle = i === active ? '#fdf0cd' : '#f7f0df';
      ctx.fill();
      ctx.strokeStyle = i === active ? P.mustard : '#e2d3b7';
      ctx.lineWidth = i === active ? 2.4 : 1.2;
      ctx.stroke();
      text(ctx, stages[i].key.toUpperCase(), sx + 10, sy + 18, 7.4, P.inkSoft, SANS, 'left', '700');
      ctx.save();
      ctx.beginPath();
      rr(ctx, sx + 6, sy + 24, 100, 218, 5);
      ctx.clip();
      ctx.fillStyle = '#6b4a32';
      ctx.fillRect(sx + 6, sy + 222, 100, 20);
      crops.drawCrop(ctx, def.id, sx + 56, sy + 222, 158, stages[i].p, { sway: 0 });
      ctx.restore();
      text(ctx, stages[i].day, sx + 56, sy + 264, 8.4, P.ink, SANS, 'center', '700');
      text(ctx, stages[i].span + (stages[i].span === 1 ? ' day' : ' days'), sx + 56, sy + 278, 7, P.inkSoft, SANS, 'center', '400');
    }

    // timeline
    var tx = x + 30, tw = w - 60, ty = y + 380;
    bar(ctx, tx, ty, tw, 8, bed.growth / 100, P.leaf);
    for (var m = 0; m < 5; m++) {
      var mx = tx + tw * crops.marks[m];
      ctx.beginPath();
      ctx.arc(mx, ty + 4, 5, 0, Math.PI * 2);
      ctx.fillStyle = '#fff';
      ctx.fill();
      ctx.strokeStyle = P.leaf;
      ctx.lineWidth = 2;
      ctx.stroke();
      text(ctx, crops.order[m].toUpperCase(), m === 0 ? tx : mx, ty + 24, 6.4, P.inkSoft, SANS, m === 0 ? 'left' : 'center', '700');
    }
    text(ctx, 'WATER ' + Math.round(bed.water) + '%', x + 30, y + 434, 10, P.water, SANS, 'left', '700');
    text(ctx, 'SOIL ' + Math.round(bed.soil) + '%', x + 150, y + 434, 10, P.soilLight, SANS, 'left', '700');
    text(ctx, 'NUTRIENT ' + Math.round(bed.nutrient) + '%', x + 260, y + 434, 10, P.leaf, SANS, 'left', '700');
    text(ctx, 'FORECAST ' + crops.yieldForecast(bed, state.season, state.upgrades, state.weather[0].growth).toFixed(1) + ' kg', x + 420, y + 434, 10, P.leafDark, SANS, 'left', '700');
    text(ctx, 'CARRIED water ' + (state.carry ? state.carry.water : 0) + ' L · soil ' + (state.carry ? state.carry.soil : 0) + '%', x + 30, y + 458, 8.4, P.inkSoft, SANS, 'left', '700');
    wrap(ctx, 'Each crop keeps its own clock: radish pays in four days, tomato in ten, pumpkin in fourteen. Water and soil carry into tomorrow and into the next season.', x + 30, y + 480, w - 60, 11, 2, 8, P.inkSoft);
  }

  function drawToast(ctx, state) {
    if (!state.toast || state.toast.age > 2.6) return;
    var a = Math.min(1, state.toast.age * 4, (2.6 - state.toast.age) * 2);
    ctx.save();
    ctx.globalAlpha = Math.max(0, a);
    ctx.font = '700 10px ' + SANS;
    var tw = Math.min(L.garden.w - 24, ctx.measureText(state.toast.text).width + 36);
    var cx = L.garden.x + L.garden.w / 2;
    var ty = L.garden.y + 2;
    rr(ctx, cx - tw / 2, ty, tw, 19, 9);
    ctx.fillStyle = '#3f2c1f';
    ctx.fill();
    textFit(ctx, state.toast.text, cx, ty + 13, 8.6, tw - 24, '#f6eedd', 'center', '700');
    ctx.restore();
  }

  function draw(ctx, state) {
    ctx.clearRect(0, 0, 1280, 720);
    state.zones = {};
    drawHUD(ctx, state);
    drawBanner(ctx, state);
    drawMap(ctx, state);
    drawGarden(ctx, state);
    drawWeatherStrip(ctx, state);
    drawCalendar(ctx, state);
    drawPlannerLine(ctx, state);
    drawMarket(ctx, state);
    drawSeeds(ctx, state);
    drawHarvest(ctx, state);
    drawTelemetry(ctx, state);
    drawToolbar(ctx, state);
    drawToast(ctx, state);
    if (state.screen === 'shop') drawShop(ctx, state);
    else if (state.screen === 'layouts') drawLayouts(ctx, state);
    else if (state.screen === 'growth') drawGrowthDiary(ctx, state);
    else if (state.result) drawResult(ctx, state);
    else drawCursor(ctx, state);
  }

  root.SG = root.SG || {};
  root.SG.render = { draw: draw, palette: P, layout: L, star: star };
})(window);
