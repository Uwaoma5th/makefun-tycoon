// Sunny Corner Market — the world: state, simulation and the economy.
// One file, one job: how money is made and spent, how customers move and pay,
// how days roll over. It draws nothing and reads no input; render.js and
// input.js sit on top of it.

import {
  BANKRUPT_BELOW, BUILDINGS, BUILD_ORDER, CLERK_HIRE, CLERK_SERVICE_RATE,
  CLERK_WAGE, CUSTOMER_COLORS, CUSTOMER_NAMES, DAY_LENGTH, FESTIVAL_CHANCE,
  GOAL_WORTH, LAST_DAY, MAX_CUSTOMERS, MAX_QUEUE, RATINGS, SELL_REFUND,
  SLOTS, STAFF_NAMES, START_MONEY, TREND_BOOST, UPGRADE_COST_RATE,
  UPGRADE_PRICE_RATE, UPGRADE_UPKEEP_RATE, WEATHERS, slotIndex, slotRect,
} from './config.js';
import { Rng } from './random.js';

const CUSTOMER_SPEED = 75; // pixels per second along the road
const PATIENCE_BASE = 16;
const PATIENCE_SPREAD = 8;
const MAX_REP = 100;

export class World {
  constructor(seed = 1) {
    this.reset(seed);
  }

  reset(seed = 1) {
    this.seed = seed;
    this.rng = new Rng(seed);
    this.money = START_MONEY;
    this.day = 1;
    this.dayTime = 0;
    this.speed = 1;
    this.paused = false;
    this.screen = 'title';
    this.weather = 'sunny';
    this.trend = 'lemonade';
    this.festival = false;
    this.reputation = 50;
    this.slots = Array.from({ length: SLOTS.cols * SLOTS.rows }, () => null);
    this.customers = [];
    this.staff = [];
    this.ledger = [];
    this.ticker = [];
    this.floats = [];
    this.coins = [];
    this.today = { revenue: 0, customers: 0, served: 0, left: 0 };
    this.totals = { revenue: 0, served: 0, left: 0 };
    this.spawnTimer = 2;
    this.nextCustomerId = 1;
    this.nextStaffId = 1;
    this.selected = null; // { kind: 'slot' | 'customer', id }
    this.buildMenu = null; // slot index whose build menu is open
    this.staffPanel = false;
    this.rollDay();
  }

  // ---- days ---------------------------------------------------------------

  rollDay() {
    const roll = this.rng.float();
    let acc = 0;
    this.weather = 'sunny';
    for (const name of Object.keys(WEATHERS)) {
      acc += WEATHERS[name].chance;
      if (roll <= acc) { this.weather = name; break; }
    }
    this.trend = this.rng.pick(BUILD_ORDER);
    this.festival = this.rng.chance(FESTIVAL_CHANCE);
    if (this.festival) this.tick(`Day ${this.day}: Street Festival! Twice the foot traffic.`);
    else this.tick(`Day ${this.day}: ${WEATHERS[this.weather].label}. ${BUILDINGS[this.trend].name} is trending.`);
  }

  startDay() {
    this.dayTime = 0;
    this.today = { revenue: 0, customers: 0, served: 0, left: 0 };
    this.screen = 'play';
    this.selected = null;
    this.buildMenu = null;
    this.staffPanel = false;
    this.rollDay();
  }

  startNextDay() {
    this.day += 1;
    this.startDay();
  }

  // ---- money and stalls ---------------------------------------------------

  stallValue(stall) {
    return stall ? stall.invested * SELL_REFUND : 0;
  }

  worth() {
    // Net worth: cash plus what the stalls cost to build and upgrade.
    // (Selling one back only refunds half, so a sale is a real loss.)
    let stalls = 0;
    for (const stall of this.slots) stalls += stall ? stall.invested : 0;
    return this.money + stalls;
  }

  stallPrice(stall) {
    const def = BUILDINGS[stall.type];
    return Math.round(def.price * Math.pow(UPGRADE_PRICE_RATE, stall.level - 1));
  }

  stallAttract(stall) {
    const def = BUILDINGS[stall.type];
    return def.attract + (stall.level - 1);
  }

  stallUpkeep(stall) {
    const def = BUILDINGS[stall.type];
    return Math.round(def.upkeep * Math.pow(UPGRADE_UPKEEP_RATE, stall.level - 1));
  }

