/* random.js — one small seeded generator, so the campaign, the weather and the
   staged screenshots are the same on every run. */
(function (root) {
  'use strict';

  function makeRandom(seed) {
    let a = seed >>> 0;
    return function next() {
      a += 0x6d2b79f5;
      let t = a;
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  function pick(rand, list) {
    return list[Math.floor(rand() * list.length) % list.length];
  }

  function range(rand, lo, hi) {
    return lo + rand() * (hi - lo);
  }

  root.SG = root.SG || {};
  root.SG.random = { makeRandom, pick, range };
})(window);
