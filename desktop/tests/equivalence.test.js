'use strict';
// Behavior-equivalence suite: runs the frozen upstream v2.12.8 build ("baseline") and the
// current web/ build ("web") in identical deterministic headless sandboxes, then requires
// tick-for-tick identical state snapshots (save, pet, room, panel, drag).

const test = require('node:test');
const assert = require('node:assert');
const { createGame } = require('./harness/game');
const { mulberry32 } = require('./harness/env');

const NAMING = `(() => {
  g.hue = 7; g.gender = 0; g.name = '桃冻';
  g.stage = 'name'; arrive(g, now); show(''); save(g);
  settle('rug', true); pet.untilWake = now + 10 * 60000; pet.nextTalk = t + 4200;
  happy(true, 'name'); sound('hop'); flare(238, 254);
})()`;

function servePlate(which, x, y, surface, food) {
  return `(() => {
    const p = g['${which}'];
    if (p.food) return false;
    dockDish(p, 'room', ${x}, ${y}); p.surface = '${surface}'; p.dirty = false;
    g.stock.veg = '${food}'; return serve('veg', '${which}');
  })()`;
}

function liveGame(mode, seed = 42) {
  const game = createGame(mode, { seed });
  game.run(NAMING);
  game.step(30);
  return game;
}

function assertSame(tag, a, b) {
  let first = -1;
  for (let i = 0; i < a.length; i++) if (a[i] !== b[i]) { first = i; break; }
  if (first < 0) return;
  const x = a[first], y = b[first];
  let i = 0;
  while (i < x.length && x[i] === y[i]) i++;
  assert.fail(`${tag}: snapshots differ at #${first} (t≈${JSON.parse(x).t})\n  baseline: ${x.slice(Math.max(0, i - 100), i + 120)}\n  web:      ${y.slice(Math.max(0, i - 100), i + 120)}`);
}

function assertKernelRan(game, { started = 0, completed = 0, cancelled = 0 } = {}) {
  const info = JSON.parse(game.run('JSON.stringify(Npc.inspect())'));
  assert.ok(info.stats.started >= started, `kernel started=${info.stats.started} < ${started}`);
  assert.ok(info.stats.completed >= completed, `kernel completed=${info.stats.completed} < ${completed}`);
  assert.ok(info.stats.cancelled >= cancelled, `kernel cancelled=${info.stats.cancelled} < ${cancelled}`);
  return info;
}

test('boot: initial state is identical to the upstream baseline', () => {
  for (const seed of [1, 42, 99]) {
    assert.strictEqual(
      createGame('web', { seed }).snapshot(),
      createGame('baseline', { seed }).snapshot(),
      `seed ${seed}`,
    );
  }
});

for (const seed of [42, 7, 1234]) {
  test(`idle: 10 min of autonomous life matches baseline (seed ${seed})`, () => {
    const snaps = { baseline: [], web: [] };
    for (const mode of ['baseline', 'web']) {
      const game = liveGame(mode, seed);
      for (let i = 0; i < 10 * 60 * 60; i++) {
        game.step(1);
        if (i % 30 === 0) snaps[mode].push(game.snapshot());
      }
      snaps[mode].push(game.snapshot());
    }
    assertSame('idle', snaps.baseline, snaps.web);
  });
}

test('meal: served plate on the floor -> approach, dwell 950ms, eat, cooldown', () => {
  const snaps = {};
  for (const mode of ['baseline', 'web']) {
    const game = liveGame(mode, 42);
    assert.strictEqual(game.run(servePlate('plate', 239, 273, 'floor', 'tomato')), true);
    const out = [];
    for (let i = 0; i < 15 * 60; i++) { game.step(1); out.push(game.snapshot()); }
    snaps[mode] = out;
    const states = new Set(out.map(s => JSON.parse(s).pet.at));
    assert.ok(states.has('dine'), 'pet should walk over and sit down to dine');
    const last = JSON.parse(out[out.length - 1]);
    assert.strictEqual(last.g.plate.food, '');
    assert.strictEqual(last.g.plate.dirty, true);
    assert.strictEqual(last.room.mealMove, false);
    if (mode === 'web') assertKernelRan(game, { started: 1, completed: 1 });
  }
  assertSame('meal-on-floor', snaps.baseline, snaps.web);
});

