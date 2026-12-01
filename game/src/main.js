/* main.js — boots the page: builds one run, binds the tools, and paints the
   1280×720 dashboard every frame. ?shot=cover|play|growth|end opens a staged
   scene for the screenshots instead of a fresh run. */
(function (root) {
  'use strict';

  var canvas = document.getElementById('garden');
  var ctx = canvas.getContext('2d');
  var state = root.SG.game.createState(7);
  var actions = root.SG.game.makeActions(function () { return state; });
  var shot = null;
  try { shot = new URLSearchParams(root.location.search).get('shot'); } catch (e) { shot = null; }

  if (shot) root.SG.shots.apply(state, shot);
  root.SG.state = state;
  root.SG.actions = actions;

  root.SG.input.bind(canvas, state, actions);

  var last = 0;
  function frame(now) {
    var dt = last ? Math.min(0.05, (now - last) / 1000) : 0.016;
    last = now;
    if (!state.freeze) actions.tick(dt);
    root.SG.render.draw(ctx, state);
    root.requestAnimationFrame(frame);
  }

  function fit() {
    var frameEl = document.getElementById('frame');
    if (!frameEl) return;
    var scale = Math.min(root.innerWidth / 1280, root.innerHeight / 720, 1);
    frameEl.style.transform = 'scale(' + scale + ')';
    frameEl.style.transformOrigin = 'center center';
  }
  root.addEventListener('resize', fit);
  fit();

  document.title = shot ? 'Sungrove — ' + shot : 'Sungrove — a hillside community garden';
  root.SG.render.draw(ctx, state);
  root.requestAnimationFrame(frame);
})(window);