  stallService(stall) {
    const def = BUILDINGS[stall.type];
    return def.service * (stall.clerk ? CLERK_SERVICE_RATE : 1);
  }

  upgradeCost(stall) {
    return Math.round(BUILDINGS[stall.type].cost * UPGRADE_COST_RATE * stall.level);
  }

  openStalls() {
    const out = [];
    for (let i = 0; i < this.slots.length; i += 1) {
      if (this.slots[i]) out.push({ index: i, stall: this.slots[i] });
    }
    return out;
  }

  totalAttract() {
    let sum = 0;
    for (const stall of this.slots) if (stall) sum += this.stallAttract(stall);
    return sum;
  }

  build(index, typeId) {
    const def = BUILDINGS[typeId];
    if (!def || this.slots[index] || this.money < def.cost) return false;
    this.slots[index] = {
      type: typeId, level: 1, invested: def.cost,
      queue: [], serving: null, servedToday: 0, earnedToday: 0, clerk: null,
    };
    this.money -= def.cost;
    this.assignClerks();
    this.tick(`Built a ${def.name} for $${def.cost}.`);
    return true;
  }

  upgrade(index) {
    const stall = this.slots[index];
    if (!stall || stall.level >= 3) return false;
    const cost = this.upgradeCost(stall);
    if (this.money < cost) return false;
    this.money -= cost;
    stall.invested += cost;
    stall.level += 1;
    this.tick(`${BUILDINGS[stall.type].name} upgraded to Lv ${stall.level}.`);
    return true;
  }

  sell(index) {
    const stall = this.slots[index];
    if (!stall) return false;
    const refund = Math.round(this.stallValue(stall));
    this.money += refund;
    if (stall.clerk) {
      const clerk = this.staff.find((s) => s.id === stall.clerk);
      if (clerk) clerk.stall = null;
    }
    for (const id of [...stall.queue]) {
      const c = this.customers.find((x) => x.id === id);
      if (c) this.sendHome(c, false);
    }
    if (stall.serving) {
      const c = this.customers.find((x) => x.id === stall.serving);
      if (c) this.sendHome(c, false);
    }
    this.slots[index] = null;
    this.selected = null;
    this.buildMenu = null;
    this.assignClerks();
    this.tick(`Sold the ${BUILDINGS[stall.type].name} for $${refund}.`);
    return true;
  }

  // ---- staff ---------------------------------------------------------------

  hireClerk() {
    if (this.money < CLERK_HIRE) return false;
    const name = STAFF_NAMES[(this.nextStaffId - 1) % STAFF_NAMES.length];
    this.money -= CLERK_HIRE;
    this.staff.push({ id: this.nextStaffId, name: `${name} #${this.nextStaffId}`, stall: null, wage: CLERK_WAGE });
    this.nextStaffId += 1;
    this.assignClerks();
    this.tick(`Hired ${name} the clerk for $${CLERK_HIRE}.`);
    return true;
  }

  fireClerk(staffId) {
    const i = this.staff.findIndex((s) => s.id === staffId);
    if (i === -1) return false;
    const [gone] = this.staff.splice(i, 1);
    for (const stall of this.slots) if (stall && stall.clerk === staffId) stall.clerk = null;
    this.assignClerks();
    this.tick(`${gone.name} left the market.`);
    return true;
  }

  assignClerks() {
    const free = this.staff.filter((s) => s.stall === null);
    const needy = this.openStalls()
      .filter(({ stall }) => !stall.clerk)
      .sort((a, b) => (b.stall.queue.length + (b.stall.serving ? 1 : 0)) - (a.stall.queue.length + (a.stall.serving ? 1 : 0)));
    for (const { stall } of needy) {
      const clerk = free.shift();
      if (!clerk) break;
      clerk.stall = this.slots.indexOf(stall);
      stall.clerk = clerk.id;
    }
  }

  // ---- customers ------------------------------------------------------------

  weatherFactor() {
    const open = this.openStalls();
    if (open.length === 0) return 1;
    let sum = 0;
    for (const { stall } of open) sum += BUILDINGS[stall.type].weather[this.weather];
    return sum / open.length;
  }

  spawnRate() {
    const rep = 0.8 + (this.reputation / MAX_REP) * 0.4;
    const fest = this.festival ? 2 : 1;
    return 0.5 * (1 + this.totalAttract() * 0.15) * this.weatherFactor() * fest * rep;
  }