for (const [surface, x, y] of [['counter', 231, 142], ['chair', 293, 280], ['nest', 450, 300], ['desk', 381, 220], ['board', 200, 150]]) {
  test(`meal: plate on ${surface} picks the matching dining spot like baseline`, () => {
    const snaps = {};
    for (const mode of ['baseline', 'web']) {
      const game = liveGame(mode, 42);
      assert.strictEqual(game.run(servePlate('plate', x, y, surface, 'tomato')), true);
      const out = [];
      for (let i = 0; i < 15 * 60; i++) { game.step(1); out.push(game.snapshot()); }
      snaps[mode] = out;
      const last = JSON.parse(out[out.length - 1]);
      assert.strictEqual(last.g.plate.food, '', `${surface} plate should be eaten`);
    }
    assertSame('meal-' + surface, snaps.baseline, snaps.web);
  });
}

test('meal: pet hidden in the fridge comes out through the door first', () => {
  const snaps = {};
  for (const mode of ['baseline', 'web']) {
    const game = liveGame(mode, 42);
    game.run("settle('fridge', true)");
    assert.strictEqual(game.run(servePlate('plate', 239, 273, 'floor', 'tomato')), true);
    const out = [];
    for (let i = 0; i < 15 * 60; i++) { game.step(1); out.push(game.snapshot()); }
    snaps[mode] = out;
    assert.strictEqual(JSON.parse(out[out.length - 1]).g.plate.food, '');
  }
  assertSame('meal-hidden', snaps.baseline, snaps.web);
});

const INTERRUPTIONS = {
  // meal-on-plate starts, gets cancelled by its guard and never completes (stale cleanup runs on the next tick)
  'plate removed mid-approach': {
    expect: { started: 1, completed: 0, cancelled: 1 },
    run: (game, step) => {
      step(Math.round(3.6 * 60));
      game.run("(() => { dockDish(g.plate, 'drawer'); g.dishDrawerOpen = false; save(g); })()");
      step(60 * 12);
    },
  },
  'fridge panel opened mid-approach': {
    expect: { started: 1, completed: 1, cancelled: 1 },
    run: (game, step) => {
      step(Math.round(3.4 * 60));
      game.clickRoom(94, 198); step(30);
      step(60 * 2);
      game.clickModal(400, 200); step(30);
      step(60 * 10);
    },
  },
  // illness makes legacy routine return before the preempt point, so the behavior waits instead of cancelling,
  // then finishes eating once healed — identical in both builds.
  'ill mid-approach then healed': {
    expect: { started: 1, completed: 1, cancelled: 0 },
    run: (game, step) => {
      step(Math.round(3.4 * 60));
      game.run('(() => { g.ill = now; g.until = now + DAY; save(g); })()');
      step(60 * 4);
      game.run('(() => { g.ill = 0; g.until = 0; save(g); })()');
      step(60 * 10);
    },
  },
  'pet dragged away mid-approach': {
    expect: { started: 1, completed: 1, cancelled: 1 },
    run: (game, step) => {
      step(Math.round(3.4 * 60));
      game.dragRoom(239, 260, 200, 300, { steps: 8 });
      step(60 * 12);
    },
  },
  // the running script takes the in-behavior "restart on a different plate" branch and finishes on plate2.
  'target plate replaced by another served earlier': {
    expect: { started: 1, completed: 1, cancelled: 0 },
    run: (game, step) => {
      step(60);
      game.run(servePlate('plate2', 300, 330, 'floor', 'apple'));
      step(Math.round(2.8 * 60));
      step(60);
      game.run("(() => { dockDish(g.plate, 'drawer'); g.dishDrawerOpen = false; save(g); })()");
      step(60 * 12);
    },
  },
};

