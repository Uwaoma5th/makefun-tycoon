// Sunny Corner Market — the screenshot scenes behind ?shot=title|plot|customers|profit.
// One file, one job: put the real game into a state worth photographing.
// Each scene plays the real rules forward from a fresh world for a fixed
// number of steps, steered by a small autopilot that builds stalls, hires a
// clerk and lets customers trade, so the frame is what a short game really
// looks like and the same seed always gives the same frame.

const STEP = 1 / 30;

/** Step the world `seconds` forward in fixed steps. */
function run(world, seconds) {
  const n = Math.round(seconds / STEP);
  for (let i = 0; i < n; i += 1) world.step(STEP);
}

/** The autopilot's opening: a spread of stalls across the plot, one clerk. */
function openMarket(world) {
  world.startDay();
  world.money = 1500; // staged scenes show the full market, not day-one funds
  world.build(0, 'lemonade');
  world.build(1, 'bakery');
  world.build(5, 'flower');
  world.build(6, 'icecream');
  world.build(10, 'toy');
  world.upgrade(1);
  world.hireClerk();
}

/** Play through day 1, then into the middle of day 2, and pause there. */
function intoDayTwo(world, seconds) {
  run(world, 51); // day 1 closes on its own
  if (world.screen === 'profit') world.startNextDay();
  run(world, seconds);
  world.paused = true;
}

/**
 * Set `world` to the named scene (title, plot, customers or profit; any other
 * name is title) and return the screen to draw.
 */
export function stageShot(name, world) {
  world.reset(1);
  if (name === 'plot') {
    openMarket(world);
    intoDayTwo(world, 25); // mid-morning day 2, stalls trading, customers about
    world.buildMenu = 2; // an empty slot's build menu, open over the map
    world.selected = { kind: 'slot', id: 2 };
    return { screen: 'play' };
  }
  if (name === 'customers') {
    openMarket(world);
    intoDayTwo(world, 30); // queues forming on day 2
    const pick = world.customers.find((c) => c.state === 'service' || c.state === 'queue');
    if (pick) world.selected = { kind: 'customer', id: pick.id };
    return { screen: 'play' };
  }
  if (name === 'profit') {
    openMarket(world);
    run(world, 51); // just past the first day's close
    if (world.screen !== 'profit') {
      // The day had not quite closed: nudge it over the line.
      world.dayTime = 49.9;
      world.step(STEP);
    }
    return { screen: world.screen };
  }
  // Title: a fresh world, a few demo stalls behind the title card.
  world.screen = 'title';
  return { screen: 'title' };
}