  pickStall() {
    const open = this.openStalls().filter(({ stall }) => stall.queue.length < MAX_QUEUE);
    if (open.length === 0) return null;
    let total = 0;
    const weights = open.map(({ stall }) => {
      const def = BUILDINGS[stall.type];
      const w = this.stallAttract(stall) * def.weather[this.weather] * (stall.type === this.trend ? TREND_BOOST : 1);
      total += w;
      return w;
    });
    let roll = this.rng.float() * total;
    for (let i = 0; i < open.length; i += 1) {
      roll -= weights[i];
      if (roll <= 0) return open[i].index;
    }
    return open[open.length - 1].index;
  }

  spawnCustomer() {
    if (this.customers.length >= MAX_CUSTOMERS) return;
    const slot = this.pickStall();
    if (slot === null) return;
    const fromLeft = this.rng.chance(0.5);
    const rect = slotRect(slot % SLOTS.cols, Math.floor(slot / SLOTS.cols));
    const c = {
      id: this.nextCustomerId,
      name: CUSTOMER_NAMES[(this.nextCustomerId - 1) % CUSTOMER_NAMES.length],
      color: this.rng.pick(CUSTOMER_COLORS),
      x: fromLeft ? -24 : 1304,
      y: 690 + this.rng.int(-14, 14),
      state: 'road',
      slot,
      targetX: rect.x + rect.w / 2,
      targetY: rect.y + rect.h + 26,
      patience: PATIENCE_BASE + this.rng.float() * PATIENCE_SPREAD,
      waitTime: 0,
      serviceLeft: 0,
      spent: 0,
      mood: 'happy',
      speed: CUSTOMER_SPEED * (0.85 + this.rng.float() * 0.3),
      bob: this.rng.float() * Math.PI * 2,
    };
    this.nextCustomerId += 1;
    this.customers.push(c);
    this.today.customers += 1;
  }

  queueSpot(stall, position) {
    const index = this.slots.indexOf(stall);
    const rect = slotRect(index % SLOTS.cols, Math.floor(index / SLOTS.cols));
    return { x: rect.x + rect.w / 2, y: rect.y + rect.h + 26 + position * 18 };
  }

  moveToward(c, tx, ty, dt) {
    const dx = tx - c.x;
    const dy = ty - c.y;
    const dist = Math.hypot(dx, dy);
    const step = c.speed * dt;
    if (dist <= step) {
      c.x = tx;
      c.y = ty;
      return true;
    }
    c.x += (dx / dist) * step;
    c.y += (dy / dist) * step;
    return false;
  }

  sendHome(c, happy, count = true) {
    const stall = this.slots[c.slot];
    if (stall) {
      stall.queue = stall.queue.filter((id) => id !== c.id);
      if (stall.serving === c.id) stall.serving = null;
    }
    if (count && (c.state === 'service' || c.state === 'queue' || c.state === 'approach')) {
      if (happy) {
        this.reputation = Math.min(MAX_REP, this.reputation + 1);
      } else {
        this.reputation = Math.max(0, this.reputation - 2);
        this.today.left += 1;
        this.totals.left += 1;
      }
    }
    c.state = 'leaving';
    c.targetX = c.x < 640 ? -24 : 1304;
    c.targetY = 700;
  }

  payUp(c) {
    const stall = this.slots[c.slot];
    if (!stall) return;
    const price = this.stallPrice(stall);
    this.money += price;
    this.today.revenue += price;
    this.totals.revenue += price;
    stall.earnedToday += price;
    stall.servedToday += 1;
    this.today.served += 1;
    this.totals.served += 1;
    c.spent += price;
    c.mood = 'happy';
    const spot = this.queueSpot(stall, 0);
    this.addFloat(spot.x, spot.y - 30, `+$${price}`, '#2e7d32');
    for (let i = 0; i < 6; i += 1) {
      this.coins.push({
        x: spot.x, y: spot.y - 10,
        vx: (this.rng.float() - 0.5) * 90, vy: -60 - this.rng.float() * 70,
        life: 0.7,
      });
    }
    this.tick(`${c.name} paid $${price} at the ${BUILDINGS[stall.type].name}.`);
    this.sendHome(c, true);
  }

  // ---- the day --------------------------------------------------------------

