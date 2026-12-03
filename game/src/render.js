// Sunny Corner Market — the renderer: every pixel the player sees.
// One file, one job: draw the world on a canvas. It changes no state; it
// only reads the world and records this frame's clickable hotspots for input.js.

import {
  BUILDINGS, BUILD_ORDER, CLERK_HIRE, DAY_LENGTH, FOOTER_Y, GOAL_WORTH, HEADER_H,
  LAST_DAY, ROAD_H, ROAD_Y, SLOTS, VIEW, WEATHERS, slotRect,
} from './config.js';

export const hotspots = [];

function hotspot(x, y, w, h, action, data = null) {
  hotspots.push({ x, y, w, h, action, data });
}

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function text(ctx, s, x, y, size, color, weight = 'bold', align = 'left') {
  ctx.fillStyle = color;
  ctx.font = `${weight} ${size}px Arial, sans-serif`;
  ctx.textAlign = align;
  ctx.textBaseline = 'alphabetic';
  ctx.fillText(s, x, y);
}

function outlinedText(ctx, s, x, y, size, color, weight = 'bold', align = 'left') {
  ctx.font = `${weight} ${size}px Arial, sans-serif`;
  ctx.textAlign = align;
  ctx.textBaseline = 'alphabetic';
  ctx.lineWidth = 4;
  ctx.strokeStyle = 'rgba(0,0,0,0.55)';
  ctx.strokeText(s, x, y);
  ctx.fillStyle = color;
  ctx.fillText(s, x, y);
}

// ---- buildings: each type reads at a glance from its silhouette -----------

function drawAwning(ctx, x, y, w, colorA, colorB) {
  const stripes = 5;
  const sw = w / stripes;
  for (let i = 0; i < stripes; i += 1) {
    ctx.fillStyle = i % 2 === 0 ? colorA : colorB;
    ctx.beginPath();
    ctx.moveTo(x + i * sw, y);
    ctx.lineTo(x + (i + 1) * sw, y);
    ctx.lineTo(x + (i + 1) * sw - 4, y + 18);
    ctx.lineTo(x + i * sw - 4, y + 18);
    ctx.closePath();
    ctx.fill();
  }
}

