/* market.js — the Saturday market at the top of the lane. Five named customers
   come for a set weight of one crop; serving an order out of the harvest basket
   pays its price in coins and adds it to the day's takings. One job: the market. */
(function (root) {
  'use strict';

  var crops = root.SG.crops;

  // The five regulars of the lane. Each order is a weight of one crop and a
  // price in coins; the four big orders and the porter's small bundle add up to
  // 68 c, which is what a full market day is worth.
  var REGULARS = [
    { id: 'mira', name: 'Mira the Baker', crop: 'tomato', kg: 2, price: 18, dish: 'Tomato Soup' },
    { id: 'tomas', name: 'Old Tomas', crop: 'basil', kg: 1, price: 12, dish: 'Basil Bunch' },
    { id: 'lia', name: 'Lia the Teacher', crop: 'lettuce', kg: 3, price: 15, dish: 'Lunch Leaves' },
    { id: 'rani', name: 'Chef Rani', crop: 'courgette', kg: 2, price: 16, dish: 'Courgette Fritters' },
    { id: 'pip', name: 'Pip the Porter', crop: 'chive', kg: 1, price: 7, dish: 'Chive Bundle' }
  ];

  // The queue turns with the calendar so no two mornings open the same way, but
  // every day brings all five regulars and the same 68 c of orders.
  function orderOfDay(season, day) {
    var shift = (season * 3 + day) % REGULARS.length;
    var list = [];
    for (var i = 0; i < REGULARS.length; i++) {
      var def = REGULARS[(i + shift) % REGULARS.length];
      list.push({
        id: def.id,
        name: def.name,
        crop: def.crop,
        cropName: crops.get(def.crop).name,
        kg: def.kg,
        price: def.price,
        dish: def.dish,
        status: 'waiting',
        paid: 0
      });
    }
    return list;
  }

  function create(season, day) {
    return {
      season: season,
      day: day,
      customers: orderOfDay(season, day),
      served: 0,
      takings: 0,
      bestseller: null,
      topPrice: 0
    };
  }

  function roll(state) { return create(state.season, state.day); }

  function customerOf(market, id) {
    for (var i = 0; i < market.customers.length; i++) {
      if (market.customers[i].id === id) return market.customers[i];
    }
    return null;
  }

  function stock(state, customer) {
    return state.harvested[customer.crop] || 0;
  }

  function canServe(state, customer) {
    return !!customer && customer.status !== 'served' && stock(state, customer) >= customer.kg;
  }

  // Booking an order on the ledger: the customer is served, the takings rise and
  // the day's best seller is the dish of the highest-paying order so far.
  function mark(market, id) {
    var c = customerOf(market, id);
    if (!c || c.status === 'served') return null;
    c.status = 'served';
    c.paid = c.price;
    market.served += 1;
    market.takings += c.price;
    if (c.price > market.topPrice) {
      market.topPrice = c.price;
      market.bestseller = c.dish;
    }
    return c;
  }

  // Serve from the basket: the kilos leave the harvest inventory, the coins
  // arrive, and the current job's "earn" goal counts the money.
  function serve(state, id) {
    var c = customerOf(state.market, id);
    if (!c) return { ok: false, msg: 'That customer has already gone home.' };
    if (c.status === 'served') return { ok: false, msg: c.name + ' has been served already.' };
    var have = stock(state, c);
    if (have < c.kg) {
      return { ok: false, msg: c.name + ' needs ' + c.kg + ' kg ' + c.cropName + ' — the basket holds ' + have.toFixed(1) + ' kg.' };
    }
    state.harvested[c.crop] = Math.round((have - c.kg) * 10) / 10;
    if (state.harvested[c.crop] <= 0) delete state.harvested[c.crop];
    mark(state.market, id);
    state.coins += c.price;
    state.jobStats.earned += c.price;
    return { ok: true, msg: c.name + ' served ' + c.kg + ' kg ' + c.cropName + ' — +' + c.price + ' c in the tin.' };
  }

  function waitingIn(market) {
    return market.customers.filter(function (c) { return c.status !== 'served'; });
  }

  // What a crop in the basket is worth on the stall: kilos × the crop's price.
  function coinValue(cropId, kg) {
    var def = crops.get(cropId);
    return def ? Math.round(def.price * kg) : 0;
  }

  root.SG = root.SG || {};
  root.SG.market = {
    create: create,
    roll: roll,
    serve: serve,
    mark: mark,
    customerOf: customerOf,
    waitingIn: waitingIn,
    canServe: canServe,
    coinValue: coinValue,
    REGULARS: REGULARS
  };
})(window);