  endDay() {
    const wages = this.staff.length * CLERK_WAGE;
    let upkeep = 0;
    for (const stall of this.slots) if (stall) upkeep += this.stallUpkeep(stall);
    const net = this.today.revenue - wages - upkeep;
    this.money -= wages + upkeep;
    this.ledger.push({
      day: this.day, revenue: this.today.revenue, wages, upkeep, net,
      customers: this.today.customers, served: this.today.served, left: this.today.left,
    });
    for (const c of [...this.customers]) this.sendHome(c, false, false);
    this.customers = this.customers.filter((c) => c.state === 'leaving');
    this.selected = null;
    this.buildMenu = null;
    this.staffPanel = false;
    if (this.money < BANKRUPT_BELOW) {
      this.screen = 'over';
    } else if (this.day >= LAST_DAY) {
      this.screen = 'final';
    } else {
      this.screen = 'profit';
    }
  }

  rating() {
    const worth = this.worth();
    for (const r of RATINGS) if (worth >= r.worth) return r;
    return RATINGS[RATINGS.length - 1];
  }

  // ---- helpers ---------------------------------------------------------------

  tick(text) {
    this.ticker.unshift(text);
    if (this.ticker.length > 4) this.ticker.pop();
  }

  addFloat(x, y, text, color) {
    this.floats.push({ x, y, text, color, life: 1 });
  }

  step(dt) {
    if (this.screen !== 'play' || this.paused) return;
    const scaled = dt * this.speed;
    this.dayTime += scaled;
    if (this.dayTime >= DAY_LENGTH) {
      this.dayTime = DAY_LENGTH;
      this.endDay();
      return;
    }
    this.spawnTimer -= scaled;
    if (this.spawnTimer <= 0) {
      this.spawnTimer = 1 / Math.max(0.05, this.spawnRate());
      this.spawnCustomer();
    }
    for (const c of [...this.customers]) {
      c.bob += scaled * 6;
      if (c.state === 'road') {
        if (this.moveToward(c, c.targetX, c.y, scaled)) {
          c.state = 'approach';
        }
      } else if (c.state === 'approach') {
        const stall = this.slots[c.slot];
        if (!stall) { this.sendHome(c, false); continue; }
        if (stall.queue.length >= MAX_QUEUE) {
          this.tick(`${c.name} found the line too long and left.`);
          this.sendHome(c, false);
          continue;
        }
        const spot = this.queueSpot(stall, stall.queue.length);
        if (this.moveToward(c, spot.x, spot.y, scaled)) {
          c.state = 'queue';
          stall.queue.push(c.id);
        }
      } else if (c.state === 'queue') {
        const stall = this.slots[c.slot];
        if (!stall) { this.sendHome(c, false); continue; }
        c.waitTime += scaled;
        const pos = stall.queue.indexOf(c.id);
        const spot = this.queueSpot(stall, Math.max(0, pos));
        c.x += (spot.x - c.x) * Math.min(1, scaled * 4);
        c.y += (spot.y - c.y) * Math.min(1, scaled * 4);
        if (c.waitTime > c.patience * 0.7) c.mood = 'impatient';
        if (c.waitTime > c.patience) {
          this.tick(`${c.name} got tired of waiting and left.`);
          this.sendHome(c, false);
          continue;
        }
        if (pos === 0 && !stall.serving) {
          stall.serving = c.id;
          stall.queue.shift();
          c.state = 'service';
          c.serviceLeft = this.stallService(stall);
        }
      } else if (c.state === 'service') {
        const stall = this.slots[c.slot];
        if (!stall) { this.sendHome(c, false); continue; }
        c.serviceLeft -= scaled;
        if (c.serviceLeft <= 0) this.payUp(c);
      } else if (c.state === 'leaving') {
        if (this.moveToward(c, c.targetX, c.targetY, scaled)) {
          this.customers = this.customers.filter((x) => x.id !== c.id);
        }
      }
    }
    for (const f of this.floats) {
      f.y -= scaled * 34;
      f.life -= scaled * 0.9;
    }
    this.floats = this.floats.filter((f) => f.life > 0);
    for (const p of this.coins) {
      p.x += p.vx * scaled;
      p.y += p.vy * scaled;
      p.vy += 260 * scaled;
      p.life -= scaled;
    }
    this.coins = this.coins.filter((p) => p.life > 0);
  }
}
