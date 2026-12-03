// Sunny Corner Market — every number that tunes the game lives here.
// One file, one job: constants, building definitions, names and layout geometry.

export const VIEW = { width: 1280, height: 800 };
export const HEADER_H = 64;
export const ROAD_Y = 648;
export const ROAD_H = 104;
export const FOOTER_Y = 752;

export const DAY_LENGTH = 50; // seconds of game time in one trading day, at 1x
export const LAST_DAY = 10;
export const START_MONEY = 300;
export const GOAL_WORTH = 1500;
export const BANKRUPT_BELOW = -100; // a real hole, not one bad evening: a stall bought
// late in the day still earns tomorrow, so debt down to -$100 is survivable
export const MAX_CUSTOMERS = 24;
export const MAX_QUEUE = 3; // waiting per stall, plus one being served

export const SPEEDS = [0, 1, 2, 3];

// The plaza grid: 4 columns by 3 rows of buildable slots. Rows are spaced so
// a queue of three can stand below a stall without covering the row beneath.
export const SLOTS = { cols: 4, rows: 3, w: 220, h: 120, gapX: 24, gapY: 72 };
export const SLOT_ORIGIN = {
  x: (VIEW.width - (SLOTS.cols * SLOTS.w + (SLOTS.cols - 1) * SLOTS.gapX)) / 2,
  y: 88,
};

export function slotRect(col, row) {
  return {
    x: SLOT_ORIGIN.x + col * (SLOTS.w + SLOTS.gapX),
    y: SLOT_ORIGIN.y + row * (SLOTS.h + SLOTS.gapY),
    w: SLOTS.w,
    h: SLOTS.h,
  };
}

export function slotIndex(col, row) {
  return row * SLOTS.cols + col;
}

// Five building types. price = what one customer pays; service = seconds at the
// counter; attract = how strongly the stall pulls customers in; upkeep = paid each day.
export const BUILDINGS = {
  lemonade: {
    id: 'lemonade', name: 'Lemonade Stand', cost: 60, price: 4, service: 2,
    attract: 1, upkeep: 2, color: '#f2c230', roof: '#fff3b0',
    blurb: 'Cheap and cheerful. Sells fast on sunny days.',
    weather: { sunny: 1.6, cloudy: 1.0, rainy: 0.5 },
  },
  flower: {
    id: 'flower', name: 'Flower Stall', cost: 120, price: 7, service: 3,
    attract: 2, upkeep: 4, color: '#e56b9d', roof: '#f7c6da',
    blurb: 'Bright bunches. Steady all week.',
    weather: { sunny: 1.2, cloudy: 1.0, rainy: 0.8 },
  },
  bakery: {
    id: 'bakery', name: 'Bakery', cost: 180, price: 9, service: 4,
    attract: 2, upkeep: 6, color: '#a06a35', roof: '#d9a066',
    blurb: 'Warm bread. Rainy days are its best days.',
    weather: { sunny: 1.0, cloudy: 1.1, rainy: 1.4 },
  },
  icecream: {
    id: 'icecream', name: 'Ice Cream Cart', cost: 220, price: 8, service: 3,
    attract: 3, upkeep: 7, color: '#f28bb0', roof: '#ffffff',
    blurb: 'The crowd favourite when the sun is out.',
    weather: { sunny: 1.9, cloudy: 1.0, rainy: 0.4 },
  },
  toy: {
    id: 'toy', name: 'Toy Shop', cost: 320, price: 15, service: 5,
    attract: 3, upkeep: 10, color: '#3e6fd9', roof: '#ff5a5a',
    blurb: 'Big ticket, slow service, happy kids.',
    weather: { sunny: 1.0, cloudy: 1.0, rainy: 1.1 },
  },
};
export const BUILD_ORDER = ['lemonade', 'flower', 'bakery', 'icecream', 'toy'];

export const UPGRADE_COST_RATE = 0.8; // times base cost, times current level
export const UPGRADE_PRICE_RATE = 1.5; // price multiplier per level
export const UPGRADE_UPKEEP_RATE = 1.5; // upkeep multiplier per level
export const SELL_REFUND = 0.5;

export const CLERK_HIRE = 50;
export const CLERK_WAGE = 20; // per day
export const CLERK_SERVICE_RATE = 0.6; // service time with a clerk on the stall

export const WEATHERS = {
  sunny: { label: 'Sunny', icon: '☀', chance: 0.5 },
  cloudy: { label: 'Cloudy', icon: '☁', chance: 0.3 },
  rainy: { label: 'Rainy', icon: '☂', chance: 0.2 },
};
export const FESTIVAL_CHANCE = 0.25;
export const TREND_BOOST = 1.5;

export const CUSTOMER_NAMES = [
  'Maya', 'Leo', 'Zara', 'Finn', 'Ivy', 'Noah', 'Ada', 'Eli', 'Rosa', 'Max',
  'Lily', 'Sam', 'June', 'Theo', 'Nina', 'Omar', 'Pip', 'Ruby', 'Kai', 'Wren',
  'Hugo', 'Mia', 'Ezra', 'Lena', 'Otis', 'Cleo', 'Jude', 'Ana', 'Ben', 'Tess',
];
export const STAFF_NAMES = [
  'Dot', 'Gus', 'Bea', 'Alf', 'Ned', 'Kit', 'Sal', 'Rex', 'Joy', 'Hal',
];

export const CUSTOMER_COLORS = [
  '#e74c3c', '#3498db', '#2ecc71', '#9b59b6', '#e67e22', '#1abc9c',
  '#f39c12', '#fd79a8', '#00cec9', '#6c5ce7',
];

export const RATINGS = [
  { worth: 2500, title: 'Market Mogul', line: 'The whole corner is yours.' },
  { worth: 1800, title: 'Corner King', line: 'A market everyone talks about.' },
  { worth: 1200, title: 'Steady Trader', line: 'Solid stalls, solid books.' },
  { worth: 0, title: 'Plucky Beginner', line: 'The market survives. Next run, bigger.' },
];
