/* config.js — the numbers and names of Sungrove: palette, seasons, crops, jobs,
   upgrades, saved layouts and the tools on the bar. No behaviour lives here. */
(function (root) {
  'use strict';

  var palette = {
    ink: '#33261c',
    inkSoft: '#5b4838',
    cream: '#f6eedd',
    creamDeep: '#eadfc8',
    paper: '#fffaf0',
    soil: '#6b4a32',
    soilDark: '#4a3222',
    soilLight: '#8a6444',
    leaf: '#5e8c4a',
    leafDark: '#3e6634',
    leafLight: '#8fb56b',
    mustard: '#e0a93b',
    sun: '#f2c14e',
    sky: '#dce9d5',
    skyDeep: '#c3d8ba',
    rust: '#c4553b',
    plum: '#7d4a63',
    water: '#5c9db3',
    waterLight: '#a9d3df',
    bark: '#7a5a3a',
    shadow: 'rgba(51, 38, 28, 0.14)'
  };

  var seasons = [
    { name: 'Spring', month: 'March', sky: '#dfead4', hill: '#c9dab4', accent: '#6f9c55', note: 'Soft rain, quick crops.' },
    { name: 'Summer', month: 'June', sky: '#f3e6c2', hill: '#cdd6a5', accent: '#d19b34', note: 'Sun and thirsty beds.' },
    { name: 'Autumn', month: 'September', sky: '#f0dcc2', hill: '#cbb489', accent: '#b5703c', note: 'Big harvests, slow light.' },
    { name: 'Winter', month: 'December', sky: '#dfe4e6', hill: '#b9c3bd', accent: '#6f857f', note: 'Cold frames and stores.' }
  ];

  // Twenty-four crops, six or seven for every season, each with its own colour,
  // days-to-crop and silhouette. Five growth stages are drawn for all of them.
  var crops = [
    { id: 'radish', name: 'Radish', seasons: [0], days: 4, kg: 1.6, price: 5, seed: 2, art: 'radish', color: '#c4553b', accent: '#f0d7c1', blurb: 'Four days to a crisp little win.' },
    { id: 'chive', name: 'Chives', seasons: [0], days: 5, kg: 0.9, price: 10, seed: 3, art: 'chive', color: '#6f9c55', accent: '#c9e0b0', blurb: 'A cut-and-come herb for the spiral.' },
    { id: 'spinach', name: 'Spinach', seasons: [0], days: 5, kg: 1.3, price: 7, seed: 3, art: 'spinach', color: '#3f7444', accent: '#cfe0bd', blurb: 'Broad leaves for the cool weeks.' },
    { id: 'lettuce', name: 'Lettuce', seasons: [0], days: 6, kg: 2.2, price: 5, seed: 2, art: 'lettuce', color: '#8fb56b', accent: '#e3efc8', blurb: 'Loose hearts, steady money.' },
    { id: 'pea', name: 'Peas', seasons: [0], days: 7, kg: 2.6, price: 6, seed: 3, art: 'pea', color: '#7fae5a', accent: '#d7e9b6', blurb: 'Sweet pods on a short trellis.' },
    { id: 'carrot', name: 'Carrot', seasons: [0], days: 8, kg: 3.0, price: 5, seed: 2, art: 'carrot', color: '#d4842f', accent: '#f2d8b0', blurb: 'Loose soil makes long roots.' },
    { id: 'onion', name: 'Spring Onion', seasons: [0], days: 9, kg: 2.2, price: 6, seed: 3, art: 'onion', color: '#8aa05a', accent: '#e7efcf', blurb: 'Green tops, white shanks, quick money.' },
    { id: 'basil', name: 'Basil', seasons: [1], days: 5, kg: 1.1, price: 10, seed: 3, art: 'basil', color: '#4f8443', accent: '#cfe4b6', blurb: 'The bee highway pays by the leaf.' },
    { id: 'bean', name: 'Beans', seasons: [1], days: 7, kg: 2.4, price: 7, seed: 3, art: 'bean', color: '#5e8c4a', accent: '#d6e6b6', blurb: 'Climbing pods, picked young.' },
    { id: 'cucumber', name: 'Cucumber', seasons: [1], days: 8, kg: 3.4, price: 6, seed: 4, art: 'cucumber', color: '#4f7a3a', accent: '#dfecc4', blurb: 'A long cool fruit on the warm wall.' },
    { id: 'courgette', name: 'Courgette', seasons: [1], days: 9, kg: 3.8, price: 6, seed: 4, art: 'courgette', color: '#6d9440', accent: '#e2e7a8', blurb: 'Glossy and generous.' },
    { id: 'chilli', name: 'Chilli', seasons: [1], days: 9, kg: 1.6, price: 11, seed: 5, art: 'chilli', color: '#c33a2c', accent: '#f4c7a2', blurb: 'Small, hot and worth the wait.' },
    { id: 'fennel', name: 'Fennel', seasons: [1], days: 10, kg: 2.0, price: 9, seed: 4, art: 'fennel', color: '#93a860', accent: '#e9efcd', blurb: 'Feathery tops and a sweet bulb.' },
    { id: 'tomato', name: 'Tomato', seasons: [1], days: 10, kg: 4.2, price: 8, seed: 6, art: 'tomato', color: '#c34a35', accent: '#f3c96a', blurb: 'Slow, then suddenly the star.' },
    { id: 'beetroot', name: 'Beetroot', seasons: [2], days: 9, kg: 3.2, price: 6, seed: 3, art: 'beetroot', color: '#8e3a52', accent: '#e9c0c6', blurb: 'Stores well for the winter table.' },
    { id: 'broccoli', name: 'Broccoli', seasons: [2], days: 10, kg: 2.4, price: 8, seed: 4, art: 'broccoli', color: '#4c7a4a', accent: '#d3e5c2', blurb: 'A tight green head before the cold.' },
    { id: 'leek', name: 'Leek', seasons: [2], days: 11, kg: 2.8, price: 7, seed: 3, art: 'leek', color: '#7d9c5c', accent: '#eaf0cf', blurb: 'Stands through the first frosts.' },
    { id: 'squash', name: 'Squash', seasons: [2], days: 12, kg: 4.6, price: 6, seed: 4, art: 'squash', color: '#c78a3a', accent: '#f0d79a', blurb: 'A patient, sprawling crop.' },
    { id: 'parsnip', name: 'Parsnip', seasons: [2], days: 12, kg: 3.6, price: 7, seed: 4, art: 'parsnip', color: '#d8c08e', accent: '#f3e8c8', blurb: 'Frost sweetens the long root.' },
    { id: 'pumpkin', name: 'Pumpkin', seasons: [2], days: 14, kg: 9.5, price: 4, seed: 7, art: 'pumpkin', color: '#d98b2b', accent: '#f6d27b', blurb: 'Fourteen days for the giant.' },
    { id: 'salad', name: 'Winter Salad', seasons: [3], days: 6, kg: 1.4, price: 6, seed: 3, art: 'salad', color: '#79a06a', accent: '#dcebcf', blurb: 'A cold-frame cut-and-come.' },
    { id: 'kale', name: 'Kale', seasons: [3], days: 9, kg: 2.6, price: 7, seed: 4, art: 'kale', color: '#476f4d', accent: '#bcd3ac', blurb: 'Frost makes it sweeter.' },
    { id: 'garlic', name: 'Garlic', seasons: [3], days: 12, kg: 2.0, price: 9, seed: 4, art: 'garlic', color: '#e7ddc7', accent: '#b9a88a', blurb: 'Planted deep, lifted late.' },
    { id: 'sprouting', name: 'Purple Sprouting', seasons: [3], days: 13, kg: 2.4, price: 8, seed: 5, art: 'sprouting', color: '#6b7f4f', accent: '#b98aa8', blurb: 'A winter gamble with a purple tip.' }
  ];

  var jobs = [
    { id: 'first-radishes', season: 0, name: 'First Radishes', goal: { kind: 'crop', crop: 'radish', amount: 2.25 }, unit: 'kg radish', reward: 22, blurb: 'The plot is cold. Just over two kilos of radish proves it still works.' },
    { id: 'rain-ready', season: 0, name: 'Rain-Ready Beds', goal: { kind: 'waterDays', amount: 4 }, unit: 'watered days', reward: 30, blurb: 'Keep every bed above 55% water when four days close.' },
    { id: 'herb-spiral', season: 0, name: 'Herb Spiral', goal: { kind: 'crop', crop: 'chive', amount: 3 }, unit: 'kg chives', reward: 34, blurb: 'The spiral wall is warm. Chives will take it.' },
    { id: 'seed-library', season: 0, name: 'Seed Library', goal: { kind: 'plant', amount: 6 }, unit: 'plantings', reward: 40, blurb: 'Fill the library boxes by planting six crops.' },
    { id: 'tomato-race', season: 1, name: 'Tomato Race', goal: { kind: 'crop', crop: 'tomato', amount: 6 }, unit: 'kg tomato', reward: 45, blurb: 'The south fence is hottest. Six kilos before the fair.' },
    { id: 'bee-highway', season: 1, name: 'Bee Highway', goal: { kind: 'crop', crop: 'basil', amount: 4 }, unit: 'kg basil', reward: 45, blurb: 'Plant the fragrant strip and the bees will follow.' },
    { id: 'drought-week', season: 1, name: 'Drought Week', goal: { kind: 'waterDays', amount: 5 }, unit: 'watered days', reward: 52, blurb: 'No rain forecast. Close five days with every bed above 55%.' },
    { id: 'midsummer-feast', season: 1, name: 'Midsummer Feast', goal: { kind: 'harvestKg', amount: 18 }, unit: 'kg harvested', reward: 60, blurb: 'The whole allotment eats tonight. Bring in eighteen kilos.' },
    { id: 'pumpkin-giant', season: 2, name: 'Pumpkin Giant', goal: { kind: 'singleHarvest', amount: 8 }, unit: 'kg in one lift', reward: 70, blurb: 'One pumpkin, eight kilos. Feed the bed and be patient.' },
    { id: 'preserve-pickle', season: 2, name: 'Preserve & Pickle', goal: { kind: 'harvestKg', amount: 26 }, unit: 'kg harvested', reward: 72, blurb: 'Jars need filling. Bring in twenty-six kilos.' },
    { id: 'compost-king', season: 2, name: 'Compost King', goal: { kind: 'compost', amount: 6 }, unit: 'kg composted', reward: 55, blurb: 'Feed the soil, not just the plants: spread six kilos.' },
    { id: 'winter-store', season: 3, name: 'Winter Store', goal: { kind: 'harvestKg', amount: 20 }, unit: 'kg harvested', reward: 80, blurb: 'Fill the store before the hard frost: twenty kilos.' },
    { id: 'greenhouse-glow', season: 3, name: 'Greenhouse Glow', goal: { kind: 'earn', amount: 140 }, unit: 'coins earned', reward: 85, blurb: 'The greenhouse earns its glass. Take 140 coins.' },
    { id: 'seed-swap-finale', season: 3, name: 'Seed Swap Finale', goal: { kind: 'variety', amount: 5 }, unit: 'crop kinds', reward: 100, blurb: 'The swap table wants five different crops in one job.' }
  ];

  var upgrades = [
    { id: 'brass-can', name: 'Brass can', cost: 0, built: true, effect: '4 L a pour, 40 L tank.', blurb: 'The one that came with the plot.' },
    { id: 'copper-can', name: 'Copper can', cost: 40, effect: '+15% water each pour.', blurb: 'A narrow rose, a steadier hand.' },
    { id: 'rain-barrel', name: 'Rain barrel', cost: 55, effect: 'Tank 40 → 80 L, rain fills it.', blurb: 'Every roof on the hill feeds it.' },
    { id: 'drip-lines', name: 'Drip lines', cost: 70, effect: 'Beds lose 35% less water.', blurb: 'Slow lines under the mulch.' },
    { id: 'compost-bin', name: 'Compost bin', cost: 50, effect: '+2 kg compost each morning.', blurb: 'Three bays and a lid.' },
    { id: 'scarecrow', name: 'Scarecrow', cost: 45, effect: 'Pests half as likely.', blurb: 'An old coat and a good hat.' },
    { id: 'greenhouse', name: 'Greenhouse', cost: 95, effect: 'Winter crops grow 35% faster.', blurb: 'Salvaged glass and a brick wall.' },
    { id: 'beehive', name: 'Beehive', cost: 65, effect: '+12% harvest yield.', blurb: 'The allotment’s loudest neighbours.' }
  ];

  // The year is four 28-day seasons. Eight fairs sit on it, two per season.
  var fairs = [
    { id: 'blossom', season: 0, day: 7, name: 'Blossom Fair', prize: '+40 c · 2 stars', note: 'Early lettuce and cut flowers.' },
    { id: 'seed-swap', season: 0, day: 24, name: 'Seed Swap', prize: '+50 c · 5 packets', note: 'Trade a row for next season’s seed.' },
    { id: 'midsummer', season: 1, day: 12, name: 'Midsummer Fair', prize: '+70 c · 3 stars', note: 'Tomatoes, basil and the bee tent.' },
    { id: 'honey', season: 1, day: 26, name: 'Honey Fair', prize: '+60 c · beehive', note: 'The loudest tent on the hill.' },
    { id: 'harvest', season: 2, day: 10, name: 'Harvest Fair', prize: '+90 c · 3 stars', note: 'Squash, roots and the big marquee.' },
    { id: 'pumpkin-show', season: 2, day: 24, name: 'Pumpkin Show', prize: '+120 c · rosette', note: 'One giant on the scales.' },
    { id: 'frost', season: 3, day: 9, name: 'Frost Market', prize: '+80 c · preserves', note: 'Jars, kraut and cold-frame greens.' },
    { id: 'year-end', season: 3, day: 27, name: 'Year’s End Fair', prize: '+150 c · trophy', note: 'The whole year on one trestle.' }
  ];

  var layouts = [
    { name: 'Spring Mix', beds: ['radish', 'lettuce', 'chive', 'spinach', 'pea', 'carrot', 'onion', 'pea', 'lettuce', 'radish', 'onion', 'spinach'] },
    { name: 'Cash Crop', beds: ['tomato', 'chilli', 'cucumber', 'fennel', 'pumpkin', 'squash', 'parsnip', 'garlic', 'beetroot', 'broccoli', 'leek', 'tomato'] },
    { name: 'Bee Garden', beds: ['basil', 'bean', 'chive', 'fennel', 'courgette', 'kale', 'salad', 'pea', 'basil', 'bean', 'kale', 'chive'] }
  ];

  var tools = [
    { id: 'trowel', name: 'Trowel', key: '1', price: 'free', hint: 'Clear a finished bed' },
    { id: 'can', name: 'Watering Can', key: '2', price: '4 L', hint: 'Water a bed' },
    { id: 'seeds', name: 'Seeds', key: '3', price: '1 packet', hint: 'Plant the chosen packet' },
    { id: 'basket', name: 'Harvest Basket', key: '4', price: 'ripe only', hint: 'Lift the crop' },
    { id: 'compost', name: 'Compost', key: '5', price: '1 kg', hint: 'Feed the soil' }
  ];

  var weatherKinds = {
    sun: { label: 'Sun', icon: 'sun', evap: 14, growth: 1.1 },
    cloud: { label: 'Cloud', icon: 'cloud', evap: 7, growth: 1.0 },
    rain: { label: 'Rain', icon: 'rain', evap: 0, growth: 0.95, rain: 7, tank: 8 },
    heat: { label: 'Heat', icon: 'heat', evap: 20, growth: 0.9, pest: 0.16 },
    frost: { label: 'Frost', icon: 'frost', evap: 3, growth: 0.7, pest: 0.04 }
  };

  var seasonWeather = [
    ['rain', 'cloud', 'sun', 'rain', 'cloud', 'sun'],
    ['sun', 'heat', 'sun', 'cloud', 'heat', 'sun'],
    ['cloud', 'rain', 'sun', 'cloud', 'rain', 'sun'],
    ['frost', 'cloud', 'frost', 'sun', 'cloud', 'frost']
  ];

  root.SG = root.SG || {};
  root.SG.config = {
    palette: palette,
    seasons: seasons,
    crops: crops,
    jobs: jobs,
    upgrades: upgrades,
    layouts: layouts,
    tools: tools,
    weatherKinds: weatherKinds,
    seasonWeather: seasonWeather,
    fairs: fairs,
    daysPerSeason: 28,
    daysPerYear: 112,
    startCoins: 30,
    tankBase: 40,
    tankBig: 80,
    bedNames: [
      'Bed 1 · North', 'Bed 2 · Wall', 'Bed 3 · Gate', 'Bed 4 · South',
      'Bed 5 · Kiln', 'Bed 6 · Hedge', 'Bed 7 · Brook', 'Bed 8 · Stone',
      'Bed 9 · Orchard', 'Bed 10 · Lane', 'Bed 11 · Corner', 'Bed 12 · Well'
    ]
  };
})(window);