function drawStall(ctx, type, x, y, w, h, level) {
  const def = BUILDINGS[type];
  const cy = y + 34; // counter top
  ctx.fillStyle = '#f7ead0';
  ctx.fillRect(x + 8, cy, w - 16, h - 64);
  ctx.fillStyle = def.color;
  ctx.fillRect(x + 8, cy, w - 16, 10);
  // The stall's name sits in its own band at the bottom, with level stars.
  text(ctx, def.name, x + w / 2, y + h - 12, 13, '#3a2c1a', 'bold', 'center');
  if (type === 'lemonade') {
    drawAwning(ctx, x + 4, y + 6, w - 8, '#f2c230', '#fff3b0');
    ctx.fillStyle = '#ffe14d';
    ctx.beginPath(); ctx.arc(x + w / 2, y + 52, 14, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#3d8b2f';
    ctx.fillRect(x + w / 2 - 2, y + 36, 4, 8);
    ctx.fillStyle = '#bfe3ff';
    ctx.fillRect(x + 22, cy + 22, 26, 30);
    ctx.fillRect(x + w - 48, cy + 22, 26, 30);
    text(ctx, '🍋', x + w / 2, y + 96, 22, '#fff', 'bold', 'center');
  } else if (type === 'flower') {
    drawAwning(ctx, x + 4, y + 6, w - 8, '#e56b9d', '#f7c6da');
    const petals = ['#ff5a7a', '#ffd23e', '#c77dff', '#ff8fa3', '#7bd389'];
    for (let i = 0; i < 5; i += 1) {
      ctx.fillStyle = petals[i];
      ctx.beginPath(); ctx.arc(x + 30 + i * 38, cy + 30, 11, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#fff';
      ctx.beginPath(); ctx.arc(x + 30 + i * 38, cy + 30, 4, 0, Math.PI * 2); ctx.fill();
    }
    ctx.fillStyle = '#3d8b2f';
    ctx.fillRect(x + 20, cy + 48, w - 40, 6);
  } else if (type === 'bakery') {
    ctx.fillStyle = '#8a5a2b';
    ctx.fillRect(x + w - 52, y - 6, 26, 44);
    ctx.fillStyle = '#5b3a1a';
    ctx.fillRect(x + w - 52, y - 6, 26, 8);
    drawAwning(ctx, x + 4, y + 6, w - 8, '#d9a066', '#a06a35');
    ctx.fillStyle = '#ffd98a';
    ctx.beginPath(); ctx.arc(x + w / 2, y + 58, 20, 0, Math.PI); ctx.fill();
    ctx.fillStyle = '#c98f4e';
    for (let i = 0; i < 3; i += 1) {
      ctx.beginPath(); ctx.ellipse(x + 48 + i * 56, cy + 34, 20, 10, 0, 0, Math.PI * 2); ctx.fill();
    }
  } else if (type === 'icecream') {
    drawAwning(ctx, x + 4, y + 6, w - 8, '#f28bb0', '#ffffff');
    ctx.fillStyle = '#e8b06a';
    ctx.beginPath();
    ctx.moveTo(x + w / 2 - 16, y + 30);
    ctx.lineTo(x + w / 2 + 16, y + 30);
    ctx.lineTo(x + w / 2, y + 62);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#fff';
    ctx.beginPath(); ctx.arc(x + w / 2 - 8, y + 26, 10, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#f28bb0';
    ctx.beginPath(); ctx.arc(x + w / 2 + 8, y + 26, 10, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#f7c6da';
    ctx.beginPath(); ctx.arc(x + w / 2, y + 16, 9, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#bfe3ff';
    ctx.fillRect(x + 26, cy + 22, 22, 26);
    ctx.fillRect(x + w - 48, cy + 22, 22, 26);
  } else if (type === 'toy') {
    drawAwning(ctx, x + 4, y + 6, w - 8, '#3e6fd9', '#ff5a5a');
    ctx.fillStyle = '#ffd23e';
    drawStar(ctx, x + w / 2, y + 52, 5, 16, 7);
    ctx.fillStyle = '#e74c3c';
    ctx.beginPath(); ctx.arc(x + 44, cy + 30, 13, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#2ecc71';
    ctx.fillRect(x + w - 66, cy + 20, 22, 22);
    ctx.fillStyle = '#f39c12';
    ctx.fillRect(x + w - 40, cy + 24, 18, 18);
  }
  // Level stars, always visible: a stall's level reads at a glance.
  ctx.fillStyle = '#e6a700';
  for (let i = 0; i < level; i += 1) drawStar(ctx, x + 18 + i * 16, y + h - 16, 5, 6, 3);
}

function drawStar(ctx, cx, cy, points, outer, inner) {
  ctx.beginPath();
  for (let i = 0; i < points * 2; i += 1) {
    const r = i % 2 === 0 ? outer : inner;
    const a = (i * Math.PI) / points - Math.PI / 2;
    const px = cx + Math.cos(a) * r;
    const py = cy + Math.sin(a) * r;
    if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
  }
  ctx.closePath();
  ctx.fill();
}

// ---- customers --------------------------------------------------------------

function drawCustomer(ctx, c) {
  const bob = Math.sin(c.bob) * 2;
  const x = c.x;
  const y = c.y + bob;
  ctx.fillStyle = c.color;
  ctx.beginPath(); ctx.arc(x, y, 11, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#f2c89b';
  ctx.beginPath(); ctx.arc(x, y - 16, 8, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = c.color;
  ctx.beginPath(); ctx.arc(x, y - 21, 8, Math.PI, 0); ctx.fill();
  ctx.fillStyle = '#222';
  ctx.beginPath(); ctx.arc(x - 3, y - 17, 1.4, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.arc(x + 3, y - 17, 1.4, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#222';
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  if (c.mood === 'happy') ctx.arc(x, y - 15, 3.5, 0.15 * Math.PI, 0.85 * Math.PI);
  else if (c.mood === 'impatient') ctx.arc(x, y - 10, 3.5, 1.15 * Math.PI, 1.85 * Math.PI);
  else ctx.arc(x, y - 12, 3, 0.2 * Math.PI, 0.8 * Math.PI);
  ctx.stroke();
  if (c.state === 'service') {
    ctx.fillStyle = '#fff';
    ctx.beginPath(); ctx.arc(x, y - 34, 7, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#2e7d32';
    ctx.font = 'bold 11px Arial, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('$', x, y - 30);
  }
}

// ---- panels -----------------------------------------------------------------

function panel(ctx, x, y, w, h) {
  ctx.fillStyle = 'rgba(20, 20, 30, 0.45)';
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  ctx.fillStyle = '#fff8e7';
  ctx.strokeStyle = '#5b4636';
  ctx.lineWidth = 3;
  roundRect(ctx, x, y, w, h, 12);
  ctx.fill();
  ctx.stroke();
}

function button(ctx, x, y, w, h, label, enabled, action, data = null) {
  ctx.fillStyle = enabled ? '#2e7d32' : '#9e9e9e';
  roundRect(ctx, x, y, w, h, 8);
  ctx.fill();
  text(ctx, label, x + w / 2, y + h / 2 + 6, 16, '#fff', 'bold', 'center');
  if (enabled) hotspot(x, y, w, h, action, data);
}

function drawBuildMenu(ctx, world, index) {
  const x = 880;
  const y = 88;
  const w = 360;
  const h = 560;
  panel(ctx, x, y, w, h);
  text(ctx, 'Build here', x + 20, y + 36, 24, '#3a2c1a');
  text(ctx, '✕', x + w - 34, y + 36, 22, '#3a2c1a', 'bold', 'center');
  hotspot(x + w - 52, y + 10, 40, 34, 'close');
  let rowY = y + 56;
  for (const id of BUILD_ORDER) {
    const def = BUILDINGS[id];
    const afford = world.money >= def.cost;
    const rh = 92;
    ctx.fillStyle = afford ? '#ffffff' : '#efe6d4';
    roundRect(ctx, x + 14, rowY, w - 28, rh, 8);
    ctx.fill();
    ctx.strokeStyle = '#cbb98f';
    ctx.lineWidth = 1;
    ctx.stroke();
    ctx.fillStyle = def.color;
    ctx.fillRect(x + 26, rowY + 12, 34, 34);
    text(ctx, def.name, x + 72, rowY + 26, 17, '#222');
    text(ctx, `$${def.cost}`, x + w - 28, rowY + 26, 18, afford ? '#2e7d32' : '#b0a58a', 'bold', 'right');
    text(ctx, `Sells $${def.price} · attracts ${def.attract} · upkeep $${def.upkeep}/day`, x + 72, rowY + 48, 12, '#666');
    text(ctx, def.blurb, x + 72, rowY + 68, 12, '#888');
    if (afford) hotspot(x + 14, rowY, w - 28, rh, 'build', { slot: index, type: id });
    rowY += rh + 8;
  }
}

function drawStallPanel(ctx, world, index) {
  const stall = world.slots[index];
  if (!stall) return;
  const def = BUILDINGS[stall.type];
  const x = 880;
  const y = 88;
  const w = 360;
  const h = 420;
  panel(ctx, x, y, w, h);
  text(ctx, def.name, x + 20, y + 36, 24, '#3a2c1a');
  text(ctx, `Level ${stall.level}`, x + w - 20, y + 36, 18, '#8a6d3b', 'bold', 'right');
  text(ctx, '✕', x + w - 34, y + 72, 22, '#3a2c1a', 'bold', 'center');
  hotspot(x + w - 52, y + 46, 40, 34, 'close');
  const lines = [
    `Price per sale: $${world.stallPrice(stall)}`,
    `Served today: ${stall.servedToday} · earned $${stall.earnedToday}`,
    `Upkeep: $${world.stallUpkeep(stall)} / day`,
    `Clerk: ${stall.clerk ? world.staff.find((s) => s.id === stall.clerk)?.name ?? '—' : 'none — hire one to serve faster'}`,
  ];
  let ly = y + 110;
  for (const line of lines) {
    text(ctx, line, x + 20, ly, 15, '#444');
    ly += 28;
  }
  const upCost = world.upgradeCost(stall);
  if (stall.level < 3) {
    button(ctx, x + 20, ly + 8, w - 40, 44, `Upgrade to Lv ${stall.level + 1} — $${upCost}`, world.money >= upCost, 'upgrade', { slot: index });
    ly += 56;
  } else {
    text(ctx, 'Fully upgraded.', x + 20, ly + 34, 15, '#2e7d32');
    ly += 56;
  }
  button(ctx, x + 20, ly + 8, w - 40, 44, `Sell for $${Math.round(world.stallValue(stall))}`, true, 'sell', { slot: index });
}

function drawCustomerCard(ctx, world) {
  const c = world.customers.find((x) => x.id === world.selected?.id);
  if (!c || world.selected?.kind !== 'customer') return;
  const x = 880;
  const y = 88;
  const w = 360;
  const h = 260;
  panel(ctx, x, y, w, h);
  text(ctx, c.name, x + 20, y + 36, 24, '#3a2c1a');
  text(ctx, '✕', x + w - 34, y + 36, 22, '#3a2c1a', 'bold', 'center');
  hotspot(x + w - 52, y + 10, 40, 34, 'close');
  const stall = world.slots[c.slot];
  const lines = [
    `Mood: ${c.mood}`,
    `Doing: ${c.state === 'queue' ? 'waiting in line' : c.state === 'service' ? 'being served' : c.state === 'road' || c.state === 'approach' ? 'on the way in' : 'heading home'}`,
    `Shopping at: ${stall ? BUILDINGS[stall.type].name : '—'}`,
    `Spent so far: $${c.spent}`,
  ];
  let ly = y + 80;
  for (const line of lines) {
    text(ctx, line, x + 20, ly, 15, '#444');
    ly += 28;
  }
}

function drawStaffPanel(ctx, world) {
  const x = 360;
  const y = 120;
  const w = 560;
  const h = 480;
  panel(ctx, x, y, w, h);
  text(ctx, 'Staff', x + 20, y + 38, 26, '#3a2c1a');
  text(ctx, '✕', x + w - 34, y + 38, 22, '#3a2c1a', 'bold', 'center');
  hotspot(x + w - 52, y + 12, 40, 34, 'close');
  text(ctx, `Clerks make a stall serve 40% faster. Wage $${20} / day each.`, x + 20, y + 68, 14, '#666');
  let rowY = y + 92;
  if (world.staff.length === 0) {
    text(ctx, 'No staff yet. Hire a clerk to speed up your busiest stall.', x + 20, rowY + 20, 15, '#888');
    rowY += 48;
  }
  for (const s of world.staff) {
    const stall = s.stall !== null && world.slots[s.stall] ? BUILDINGS[world.slots[s.stall].type].name : 'unassigned';
    ctx.fillStyle = '#fff';
    roundRect(ctx, x + 14, rowY, w - 28, 52, 8);
    ctx.fill();
    ctx.strokeStyle = '#cbb98f';
    ctx.lineWidth = 1;
    ctx.stroke();
    text(ctx, s.name, x + 28, rowY + 32, 17, '#222');
    text(ctx, `${stall} · $${s.wage}/day`, x + 180, rowY + 32, 14, '#666');
    button(ctx, x + w - 110, rowY + 8, 84, 36, 'Fire', true, 'fire', { staff: s.id });
    rowY += 62;
  }
  button(ctx, x + 20, y + h - 64, w - 40, 44, `Hire a clerk — $${CLERK_HIRE}`, world.money >= CLERK_HIRE, 'hire');
}

// ---- screens -----------------------------------------------------------------

function drawHeader(ctx, world) {
  ctx.fillStyle = '#20242e';
  ctx.fillRect(0, 0, VIEW.width, HEADER_H);
  text(ctx, `💰 $${Math.round(world.money)}`, 16, 42, 26, '#ffd23e');
  text(ctx, `Day ${world.day} / ${LAST_DAY}`, 210, 42, 20, '#fff');
  const w = WEATHERS[world.weather];
  text(ctx, `${w.icon} ${w.label}`, 340, 42, 18, '#cfe8ff');
  text(ctx, `Trending: ${BUILDINGS[world.trend].name}`, 480, 42, 16, '#ffb3c7');
  if (world.festival) text(ctx, '🎉 FESTIVAL ×2', 690, 42, 16, '#ffd23e');
  const worth = Math.round(world.worth());
  text(ctx, `Goal $${GOAL_WORTH}`, 850, 30, 13, '#aaa');
  ctx.fillStyle = '#444';
  ctx.fillRect(850, 38, 120, 10);
  ctx.fillStyle = '#2ecc71';
  ctx.fillRect(850, 38, Math.min(120, (120 * worth) / GOAL_WORTH), 10);
  const speeds = ['⏸', '1×', '2×', '3×'];
  let bx = 990;
  for (let i = 0; i < 4; i += 1) {
    const active = (i === 0 && world.paused) || (!world.paused && world.speed === i);
    ctx.fillStyle = active ? '#ffd23e' : '#3a4050';
    roundRect(ctx, bx, 14, 36, 36, 6);
    ctx.fill();
    text(ctx, speeds[i], bx + 18, 38, 15, active ? '#222' : '#fff', 'bold', 'center');
    hotspot(bx, 14, 36, 36, 'speed', { speed: i });
    bx += 42;
  }
  ctx.fillStyle = '#3a4050';
  roundRect(ctx, bx + 4, 14, 66, 36, 6);
  ctx.fill();
  text(ctx, `Staff ${world.staff.length}`, bx + 37, 38, 14, '#fff', 'bold', 'center');
  hotspot(bx + 4, 14, 66, 36, 'staff');
}

function drawPlaza(ctx, world) {
  ctx.fillStyle = '#79c25a';
  ctx.fillRect(0, HEADER_H, VIEW.width, ROAD_Y - HEADER_H);
  ctx.fillStyle = '#8bd165';
  for (let gx = 0; gx < 16; gx += 1) {
    for (let gy = 0; gy < 8; gy += 1) {
      if ((gx + gy) % 2 === 0) ctx.fillRect(gx * 80, HEADER_H + gy * 72, 80, 72);
    }
  }
  ctx.fillStyle = '#d9c9a3';
  ctx.fillRect(0, ROAD_Y - 26, VIEW.width, 26);
  for (let i = 0; i < world.slots.length; i += 1) {
    const col = i % SLOTS.cols;
    const row = Math.floor(i / SLOTS.cols);
    const r = slotRect(col, row);
    const stall = world.slots[i];
    ctx.fillStyle = '#e8dcc0';
    roundRect(ctx, r.x - 6, r.y - 6, r.w + 12, r.h + 12, 10);
    ctx.fill();
    if (!stall) {
      ctx.strokeStyle = '#a08c5a';
      ctx.lineWidth = 2;
      ctx.setLineDash([8, 6]);
      roundRect(ctx, r.x, r.y, r.w, r.h, 8);
      ctx.stroke();
      ctx.setLineDash([]);
      text(ctx, '+', r.x + r.w / 2, r.y + r.h / 2 + 8, 40, '#a08c5a', 'bold', 'center');
      text(ctx, 'BUILD', r.x + r.w / 2, r.y + r.h - 16, 13, '#a08c5a', 'bold', 'center');
    } else {
      drawStall(ctx, stall.type, r.x, r.y, r.w, r.h, stall.level);
      if (stall.queue.length > 0 || stall.serving) {
        const n = stall.queue.length + (stall.serving ? 1 : 0);
        ctx.fillStyle = 'rgba(32,36,46,0.85)';
        roundRect(ctx, r.x + r.w - 54, r.y + r.h - 26, 48, 18, 9);
        ctx.fill();
        text(ctx, `${n} in line`, r.x + r.w - 30, r.y + r.h - 13, 11, '#fff', 'bold', 'center');
      }
    }
    if (world.selected?.kind === 'slot' && world.selected.id === i) {
      ctx.strokeStyle = '#ffd23e';
      ctx.lineWidth = 4;
      roundRect(ctx, r.x - 6, r.y - 6, r.w + 12, r.h + 12, 10);
      ctx.stroke();
    }
    hotspot(r.x, r.y, r.w, r.h, 'slot', { slot: i });
  }
  const sorted = [...world.customers].sort((a, b) => a.y - b.y);
  for (const c of sorted) drawCustomer(ctx, c);
  for (const p of world.coins) {
    ctx.fillStyle = '#ffd23e';
    ctx.beginPath(); ctx.arc(p.x, p.y, 5, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#b8860b';
    ctx.lineWidth = 1;
    ctx.stroke();
  }
  for (const f of world.floats) {
    ctx.globalAlpha = Math.max(0, f.life);
    outlinedText(ctx, f.text, f.x, f.y, 18, f.color, 'bold', 'center');
    ctx.globalAlpha = 1;
  }
}

function drawRoad(ctx, world) {
  ctx.fillStyle = '#55565e';
  ctx.fillRect(0, ROAD_Y, VIEW.width, ROAD_H);
  ctx.fillStyle = '#f2c230';
  for (let x = 10; x < VIEW.width; x += 60) ctx.fillRect(x, ROAD_Y + ROAD_H / 2 - 3, 30, 6);
  ctx.fillStyle = '#3f4048';
  ctx.fillRect(0, ROAD_Y, VIEW.width, 4);
}

function drawFooter(ctx, world) {
  ctx.fillStyle = '#20242e';
  ctx.fillRect(0, FOOTER_Y, VIEW.width, VIEW.height - FOOTER_Y);
  const dayFrac = world.screen === 'play' ? Math.min(1, world.dayTime / DAY_LENGTH) : 0;
  ctx.fillStyle = '#444';
  ctx.fillRect(16, FOOTER_Y + 18, 220, 10);
  ctx.fillStyle = '#7ec8ff';
  ctx.fillRect(16, FOOTER_Y + 18, 220 * dayFrac, 10);
  text(ctx, 'Day progress', 16, FOOTER_Y + 44, 12, '#aaa');
  const msg = world.ticker[0] ?? 'Build a stall to welcome your first customers.';
  text(ctx, msg, 260, FOOTER_Y + 32, 15, '#ddd');
  text(ctx, `Served ${world.totals.served} · left ${world.totals.left} · rep ${world.reputation}`, 1080, FOOTER_Y + 32, 13, '#aaa', 'bold', 'right');
}

function drawTitle(ctx, world) {
  ctx.fillStyle = '#79c25a';
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  ctx.fillStyle = '#ffd98a';
  ctx.beginPath(); ctx.arc(1120, 110, 52, 0, Math.PI * 2); ctx.fill();
  const demo = ['lemonade', 'bakery', 'icecream', 'toy', 'flower'];
  for (let i = 0; i < 5; i += 1) {
    drawStall(ctx, demo[i], 90 + i * 230, 470, 200, 150, 1);
  }
  outlinedText(ctx, 'SUNNY CORNER', 640, 190, 72, '#fff', 'bold', 'center');
  outlinedText(ctx, 'MARKET', 640, 270, 72, '#ffd23e', 'bold', 'center');
  text(ctx, 'Build stalls. Serve customers. Grow rich by Day 10.', 640, 330, 22, '#fff', 'bold', 'center');
  ctx.fillStyle = '#2e7d32';
  roundRect(ctx, 490, 380, 300, 56, 12);
  ctx.fill();
  text(ctx, '▶  CLICK TO START', 640, 416, 22, '#fff', 'bold', 'center');
  hotspot(490, 380, 300, 56, 'start');
  text(ctx, 'Click a plot to build · Click a stall to upgrade · Hire clerks to serve faster', 640, 700, 16, '#fff', 'bold', 'center');
  text(ctx, `Goal: reach $${GOAL_WORTH} by the end of Day ${LAST_DAY}. Watch the weather — it moves demand.`, 640, 730, 16, '#fff', 'bold', 'center');
}

function drawProfit(ctx, world) {
  const day = world.ledger[world.ledger.length - 1];
  if (!day) return;
  const x = 390;
  const y = 150;
  const w = 500;
  const h = 430;
  panel(ctx, x, y, w, h);
  text(ctx, `Day ${day.day} complete`, x + 24, y + 44, 28, '#3a2c1a');
  const rows = [
    ['Revenue', `$${day.revenue}`, '#2e7d32'],
    ['Clerk wages', `-$${day.wages}`, '#c0392b'],
    ['Stall upkeep', `-$${day.upkeep}`, '#c0392b'],
    ['Customers served', `${day.served}`, '#444'],
    ['Customers who left', `${day.left}`, '#444'],
  ];
  let ry = y + 96;
  for (const [label, value, color] of rows) {
    text(ctx, label, x + 24, ry, 18, '#444');
    text(ctx, value, x + w - 24, ry, 18, color, 'bold', 'right');
    ry += 40;
  }
  ctx.strokeStyle = '#cbb98f';
  ctx.beginPath(); ctx.moveTo(x + 24, ry); ctx.lineTo(x + w - 24, ry); ctx.stroke();
  ry += 44;
  text(ctx, 'Net profit', x + 24, ry, 22, '#3a2c1a');
  text(ctx, `${day.net >= 0 ? '+' : ''}$${day.net}`, x + w - 24, ry, 22, day.net >= 0 ? '#2e7d32' : '#c0392b', 'bold', 'right');
  text(ctx, `Money now: $${Math.round(world.money)}`, x + 24, ry + 40, 16, '#666');
  button(ctx, x + 24, y + h - 70, w - 48, 48, `Start Day ${world.day + 1}  →`, true, 'nextDay');
}

function drawFinal(ctx, world) {
  const r = world.rating();
  const x = 390;
  const y = 140;
  const w = 500;
  const h = 470;
  panel(ctx, x, y, w, h);
  text(ctx, 'Ten days done!', x + 24, y + 44, 28, '#3a2c1a');
  outlinedText(ctx, r.title, x + w / 2, y + 110, 40, '#e67e22', 'bold', 'center');
  text(ctx, r.line, x + w / 2, y + 146, 16, '#666', 'bold', 'center');
  const rows = [
    ['Net worth', `$${Math.round(world.worth())}`],
    ['Total revenue', `$${world.totals.revenue}`],
    ['Customers served', `${world.totals.served}`],
    ['Customers who left', `${world.totals.left}`],
  ];
  let ry = y + 200;
  for (const [label, value] of rows) {
    text(ctx, label, x + 24, ry, 18, '#444');
    text(ctx, value, x + w - 24, ry, 18, '#222', 'bold', 'right');
    ry += 40;
  }
  button(ctx, x + 24, y + h - 70, w - 48, 48, 'Play again', true, 'restart');
}

function drawOver(ctx, world) {
  const x = 390;
  const y = 200;
  const w = 500;
  const h = 300;
  panel(ctx, x, y, w, h);
  text(ctx, 'Bankrupt!', x + w / 2, y + 60, 36, '#c0392b', 'bold', 'center');
  text(ctx, `The market ran out of money on Day ${world.day}.`, x + w / 2, y + 110, 17, '#444', 'bold', 'center');
  text(ctx, 'Build cheaper stalls first, and watch the upkeep.', x + w / 2, y + 140, 15, '#666', 'bold', 'center');
  button(ctx, x + 24, y + h - 70, w - 48, 48, 'Try again', true, 'restart');
}

export function draw(ctx, world) {
  hotspots.length = 0;
  ctx.clearRect(0, 0, VIEW.width, VIEW.height);
  if (world.screen === 'title') {
    drawTitle(ctx, world);
    return;
  }
  drawHeader(ctx, world);
  drawPlaza(ctx, world);
  drawRoad(ctx, world);
  drawFooter(ctx, world);
  if (world.buildMenu !== null) drawBuildMenu(ctx, world, world.buildMenu);
  if (world.selected?.kind === 'slot' && world.slots[world.selected.id]) drawStallPanel(ctx, world, world.selected.id);
  if (world.selected?.kind === 'customer') drawCustomerCard(ctx, world);
  if (world.staffPanel) drawStaffPanel(ctx, world);
  if (world.screen === 'profit') drawProfit(ctx, world);
  if (world.screen === 'final') drawFinal(ctx, world);
  if (world.screen === 'over') drawOver(ctx, world);
}
