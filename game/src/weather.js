/* weather.js — a three-day strip for the hillside: sun, cloud, rain, heat or
   frost, each with a temperature and what it does to water and growth. */
(function (root) {
  'use strict';

  var C = root.SG.config;

  var baseTemp = [
    { high: 13, low: 5 },
    { high: 24, low: 14 },
    { high: 16, low: 8 },
    { high: 7, low: 0 }
  ];

  function makeDay(season, kind, dayIndex) {
    var w = C.weatherKinds[kind];
    var t = baseTemp[season];
    var drift = ((dayIndex * 7 + season * 3) % 5) - 2;
    return {
      kind: kind,
      label: w.label,
      icon: w.icon,
      evap: w.evap,
      growth: w.growth,
      rain: w.rain || 0,
      tank: w.tank || 0,
      pest: w.pest || 0,
      high: t.high + drift + (kind === 'heat' ? 5 : kind === 'frost' ? -4 : 0),
      low: t.low + drift + (kind === 'frost' ? -3 : 0)
    };
  }

  function forecastFor(season, day, rand) {
    var pool = C.seasonWeather[season];
    var list = [];
    for (var i = 0; i < 3; i++) {
      var kind;
      if (i === 0 && day === 1) kind = pool[0];
      else kind = pool[Math.floor(rand() * pool.length) % pool.length];
      list.push(makeDay(season, kind, day + i));
    }
    return list;
  }

  function nextDay(season, day, rand) {
    var pool = C.seasonWeather[season];
    var kind = pool[Math.floor(rand() * pool.length) % pool.length];
    return makeDay(season, kind, day);
  }

  function iconPath(ctx, icon, x, y, s, color) {
    ctx.save();
    ctx.strokeStyle = color;
    ctx.fillStyle = color;
    ctx.lineWidth = 2;
    if (icon === 'sun') {
      ctx.beginPath(); ctx.arc(x, y, s * 0.3, 0, Math.PI * 2); ctx.fill();
      for (var i = 0; i < 8; i++) {
        var a = (i / 8) * Math.PI * 2;
        ctx.beginPath();
        ctx.moveTo(x + Math.cos(a) * s * 0.42, y + Math.sin(a) * s * 0.42);
        ctx.lineTo(x + Math.cos(a) * s * 0.55, y + Math.sin(a) * s * 0.55);
        ctx.stroke();
      }
    } else if (icon === 'cloud' || icon === 'rain') {
      ctx.beginPath();
      ctx.arc(x - s * 0.18, y, s * 0.2, 0, Math.PI * 2);
      ctx.arc(x + s * 0.12, y - s * 0.06, s * 0.26, 0, Math.PI * 2);
      ctx.arc(x + s * 0.32, y + s * 0.04, s * 0.16, 0, Math.PI * 2);
      ctx.fill();
      if (icon === 'rain') {
        ctx.strokeStyle = '#5c9db3';
        for (var r = 0; r < 3; r++) {
          ctx.beginPath();
          ctx.moveTo(x - s * 0.2 + r * s * 0.2, y + s * 0.28);
          ctx.lineTo(x - s * 0.26 + r * s * 0.2, y + s * 0.48);
          ctx.stroke();
        }
      }
    } else if (icon === 'heat') {
      ctx.beginPath(); ctx.arc(x, y, s * 0.26, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = '#c4553b';
      for (var h = 0; h < 3; h++) {
        ctx.beginPath();
        ctx.moveTo(x - s * 0.3, y + s * 0.36 + h * 3);
        ctx.quadraticCurveTo(x - s * 0.1, y + s * 0.26 + h * 3, x + s * 0.1, y + s * 0.36 + h * 3);
        ctx.stroke();
      }
    } else if (icon === 'frost') {
      ctx.strokeStyle = '#6f857f';
      for (var f = 0; f < 3; f++) {
        var fa = (f / 3) * Math.PI;
        ctx.beginPath();
        ctx.moveTo(x - Math.cos(fa) * s * 0.42, y - Math.sin(fa) * s * 0.42);
        ctx.lineTo(x + Math.cos(fa) * s * 0.42, y + Math.sin(fa) * s * 0.42);
        ctx.stroke();
      }
    }
    ctx.restore();
  }

  root.SG = root.SG || {};
  root.SG.weather = { forecastFor: forecastFor, nextDay: nextDay, makeDay: makeDay, iconPath: iconPath };
})(window);