for (const [name, spec] of Object.entries(INTERRUPTIONS)) {
  test(`interrupt: ${name} matches baseline tick-for-tick`, () => {
    const snaps = {};
    for (const mode of ['baseline', 'web']) {
      const game = liveGame(mode, 42);
      assert.strictEqual(game.run(servePlate('plate', 239, 273, 'floor', 'tomato')), true);
      const out = [];
      const step = (n = 1) => { for (let i = 0; i < n; i++) { game.step(1); out.push(game.snapshot()); } };
      spec.run(game, step);
      snaps[mode] = out;
      if (mode === 'web') assertKernelRan(game, spec.expect);
    }
    assertSame('interrupt:' + name, snaps.baseline, snaps.web);
  });
}

test('fuzz: seeded random player events stay identical for 6 minutes across seeds', () => {
  const DT = 1000 / 60;
  const DAY_START = Date.UTC(2026, 5, 15, 0, 0, 0);

  function fuzz(mode, seed) {
    const game = createGame(mode, { seed });
    game.run(NAMING);
    game.step(10);
    const rng = mulberry32(seed * 7919 + 13);
    const snaps = [];
    const total = 6 * 60000;
    let elapsed = 0, frames = 0, nextEvent = 2500 + rng() * 3000, pendingClose = -1;
    let day = 0;
    const counts = {};
    while (elapsed < total) {
      game.step(1); frames++; elapsed += DT;
      if (frames % 30 === 0) snaps.push(game.snapshot());
      if (pendingClose >= 0 && elapsed >= pendingClose) { game.clickModal(400, 200); pendingClose = -1; }
      if (elapsed < nextEvent) continue;
      nextEvent = elapsed + 2500 + rng() * 7000;
      const pick = Math.floor(rng() * 8);
      counts[pick] = (counts[pick] || 0) + 1;
      if (pick === 0) { // serve a plate
        const which = rng() < 0.5 ? 'plate' : 'plate2';
        const x = 200 + Math.floor(rng() * 80), y = 258 + Math.floor(rng() * 45);
        game.run(servePlate(which, x, y, 'floor', 'tomato'));
      } else if (pick === 1) { // clear plates (leaves mealMove set on purpose: stale-cleanup path)
        game.run("(() => { for (const k of dishes) dockDish(g[k], 'drawer', g[k].x || 0, g[k].y || 0); save(g); })()");
      } else if (pick === 2) { // open the fridge panel, auto-close shortly after
        game.clickRoom(94, 198); pendingClose = elapsed + 900;
      } else if (pick === 3) { // drag the pet somewhere on the rug
        const st = JSON.parse(game.run('JSON.stringify({ at: pet.at, x: pet.x, y: pet.y, hidden: !!pet.hidden })'));
        if (!st.hidden && st.at !== 'sleep') {
          const tx = 210 + Math.floor(rng() * 60), ty = 285 + Math.floor(rng() * 25);
          game.dragRoom(st.x, st.y - 14, tx, ty, { steps: 8 });
          elapsed += 9 * DT; frames += 9;
        }
      } else if (pick === 4) { // fall ill / recover
        game.run('g.ill ? (g.ill = 0, g.until = 0) : (g.ill = now, g.until = now + DAY); save(g)');
      } else if (pick === 5) { // jump forward to late night (monotonic)
        game.clock.wall = Math.max(game.clock.wall, DAY_START + day * 86400000 + 23.5 * 3600000);
      } else if (pick === 6) { // jump forward to next morning (monotonic)
        day += 1;
        game.clock.wall = Math.max(game.clock.wall, DAY_START + day * 86400000 + 8.5 * 3600000);
      } else if (pick === 7) { // toggle pomodoro
        game.run('toggleStudy()');
      }
    }
    snaps.push(game.snapshot());
    return { snaps, counts, game };
  }

  for (const seed of [1, 2, 3, 4]) {
    const a = fuzz('baseline', seed);
    const b = fuzz('web', seed);
    assert.strictEqual(a.snaps.length, b.snaps.length);
    assertSame('fuzz seed ' + seed, a.snaps, b.snaps);
    for (let i = 1; i < 8; i++) assert.ok((b.counts[i] || 0) > 0, `fuzz seed ${seed} never fired event ${i}`);
    const info = JSON.parse(b.game.run('JSON.stringify(Npc.inspect())'));
    assert.ok(info.stats.started > 0, 'kernel behaviors should have run during fuzz');
    assert.ok(info.stats.completed > 0);
  }
});
