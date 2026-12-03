// Sunny Corner Market — input: mouse clicks and keys, nothing else.
// One file, one job: turn a click on a hotspot, or a key press, into a
// world action. It never draws and never simulates; it only asks the world
// to do things, and the world decides whether they are allowed.

import { hotspots } from './render.js';

function atHotspot(x, y) {
  for (let i = hotspots.length - 1; i >= 0; i -= 1) {
    const h = hotspots[i];
    if (x >= h.x && x <= h.x + h.w && y >= h.y && y <= h.y + h.h) return h;
  }
  return null;
}

export function handleClick(world, x, y) {
  const hit = atHotspot(x, y);
  if (!hit) {
    // A click on open ground closes panels.
    world.selected = null;
    world.buildMenu = null;
    world.staffPanel = false;
    return;
  }
  const d = hit.data ?? {};
  switch (hit.action) {
    case 'start':
      world.startDay();
      break;
    case 'restart':
      world.reset(world.seed);
      break;
    case 'nextDay':
      world.startNextDay();
      break;
    case 'slot': {
      const index = d.slot;
      world.selected = { kind: 'slot', id: index };
      world.buildMenu = world.slots[index] ? null : index;
      world.staffPanel = false;
      break;
    }
    case 'build':
      if (world.build(d.slot, d.type)) {
        world.buildMenu = null;
        world.selected = { kind: 'slot', id: d.slot };
      }
      break;
    case 'upgrade':
      world.upgrade(d.slot);
      break;
    case 'sell':
      world.sell(d.slot);
      break;
    case 'customer':
      world.selected = { kind: 'customer', id: d.id };
      break;
    case 'staff':
      world.staffPanel = !world.staffPanel;
      world.selected = null;
      world.buildMenu = null;
      break;
    case 'hire':
      world.hireClerk();
      break;
    case 'fire':
      world.fireClerk(d.staff);
      break;
    case 'speed':
      if (d.speed === 0) {
        world.paused = !world.paused;
      } else {
        world.speed = d.speed;
        world.paused = false;
      }
      break;
    case 'close':
      world.selected = null;
      world.buildMenu = null;
      world.staffPanel = false;
      break;
    default:
      break;
  }
}

/** A click on a customer is found by distance, not by a rectangle. */
export function handleCustomerClick(world, x, y) {
  let best = null;
  let bestDist = 26;
  for (const c of world.customers) {
    const dist = Math.hypot(c.x - x, (c.y - 16) - y);
    if (dist < bestDist) {
      bestDist = dist;
      best = c;
    }
  }
  if (best) {
    world.selected = { kind: 'customer', id: best.id };
    world.buildMenu = null;
    world.staffPanel = false;
    return true;
  }
  return false;
}

export function handleKey(world, key) {
  if (key === ' ') {
    world.paused = !world.paused;
  } else if (key === '1' || key === '2' || key === '3') {
    world.speed = Number(key);
    world.paused = false;
  } else if (key === 'Escape') {
    world.selected = null;
    world.buildMenu = null;
    world.staffPanel = false;
  } else if (key === 'Enter') {
    if (world.screen === 'title') world.startDay();
    else if (world.screen === 'profit') world.startNextDay();
    else if (world.screen === 'final' || world.screen === 'over') world.reset(world.seed);
  }
}
