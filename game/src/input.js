/* input.js — mouse and keyboard. Picks a tool from the bar, then applies it to
   the bed under the pointer; keys 1–5 choose tools, Enter closes the day,
   S/L/G open the shop, layouts and growth diary, Escape closes a panel. */
(function (root) {
  'use strict';

  var C = root.SG.config;

  function bind(canvas, state, actions) {
    function point(ev) {
      var rect = canvas.getBoundingClientRect();
      return {
        x: (ev.clientX - rect.left) * (1280 / rect.width),
        y: (ev.clientY - rect.top) * (720 / rect.height)
      };
    }

    function inside(z, p) {
      return z && p.x >= z.x && p.x <= z.x + z.w && p.y >= z.y && p.y <= z.y + z.h;
    }

    function onMove(ev) {
      var p = point(ev);
      state.mouse = p;
      var hoverBed = -1;
      (state.bedRects || []).forEach(function (b, i) {
        if (inside(b, p)) hoverBed = i;
      });
      state.ui.hoverBed = hoverBed;
      state.ui.hoverZone = null;
      var zones = state.zones || {};
      Object.keys(zones).forEach(function (key) {
        if (inside(zones[key], p)) state.ui.hoverZone = key;
      });
      if (hoverBed < 0 && p.y < 646) {
        if (p.x >= 8 && p.x <= 232) state.ui.hoverZone = 'map';
      }
    }

    function toolbarHit(p) {
      if (p.y < 654 || p.y > 706) return null;
      for (var i = 0; i < C.tools.length; i++) {
        var x = 8 + i * 144;
        if (p.x >= x && p.x <= x + 136) return { kind: 'tool', id: C.tools[i].id };
      }
      if (p.x >= 736 && p.x <= 894) return { kind: 'end' };
      if (p.x >= 904 && p.x <= 986) return { kind: 'shop' };
      if (p.x >= 994 && p.x <= 1090) return { kind: 'layouts' };
      if (p.x >= 1098 && p.x <= 1190) return { kind: 'growth' };
      return null;
    }

    function onClick(ev) {
      var p = point(ev);
      state.mouse = p;
      if (state.result) {
        actions.dismissResult();
        return;
      }
      if (state.screen === 'shop' || state.screen === 'layouts' || state.screen === 'growth') {
        if (p.y >= 646) { actions.closeScreen(); return; }
        var zones = state.zones || {};
        var hitZone = null;
        Object.keys(zones).forEach(function (key) {
          if (inside(zones[key], p)) hitZone = key;
        });
        if (hitZone) {
          if (hitZone.indexOf('buy-') === 0) actions.buyUpgrade(hitZone.slice(4));
          else if (hitZone.indexOf('layout-') === 0) actions.loadLayout(Number(hitZone.slice(7)));
          else actions.setTool(hitZone);
          return;
        }
        if (p.x < 200 || p.x > 1080 || p.y < 60 || p.y > 650) actions.closeScreen();
        return;
      }

      var tb = toolbarHit(p);
      if (tb) {
        if (tb.kind === 'tool') actions.selectTool(tb.id);
        else if (tb.kind === 'end') actions.endDay();
        else if (tb.kind === 'shop') actions.openScreen('shop');
        else if (tb.kind === 'layouts') actions.openScreen('layouts');
        else if (tb.kind === 'growth') actions.openScreen('growth');
        return;
      }

      var zones = state.zones || {};
      if (inside(zones['seed-order'], p)) { actions.orderSeeds(); return; }
      if (inside(zones.spray, p)) { actions.sprayFirstPest(); return; }
      if (inside(zones['result-continue'], p)) { actions.dismissResult(); return; }

      var serveHit = null;
      Object.keys(zones).forEach(function (key) {
        if (key.indexOf('serve-') === 0 && inside(zones[key], p)) serveHit = key.slice(6);
      });
      if (serveHit) { actions.serveCustomer(serveHit); return; }

      var seedHit = null;
      Object.keys(zones).forEach(function (key) {
        if (key.indexOf('seed-') === 0 && inside(zones[key], p)) seedHit = key.slice(5);
      });
      if (seedHit) { actions.selectSeed(seedHit); return; }

      var bedHit = -1;
      (state.bedRects || []).forEach(function (b, i) {
        if (inside(b, p)) bedHit = i;
      });
      if (bedHit >= 0) { actions.useToolOnBed(bedHit); return; }

      if (p.x >= 8 && p.x <= 232 && p.y >= 82 && p.y <= 640) actions.inspectMap();
    }

    function onKey(ev) {
      if (ev.key === 'Enter') {
        ev.preventDefault();
        if (state.result) actions.dismissResult();
        else if (state.screen !== 'game') actions.closeScreen();
        else actions.endDay();
        return;
      }
      if (ev.key === 'Escape') { actions.closeScreen(); return; }
      var k = ev.key.toLowerCase();
      if (k >= '1' && k <= '5') {
        actions.selectTool(C.tools[Number(k) - 1].id);
      } else if (k === 's') actions.openScreen('shop');
      else if (k === 'l') actions.openScreen('layouts');
      else if (k === 'g') actions.openScreen('growth');
    }

    canvas.addEventListener('mousemove', onMove);
    canvas.addEventListener('mousedown', onClick);
    window.addEventListener('keydown', onKey);
  }

  root.SG = root.SG || {};
  root.SG.input = { bind: bind };
})(window);
