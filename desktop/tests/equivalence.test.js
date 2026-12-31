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

function pressKey(game, key) {
  for (const fn of game.env.docListeners.get('keydown') || []) {
    fn({ key, code: '', repeat: false, isComposing: false, ctrlKey: false, altKey: false, metaKey: false, preventDefault() {} });
  }
}

// Pointer drag while a modal panel is open: paperView maps client coords 1:1 to 464x400.
function dragModal(game, x0, y0, x1, y1, { steps = 8, framesPerStep = 1 } = {}) {
  game.pointer('pointerdown', x0, y0);
  for (let i = 1; i <= steps; i++) {
    game.step(framesPerStep);
    game.pointer('pointermove', x0 + (x1 - x0) * i / steps, y0 + (y1 - y0) * i / steps);
  }
  game.step(framesPerStep);
  game.pointer('pointerup', x1, y1);
  return game;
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
    assert.strictEqual(info.stats.unhandled, 0, 'every stimulus emitted during fuzz should be handled by a reflex');
  }
});

// ---------------------------------------------------------------------------
// Branches migrated from the legacy routine() into kernel rules (web/js/mods/*).
// Each scenario pins one rule to the baseline tick-for-tick.

test('modules: all rule modules booted and rules registered in legacy routine order', () => {
  const game = createGame('web', { seed: 1 });
  const mods = JSON.parse(game.run('JSON.stringify(Modules.list())')).map(m => m.id);
  assert.deepStrictEqual(mods, [
    'legacy-world', 'nav', 'npc-core', 'pet-affect', 'pet-core', 'kitchen', 'pet-meal',
    'pet-ball', 'pet-activity', 'pet-sleep', 'pet-listen', 'pet-idle', 'pet-eat',
    'pet-bath', 'pet-hurt', 'dishes', 'pet-touch', 'ui-panels', 'room-fixtures', 'room-items', 'study',
  ]);
  const info = JSON.parse(game.run('JSON.stringify(Npc.inspect())'));
  assert.deepStrictEqual(info.systems, [
    'ball-landing', 'ambient-blink', 'motion', 'activity-progress', 'ambient-talk',
  ]);
  assert.deepStrictEqual(info.behaviors, [
    'awake-guard', 'drag-guard', 'listen', 'nap-tucked', 'ill-guard',
    'fridge-hidden-guard', 'sleep-nest', 'meal-stale', 'meal-on-plate',
    'walk-guard', 'busy-guard', 'bedtime', 'idle-gate', 'idle-pick',
  ]);
  assert.deepStrictEqual(info.reflexes, [
    'tap-stove', 'tap-oven', 'pan-off', 'pickup-food', 'drop-food', 'drag-food',
    'throw-ball', 'recall-tap', 'drag-ball', 'drop-ball', 'eat-reaction',
    'tap-bath', 'tap-soap', 'cloth-on', 'duck-on',
    'drop-glass', 'drop-dish', 'drop-puddle', 'tap-sink', 'pickup-plate', 'pickup-glass',
    'pickup-puddle', 'tap-cab', 'drag-glass', 'drag-dish',
    'knife-on', 'pet-crush', 'tap-pet', 'drop-pet', 'refuse-touch', 'drag-pet-start',
    'tap-fridge', 'fridge-tap', 'paper-tap', 'seal-tap', 'reply-tap', 'panel-close',
    'open-paper', 'open-seal', 'letter-drop', 'paper-ink', 'fridge-panel-drop',
    'fridge-drag-take', 'submit-name', 'pick-gender', 'escape',
    'room-tap', 'dial', 'pickup', 'return-tap', 'player-drop', 'toggle-study',
  ]);
});

test('ball: landing resolves as catch or rest exactly like baseline', () => {
  for (const [name, volley] of [
    ['catch', '{ start: t, from: [239, 273], to: [239, 266], back: [239, 273], catching: true, duration: 400, lift: 10 }'],
    ['miss', '{ start: t, from: [200, 300], to: [400, 380], back: [200, 300], catching: true, duration: 400, lift: 10 }'],
  ]) {
    const snaps = {};
    for (const mode of ['baseline', 'web']) {
      const game = liveGame(mode, 42);
      game.run(`room.volley = ${volley}; pet.jump = 0;`);
      const out = [];
      for (let i = 0; i < 3 * 60; i++) { game.step(1); out.push(game.snapshot()); }
      snaps[mode] = out;
      const sawJump = out.some(s => { const j = JSON.parse(s); return j.pet.jump > j.t; });
      assert.strictEqual(sawJump, name === 'catch', `${name}: jump expectation`);
      if (mode === 'web') assertKernelRan(game);
    }
    assertSame('ball ' + name, snaps.baseline, snaps.web);
  }
});

test('activity: drawing finishes after 7400ms, same trace as baseline', () => {
  const snaps = {};
  for (const mode of ['baseline', 'web']) {
    const game = liveGame(mode, 42);
    game.run("activity('draw', true)");
    const out = [];
    for (let i = 0; i < 10 * 60; i++) { game.step(1); out.push(game.snapshot()); }
    snaps[mode] = out;
    const states = out.map(s => JSON.parse(s).pet.at);
    assert.ok(states.includes('draw'));
    const last = JSON.parse(out[out.length - 1]);
    assert.strictEqual(last.pet.at, 'rest');
    assert.strictEqual(last.room.running, '');
    assert.ok(last.g.canvas.progress >= 1);
  }
  assertSame('activity-draw', snaps.baseline, snaps.web);
});

test('activity: toy play throws the ball after 750ms, same trace as baseline', () => {
  const snaps = {};
  for (const mode of ['baseline', 'web']) {
    const game = liveGame(mode, 42);
    game.run("flatLayout('ball', 239, 268, 'floor'); activity('toy', true)");
    const out = [];
    for (let i = 0; i < 8 * 60; i++) { game.step(1); out.push(game.snapshot()); }
    snaps[mode] = out;
    const last = JSON.parse(out[out.length - 1]);
    assert.notDeepStrictEqual(last.g.layout.ball, [239, 268], 'ball should have been thrown');
  }
  assertSame('activity-toy', snaps.baseline, snaps.web);
});

test('listen: finishes on its timer and returns to the rug', () => {
  const snaps = {};
  for (const mode of ['baseline', 'web']) {
    const game = liveGame(mode, 42);
    game.run('seated(); pet.nextAct = t + 250; pet.listenUntil = now + 250;');
    const out = [];
    for (let i = 0; i < 3 * 60; i++) { game.step(1); out.push(game.snapshot()); }
    snaps[mode] = out;
    const states = out.map(s => JSON.parse(s).pet.at);
    assert.strictEqual(states[0], 'listen');
    assert.ok(states.includes('rug'));
  }
  assertSame('listen', snaps.baseline, snaps.web);
});

test('idle: hidden pet walks to the door when its timer expires', () => {
  const snaps = {};
  for (const mode of ['baseline', 'web']) {
    const game = liveGame(mode, 42);
    game.run("settle('fridge', true); pet.nextAct = t - 1;");
    const out = [];
    for (let i = 0; i < 3 * 60; i++) { game.step(1); out.push(game.snapshot()); }
    snaps[mode] = out;
    const first = JSON.parse(out[0]);
    assert.strictEqual(first.pet.at, 'door');
    assert.strictEqual(first.pet.hidden, false);
  }
  assertSame('hidden-door', snaps.baseline, snaps.web);
});

test('idle: pomodoro makes the pet sit at study', () => {
  const snaps = {};
  for (const mode of ['baseline', 'web']) {
    const game = liveGame(mode, 42);
    game.run('toggleStudy(); pet.nextAct = t - 1;');
    const out = [];
    for (let i = 0; i < 4 * 60; i++) { game.step(1); out.push(game.snapshot()); }
    snaps[mode] = out;
    assert.strictEqual(JSON.parse(out[0]).pet.at, 'study');
  }
  assertSame('study', snaps.baseline, snaps.web);
});

test('sleep: bedtime -> nap -> wake on time -> letter arrives', () => {
  const snaps = {};
  for (const mode of ['baseline', 'web']) {
    const game = liveGame(mode, 42);
    game.clock.wall = Date.UTC(2026, 5, 15, 23, 30, 0);
    game.run('g.outbox = [{ sent: now - 1000, id: 0 }]; pet.nextAct = t - 1; save(g)');
    const out = [];
    for (let i = 0; i < 300; i++) { game.step(1); out.push(game.snapshot()); }
    const mid = JSON.parse(out[out.length - 1]);
    assert.strictEqual(mid.pet.at, 'sleep');
    assert.ok(mid.g.napUntil > 0);
    game.clock.wall += 31 * 60000;
    for (let i = 0; i < 240; i++) { game.step(1); out.push(game.snapshot()); }
    snaps[mode] = out;
    const last = JSON.parse(out[out.length - 1]);
    assert.strictEqual(last.g.napUntil, 0);
    assert.strictEqual(last.g.letters.length, 1);
    assert.strictEqual(last.pet.at, 'bed');
  }
  assertSame('sleep-cycle', snaps.baseline, snaps.web);
});

// ---------------------------------------------------------------------------
// Player interactions migrated to stimuli + reflex scripts (pet:ate, player:tap-pet,
// player:drop-pet, player:throw-ball). Same setup code drives both builds.

test('interaction: feeding the pet matches baseline (hand, drink, cup, listening, egg)', () => {
  const snaps = {};
  for (const mode of ['baseline', 'web']) {
    const game = liveGame(mode, 42);
    const out = [];
    const step = n => { for (let i = 0; i < n; i++) { game.step(1); out.push(game.snapshot()); } };
    const state = () => JSON.parse(game.snapshot());

    game.run("putDown('solid', pet.x, pet.y - 13, false, null)");   // 手上喂番茄
    step(45);
    let s = state();
    assert.ok(s.g.meal > 0);
    assert.strictEqual(s.g.habits.bare, 1);   // 手上喂：care(hand)
    assert.strictEqual(s.pet.at, 'rest');

    game.run("putDown('liquid', pet.x, pet.y - 13, false, null)");  // 喝牛奶/果汁
    step(45);
    s = state();
    assert.ok(s.g.drink > 0);
    assert.strictEqual(s.g.habits.bare, 1);   // 饮品不算手喂

    game.run("g.tumbler.full = true; glassDrop(pet.x, pet.y - 10, true, 'pet')");  // 满杯喂水
    step(45);
    s = state();
    assert.strictEqual(s.g.tumbler.full, false);
    assert.ok(s.g.drink > 0);
    assert.strictEqual(s.g.habits.bare, 1);

    game.run('seated(); pet.nextAct = t + 60000; pet.listenUntil = now + 60000'); step(3);
    game.run("feed('fruit')");                // 听书时喂：不打断
    step(45);
    s = state();
    assert.strictEqual(s.pet.at, 'listen');
    assert.strictEqual(s.g.habits.bare, 2);
    game.run('finishListen()'); step(90);

    game.run("putDown('egg0', pet.x, pet.y - 13, false, null)");    // 生蛋→生病→呆住
    step(60);
    s = state();
    assert.ok(s.g.ill > 0);
    assert.strictEqual(s.pet.at, 'still');

    snaps[mode] = out;
    if (mode === 'web') {
      const info = assertKernelRan(game);
      assert.ok(info.stats.stimuli >= 5, 'stimuli: ' + info.stats.stimuli);
      assert.ok(info.reflexes.includes('eat-reaction'));
    }
  }
  assertSame('feeding', snaps.baseline, snaps.web);
});

test('interaction: tapping the pet matches baseline in every state', () => {
  const snaps = {};
  for (const mode of ['baseline', 'web']) {
    const game = liveGame(mode, 42);
    const out = [];
    const step = n => { for (let i = 0; i < n; i++) { game.step(1); out.push(game.snapshot()); } };
    const state = () => JSON.parse(game.snapshot());
    const tapPet = () => {
      const p = JSON.parse(game.run('JSON.stringify([pet.x, pet.y])'));
      game.clickRoom(p[0], p[1] - 14);
    };

    tapPet(); step(60);                          // 普通轻拍：开心 + 说话
    assert.strictEqual(state().pet.at, 'rug');

    game.run('seated(); pet.nextAct = t + 60000; pet.listenUntil = now + 60000'); step(3);
    tapPet(); step(60);                          // 听书时轻拍：结束听书回垫子
    assert.notStrictEqual(state().pet.at, 'listen');

    game.run("pet.at = 'sleep'; pet.move = null; pet.x = 445; pet.y = 308; g.napUntil = now + 600000;"); step(3);
    tapPet(); step(60);                          // 窝里轻拍：戳醒
    assert.strictEqual(state().g.napUntil, 0);

    game.run('g.heatAt = now; hot(true);'); step(2);
    tapPet(); step(30);                          // 锅热：关火
    assert.strictEqual(state().g.heatAt, 0);

    game.run("room.wet = true; pet.at = 'bath'; pet.move = null; pet.x = 53; pet.y = 289;"); step(2);
    tapPet(); step(30);                          // 洗澡：关水
    assert.strictEqual(state().room.wet, false);

    game.run('g.refuses = true; g.refusedAt = now; g.moves = [now];'); step(2);
    game.run("press('pet',0,0)"); step(60);      // 闹别扭：跑开（命名后真实点击在 onDown 就会被 refusedTouch 拦下，这里直接走 press）
    assert.strictEqual(state().g.refuses, true);
    game.run('g.refuses = false; g.moves = []; delete g.refusedAt;'); step(2);

    game.run('g.ill = now; g.until = now + 24 * 3600 * 1000;'); step(2);
    tapPet(); step(30);                          // 生病：冒气，无状态变化
    assert.ok(state().g.ill > 0);
    game.run('g.ill = 0; g.until = 0;'); step(2);

    game.run("settle('door');"); step(2);
    tapPet(); step(60);                          // 走路途中：停下
    assert.strictEqual(state().pet.move, null);

    snaps[mode] = out;
    if (mode === 'web') {
      const info = assertKernelRan(game);
      assert.ok(info.stats.stimuli >= 8, 'tap stimuli: ' + info.stats.stimuli);
      assert.ok(info.reflexes.includes('tap-pet'));
    }
  }
  assertSame('tap-pet states', snaps.baseline, snaps.web);
});

test('interaction: dropping the pet around the room matches baseline', () => {
  const snaps = {};
  for (const mode of ['baseline', 'web']) {
    const game = liveGame(mode, 42);
    const out = [];
    const step = n => { for (let i = 0; i < n; i++) { game.step(1); out.push(game.snapshot()); } };
    const state = () => JSON.parse(game.snapshot());
    const drop = (x, y) => { game.run(`putDown('pet', ${x}, ${y}, false, null)`); };

    drop(239, 273); step(60);                    // 放回垫子
    assert.strictEqual(state().pet.at, 'rest');

    game.run("(()=>{const [cx,cy]=place('chair');putDown('pet',cx,cy,false,null)})()"); step(60);
    assert.strictEqual(state().pet.at, 'listen');   // 椅子→听书

    drop(53, 289); step(60);                     // 浴缸→洗澡位
    assert.strictEqual(state().pet.at, 'bath');

    drop(445, 308); step(60);                    // 床→窝
    assert.strictEqual(state().pet.at, 'sleep');
    assert.ok(state().g.napUntil > 0);

    drop(190, 380); step(60);                    // 画板→画画
    assert.strictEqual(state().pet.at, 'draw');

    drop(94, 198); step(60);                     // 冰箱→躲进去
    assert.strictEqual(state().pet.hidden, true);

    drop(239, 273); step(60);                    // 冰箱里被放回垫子：出来
    assert.strictEqual(state().pet.hidden, false);

    game.run(servePlate('plate', 239, 300, 'floor', 'tomato'));
    drop(239, 300); step(60);                    // 放在有饭的盘子上：坐下吃
    assert.strictEqual(state().g.plate.food, '');
    assert.ok(state().g.meal > 0);

    game.run(servePlate('plate2', 250, 230, 'desk', 'fruit'));
    drop(250, 230); step(60);                    // 书桌上的盘子：坐椅子吃（吃完回 rest）
    assert.strictEqual(state().g.plate2.food, '');
    assert.strictEqual(state().pet.at, 'rest');

    drop(238, 128); step(30);                    // 炉灶→跳上锅（开火）
    assert.strictEqual(state().pet.at, 'pan');
    assert.ok(state().g.heatAt > 0);
    game.run('panOff()'); step(90);

    drop(520, 320); step(60);                    // 窝后缝隙→挪到窝边
    assert.strictEqual(state().pet.at, 'rest');

    game.run('snuggle(); g.refuses = true;'); step(2);
    drop(239, 273); step(60);                    // 闹别扭时从窝里放下：叫醒 + 跑开
    assert.strictEqual(state().g.napUntil, 0);
    assert.strictEqual(state().g.refuses, true);

    game.run("g.refuses = false; g.moves = []; delete g.refusedAt; g.ill = now; g.until = now + 24 * 3600 * 1000;");
    step(2);
    drop(94, 198); step(30);                     // 生病时放到冰箱前：不躲进去
    assert.strictEqual(state().pet.hidden, false);
    assert.strictEqual(state().pet.at !== 'fridge', true);

    snaps[mode] = out;
    if (mode === 'web') {
      const info = assertKernelRan(game);
      assert.ok(info.stats.stimuli >= 10, 'drop stimuli: ' + info.stats.stimuli);
      assert.ok(info.reflexes.includes('drop-pet'));
    }
  }
  assertSame('drop-pet destinations', snaps.baseline, snaps.web);
});

test('interaction: tapping the ball throws / recalls / rolls like baseline', () => {
  const snaps = {};
  for (const mode of ['baseline', 'web']) {
    const game = liveGame(mode, 42);
    const out = [];
    const step = n => { for (let i = 0; i < n; i++) { game.step(1); out.push(game.snapshot()); } };
    const state = () => JSON.parse(game.snapshot());
    const tapBall = () => {
      const b = JSON.parse(game.run('JSON.stringify(ballPos())'));
      game.clickRoom(b[0], b[1] - 7);
    };

    tapBall();                                   // 空着的小冻→把球抛给它
    assert.notStrictEqual(state().room.volley, null);
    step(90);                                    // 接球后弹回
    assert.ok(out.some(x => JSON.parse(x).pet.jump > 0), 'pet caught the ball');
    assert.strictEqual(state().room.volley, null);

    game.run("launchBall([239,273],[200,300],false);"); step(2);
    game.run("press('ball',0,0)"); step(30);     // 球飞着时按球→收球
    assert.strictEqual(state().room.volley, null);

    game.run('seated(); pet.nextAct = t + 60000; pet.listenUntil = now + 60000'); step(3);
    tapBall();                                   // 听书时按球→滚到一旁
    assert.notStrictEqual(state().room.volley, null);
    step(60);

    snaps[mode] = out;
    if (mode === 'web') {
      const info = assertKernelRan(game);
      assert.ok(info.stats.stimuli >= 3, 'ball stimuli: ' + info.stats.stimuli);
      assert.ok(info.reflexes.includes('throw-ball'));
    }
  }
  assertSame('throw-ball', snaps.baseline, snaps.web);
});

test('meal: a refusing pet reconciles with the player by eating a served plate', () => {
  const snaps = {};
  for (const mode of ['baseline', 'web']) {
    const game = liveGame(mode, 42);
    game.run('g.refuses = true; g.refusedAt = now; g.moves = [now];');
    assert.ok(game.run(servePlate('plate', 239, 300, 'floor', 'tomato')));
    const out = [];
    for (let i = 0; i < 5 * 60; i++) { game.step(1); out.push(game.snapshot()); }
    const s = JSON.parse(out[out.length - 1]);
    assert.strictEqual(s.g.refuses, false);
    assert.ok(s.g.meal > 0);
    assert.ok(s.g.plate.dirty);
    assert.ok(s.room.heart, 'celebratePeace heart pending');
    assert.strictEqual(s.pet.smile > s.t, true);
    snaps[mode] = out;
    if (mode === 'web') assertKernelRan(game, { started: 1, completed: 1 });
  }
  assertSame('reconcile', snaps.baseline, snaps.web);
});

// ---------------------------------------------------------------------------
// Remaining interactions migrated to domain modules (room-fixtures, ui-panels,
// pet-bath, dishes, kitchen, room-items, pet-hurt, gesture stimuli).

test('fixtures: tapping room objects matches baseline', () => {
  const snaps = {};
  for (const mode of ['baseline', 'web']) {
    const game = liveGame(mode, 42);
    const out = [];
    const step = n => { for (let i = 0; i < n; i++) { game.step(1); out.push(game.snapshot()); } };
    const tap = (k, x = 0, y = 0) => { game.run(`press(${JSON.stringify(k)}, ${x}, ${y})`); step(20); };

    tap('lamp'); tap('window'); tap('picture'); tap('radio'); tap('radio');
    tap('pillow'); tap('pillow'); tap('drawer'); tap('drawer');
    tap('chime'); tap('flowers', 301, 386); tap('flowers', 301, 386);
    tap('potted', 146, 384); tap('potted', 146, 384);
    tap('shelf'); tap('board'); tap('coaster');
    game.run('g.lightDial = 0.5'); tap('clock');
    tap('window');

    game.run("settle('chair', true)"); step(2);
    tap('book0'); tap('book0'); tap('books');
    game.run("settle('draw', true)"); step(2);
    tap('sketch'); tap('sketch');
    game.run("settle('rug', true)"); step(2);
    tap('sketch');

    game.run("settle('sleep', true)"); step(2);
    tap('bed');

    tap('calendar'); tap('floor');          // 打开日历面板 → 面板任意处关闭
    tap('fridge'); tap('door');             // 开关冰箱面板
    tap('timer'); tap('timer');             // 番茄钟开/关
    game.run("settle('chair', true)"); step(2);
    tap('chair');
    tap('counter'); tap('floor'); tap('desk'); tap('basin');   // 兜底：只 save

    snaps[mode] = out;
    if (mode === 'web') {
      const info = assertKernelRan(game);
      assert.ok(info.stats.stimuli >= 30, 'fixture stimuli: ' + info.stats.stimuli);
      assert.ok(info.reflexes.includes('room-tap'));
    }
  }
  assertSame('fixtures', snaps.baseline, snaps.web);
});

test('bath: taps, soap and cloth/duck drops match baseline', () => {
  const snaps = {};
  for (const mode of ['baseline', 'web']) {
    const game = liveGame(mode, 42);
    const out = [];
    const step = n => { for (let i = 0; i < n; i++) { game.step(1); out.push(game.snapshot()); } };
    const state = () => JSON.parse(game.snapshot());

    game.run("press('tub', 0, 0)"); step(20);        // 开淋浴（小冻不在浴缸：只开湿）
    assert.strictEqual(state().room.wet, true);

    game.run("settle('bath', true); room.wet = true;"); step(2);
    game.run("press('shower', 0, 0)"); step(20);     // 再点：关水
    assert.strictEqual(state().room.wet, false);

    game.run("press('duck', 0, 0)"); step(20);       // 开淋浴 → 洗好（bathed）
    let s = state();
    assert.strictEqual(s.room.wet, true);
    assert.ok(s.g.bath > 0);
    assert.strictEqual(s.g.soaked, true);

    game.run("press('soap', 40, 0)"); step(20);      // 放肥皂（湿身时再次 bathed）
    game.run("press('soap', 90, 0)"); step(20);

    game.run("putDown('cloth', pet.x, pet.y - 13, false, null)"); step(30);   // 浴中擦干
    s = state();
    assert.strictEqual(s.room.wet, false);
    assert.strictEqual(s.g.soaked, false);
    assert.strictEqual(s.room.fabric, 'cloth');
    assert.ok(s.room.dry > 0);

    game.run("putDown('coral', pet.x, pet.y - 13, false, null)"); step(30);
    assert.strictEqual(state().room.fabric, 'coral');

    game.run("putDown('duck', pet.x, pet.y - 13, false, null)"); step(30);    // 小鸭子陪玩
    game.run("putDown('duck', 77, 298, false, null)"); step(10);              // 小鸭子回浴缸边
    game.run("putDown('cloth', -33, 207, false, null)"); step(10);            // 布回挂钩

    snaps[mode] = out;
    if (mode === 'web') {
      const info = assertKernelRan(game);
      assert.ok(info.stats.stimuli >= 7, 'bath stimuli: ' + info.stats.stimuli);
      for (const id of ['tap-bath', 'tap-soap', 'cloth-on', 'duck-on']) assert.ok(info.reflexes.includes(id), id);
    }
  }
  assertSame('bath', snaps.baseline, snaps.web);
});

test('dishes: cabinet, sink, faucet fill/rinse, glass and plate drops match baseline', () => {
  const snaps = {};
  for (const mode of ['baseline', 'web']) {
    const game = liveGame(mode, 42);
    const out = [];
    const step = n => { for (let i = 0; i < n; i++) { game.step(1); out.push(game.snapshot()); } };
    const state = () => JSON.parse(game.snapshot());

    game.run("press('cab', 0, 0)"); step(5);                    // 开碗柜
    game.run("press('plate', 0, 0)"); step(5);                  // 拿起盘子
    assert.strictEqual(state().carry, 'plate');
    game.run("press('plate', 0, 0)"); step(5);                  // 再点放回
    assert.strictEqual(state().carry, null);

    game.run("g.tumbler.full = true; press('glass', 0, 0)"); step(5);   // 拿满杯
    game.run("putDown('glass', 146, 384, false, null)"); step(20);      // 浇香草盆栽
    assert.ok(state().room.lastHerb > 0);
    game.run("putDown('glass', 163, 155, false, null)"); step(10);      // 空杯放进水槽
    assert.strictEqual(state().g.tumbler.sink, true);

    game.run("press('sink', 163, 150)"); step(80);              // 开水龙头接水
    let s = state();
    assert.strictEqual(s.g.tumbler.full, true);
    assert.strictEqual(s.room.tap, false);

    game.run("dockDish(g.plate, 'sink'); g.plate.dirty = true; g.plate.food = '';"); step(2);
    game.run("press('sink', 163, 150)"); step(130);             // 冲洗脏盘子
    s = state();
    assert.strictEqual(s.g.plate.dirty, false);
    assert.strictEqual(s.room.tap, false);

    game.run("press('plate', 0, 0)"); step(5);                  // 从水槽拿起盘子
    game.run("putDown('plate', 170, 200, false, null)"); step(10);   // 放进碗柜抽屉
    assert.strictEqual(state().g.plate.where, 'drawer');

    game.run("(()=>{const p=g.plate;dockDish(p,'room',239,300);p.surface='floor';p.dirty=false;p.food='';g.stock.veg='tomato';return serve('veg','plate')})()");
    game.run("putDown('plate', pet.x, pet.y - 13, false, null)"); step(60);   // 把有饭的盘子递到嘴边
    assert.strictEqual(state().g.plate.food, '');
    game.run("putDown('plate', 163, 155, false, null)"); step(10);            // 脏盘放回水槽
    assert.strictEqual(state().g.plate.where, 'sink');
    game.run("g.tumbler.sink = false; g.tumbler.full = true; putDown('glass', pet.x, pet.y - 13, false, null)"); step(30);   // 满杯递到嘴边喝水
    assert.strictEqual(state().g.tumbler.full, false);
    game.run("putDown('glass', 163, 155, false, null)"); step(10);

    game.run("g.stage = 'gone'; g.rinsing = false; g.drop = [232, 267]"); step(2);
    game.run("putDown('puddle', 200, 300, false, null)"); step(10);           // 只剩小水洼
    game.run("press('puddle', 0, 0)"); step(5);
    assert.strictEqual(state().carry, 'puddle');
    game.run("putDown('puddle', 163, 155, false, null)"); step(20);           // 水洼倒进水槽

    snaps[mode] = out;
    if (mode === 'web') {
      const info = assertKernelRan(game);
      assert.ok(info.stats.stimuli >= 12, 'dishes stimuli: ' + info.stats.stimuli);
      for (const id of ['pickup-plate', 'pickup-glass', 'tap-sink', 'drop-glass', 'drop-dish', 'drop-puddle']) assert.ok(info.reflexes.includes(id), id);
    }
  }
  assertSame('dishes', snaps.baseline, snaps.web);
});

test('kitchen: oven, pan, carton, serving and food drops match baseline', () => {
  const snaps = {};
  for (const mode of ['baseline', 'web']) {
    const game = liveGame(mode, 42);
    const out = [];
    const step = n => { for (let i = 0; i < n; i++) { game.step(1); out.push(game.snapshot()); } };
    const state = () => JSON.parse(game.snapshot());

    game.run("press('oven', 0, 0)"); step(5);
    game.run("press('oven', 0, 0)"); step(5);
    game.run("putDown('loaf', 240, 190, false, null)"); step(20);       // 面包进烤箱
    let s = state();
    assert.strictEqual(s.g.oven, 'toast');
    assert.ok(s.g.bake > 0);
    game.run("press('oven', 0, 0)"); step(5);                           // 暂停烘焙
    game.run("press('oven', 0, 0)"); step(5);                           // 继续
    step(520);                                                          // 等烤好
    assert.strictEqual(state().g.bake, 0);

    game.run("putDown('solid', 238, 128, false, null)"); step(10);      // 番茄下锅
    s = state();
    assert.strictEqual(s.g.pan, 'tomato');
    assert.ok(s.g.fry > 0);
    assert.strictEqual(s.room.stove, true);
    game.run("press('stove', 0, 0)"); step(5);                          // 关火（fry 变负）
    assert.ok(state().g.fry < 0);
    game.run("press('stove', 0, 0)"); step(5);                          // 再开火
    assert.ok(state().g.fry > 0);
    step(330);                                                          // 等煎好
    game.run("press('fried', 0, 0)"); step(5);                          // 拿起煎好的菜
    assert.strictEqual(state().carry, 'fried');
    game.run("putDown('fried', 300, 300, false, null)"); step(10);      // 放到地上

    game.run("putDown('egg0', 85, 138, false, null)"); step(10);       // 鸡蛋入蛋托
    assert.strictEqual(state().room.docked, 'egg0');

    game.run("(()=>{const p=g.plate;dockDish(p,'room',239,300);p.surface='floor';p.dirty=false;p.food=''})()");
    game.run("putDown('veg', 239, 300, false, null)"); step(10);       // 上菜到盘子
    const veg = state().g.plate.food;
    assert.notStrictEqual(veg, '');
    game.run("putDown('fruit', 239, 300, false, null)"); step(10);      // 盘子已满：放旁边
    game.run("press('serving1', 0, 0)"); step(5);                       // 从盘子上拿起菜
    assert.strictEqual(state().carry, 'serving1');
    game.run("putDown('serving1', 238, 128, false, null)"); step(10);   // 直接下锅
    assert.strictEqual(state().g.pan, veg);
    game.run("putDown('liquid', 100, 200, false, null)"); step(10);     // 放回冰箱

    snaps[mode] = out;
    if (mode === 'web') {
      const info = assertKernelRan(game);
      assert.ok(info.stats.stimuli >= 15, 'kitchen stimuli: ' + info.stats.stimuli);
      for (const id of ['tap-oven', 'tap-stove', 'drop-food', 'pickup-food']) assert.ok(info.reflexes.includes(id), id);
    }
  }
  assertSame('kitchen', snaps.baseline, snaps.web);
});

test('items: pillow, pocket, decor, knife cutting and loose drops match baseline', () => {
  const snaps = {};
  for (const mode of ['baseline', 'web']) {
    const game = liveGame(mode, 42);
    const out = [];
    const step = n => { for (let i = 0; i < n; i++) { game.step(1); out.push(game.snapshot()); } };
    const state = () => JSON.parse(game.snapshot());

    game.run("putDown('pillow', 473, 267, false, null)"); step(5);     // 枕头原位：无变化
    game.run("putDown('pillow', 470, 300, false, null)"); step(5);     // 翻到里侧
    assert.strictEqual(state().g.pillowInside, true);
    game.run("putDown('pillow', 470, 267, false, null)"); step(5);
    assert.strictEqual(state().g.pillowInside, false);

    game.run("putDown('radio', 416, 220, false, null)"); step(10);     // 收音机与台灯对调
    game.run("putDown('lamp', 200, 300, false, null)"); step(10);      // 台灯放到地上

    game.run("press('cab', 0, 0)"); step(5);                           // 开碗柜
    game.run("putDown('duck', 180, 220, false, null)"); step(10);      // 鸭子收进柜袋
    const s = state();
    assert.strictEqual(s.g.surfaces.duck, 'cab');
    game.run("press('duck', 0, 0)"); step(5);                          // 从柜里拿起
    assert.strictEqual(state().carry, 'duck');
    game.run("press('floor', 200, 300)"); step(10);                    // 拿着鸭子点地 → 放下
    assert.strictEqual(state().carry, null);
    game.run("press('duck', 0, 0)"); step(5);                          // 再拿起
    game.run("press('duck', 0, 0)"); step(5);                          // 放回原处

    game.run("(()=>{g.foods=g.foods||{};g.foods.food1='tomato';flatLayout('food1',201,148,'board')})()"); step(2);
    game.run("putDown('knife', 201, 148, false, null)"); step(10);     // 在砧板上切番茄
    assert.strictEqual(state().g.foods.food1, 'sliceTomato');

    game.run("putDown('potted', 146, 376, false, null)"); step(10);    // 盆栽放回原处
    game.run("putDown('cloth', 200, 320, false, null)"); step(10);     // 布放在地上（兜底 putHere）

    // 拿起/放回：布、刀、番茄
    game.run("press('cloth', 0, 0)"); step(5);
    assert.strictEqual(state().carry, 'cloth');
    game.run("press('cloth', 0, 0)"); step(5);
    game.run("press('knife', 0, 0)"); step(5);
    assert.strictEqual(state().carry, 'knife');
    game.run("press('knife', 0, 0)"); step(5);

    snaps[mode] = out;
    if (mode === 'web') {
      const info = assertKernelRan(game);
      assert.ok(info.stats.stimuli >= 15, 'item stimuli: ' + info.stats.stimuli);
      for (const id of ['player-drop', 'pickup', 'return-tap']) assert.ok(info.reflexes.includes(id), id);
    }
  }
  assertSame('items', snaps.baseline, snaps.web);
});

test('hurt: knife pricks and heavy-item crush match baseline', () => {
  for (const [label, act] of [
    ['knife', `(() => { for (let i = 0; i < 5; i++) putDown('knife', pet.x, pet.y - 13, false, null); })()`],
    ['crush', "putDown('radio', pet.x, pet.y - 13, true, null)"],
  ]) {
    const snaps = {};
    for (const mode of ['baseline', 'web']) {
      const game = liveGame(mode, 42);
      const out = [];
      if (label === 'knife') {
        for (let i = 0; i < 4; i++) {
          game.run("putDown('knife', pet.x, pet.y - 13, false, null)");
          for (let k = 0; k < 15; k++) { game.step(1); out.push(game.snapshot()); }
        }
        assert.strictEqual(JSON.parse(out[out.length - 1]).g.pricks, 4);
        game.run("putDown('knife', pet.x, pet.y - 13, false, null)");
      } else {
        game.run(act);
      }
      for (let k = 0; k < 90; k++) { game.step(1); out.push(game.snapshot()); }
      const last = JSON.parse(out[out.length - 1]);
      assert.strictEqual(last.g.stage, 'gone');
      snaps[mode] = out;
      if (mode === 'web') {
        const info = assertKernelRan(game);
        assert.ok(info.stats.stimuli >= (label === 'knife' ? 5 : 1), 'hurt stimuli: ' + info.stats.stimuli);
        for (const id of ['knife-on', 'pet-crush']) assert.ok(info.reflexes.includes(id), id);
      }
    }
    assertSame('hurt-' + label, snaps.baseline, snaps.web);
  }
});

test('ui: fridge panel, paper draft, escape key and name form match baseline', () => {
  const snaps = {};
  for (const mode of ['baseline', 'web']) {
    const game = liveGame(mode, 42);
    const out = [];
    const step = n => { for (let i = 0; i < n; i++) { game.step(1); out.push(game.snapshot()); } };

    game.run("press('fridge', 0, 0)"); step(5);                       // 开冰箱（活体宠物：看货架）
    game.clickModal(120, 191); step(20);                              // 点货架上的 solid → 拿出并关门
    let s = JSON.parse(out[out.length - 1]);
    assert.strictEqual(s.panel, '');
    assert.strictEqual(s.carry, 'solid');
    game.run("press('solid', 0, 0)"); step(5);                        // 放回（已在手上：放回原处）
    assert.strictEqual(JSON.parse(out[out.length - 1]).carry, null);

    game.run("press('fridge', 0, 0)"); step(5);
    pressKey(game, 'Escape'); step(10);                               // Esc 关闭冰箱面板
    assert.strictEqual(JSON.parse(out[out.length - 1]).panel, '');

    game.run("press('paper', 0, 0)"); step(5);                        // 打开便签纸面板
    game.pointer('pointerdown', 150, 150, { pointerId: 31 });         // 纸上画一笔
    game.pointer('pointermove', 200, 180, { pointerId: 31 });
    game.pointer('pointerup', 200, 180, { pointerId: 31 });
    step(5);
    game.run("press('undo', 0, 0)"); step(5);                         // 撤销一笔
    game.run("press('close', 0, 0)"); step(10);                       // 离开信纸
    assert.strictEqual(JSON.parse(out[out.length - 1]).panel, '');

    game.run("show('seal')"); step(2);
    game.run("press('seal', 0, 0)"); step(5);                         // 没有信：封蜡面板关闭
    assert.strictEqual(JSON.parse(out[out.length - 1]).panel, '');

    game.run("g.letters = [{ id: 0, wake: 0 }]; show('reply')"); step(2);
    game.run("press('reply', 0, 0)"); step(2);                        // 刚打开：太早，忽略
    assert.strictEqual(JSON.parse(out[out.length - 1]).panel, 'reply');
    step(40);
    game.run("press('reply', 0, 0)"); step(5);                        // 读满 500ms：收起回信
    assert.strictEqual(JSON.parse(out[out.length - 1]).panel, '');
    assert.strictEqual(JSON.parse(out[out.length - 1]).g.letters.length, 0);

    snaps[mode] = out;
    if (mode === 'web') {
      const info = assertKernelRan(game);
      assert.ok(info.stats.stimuli >= 8, 'ui stimuli: ' + info.stats.stimuli);
      for (const id of ['fridge-tap', 'escape', 'paper-tap', 'paper-ink', 'open-paper', 'seal-tap']) assert.ok(info.reflexes.includes(id), id);
    }
  }
  assertSame('ui-panels', snaps.baseline, snaps.web);

  // 取名表单：性别按钮 + 提交
  const formSnaps = {};
  for (const mode of ['baseline', 'web']) {
    const game = createGame(mode, { seed: 42 });
    const out = [];
    game.run("g.stage='name'; g.gender=null; show('name'); given.value='桃'");
    game.run("form.onsubmit({ preventDefault() {} })");                // 未选性别：只响一声
    game.step(5); out.push(game.snapshot());
    game.run("document.getElementById('boy').onclick()");              // 选男孩
    game.step(5); out.push(game.snapshot());
    game.run("given.value='桃'; form.onsubmit({ preventDefault() {} })");
    for (let i = 0; i < 30; i++) { game.step(1); out.push(game.snapshot()); }
    const last = JSON.parse(out[out.length - 1]);
    assert.strictEqual(last.g.stage, 'live');
    assert.strictEqual(last.g.name, '桃冻');
    assert.strictEqual(last.g.gender, 0);
    formSnaps[mode] = out;
    if (mode === 'web') {
      const info = assertKernelRan(game);
      for (const id of ['submit-name', 'pick-gender']) assert.ok(info.reflexes.includes(id), id);
    }
  }
  assertSame('name-form', formSnaps.baseline, formSnaps.web);
});

test('gestures: refused touch, drag start effects, dial and fridge drag match baseline', () => {
  const snaps = {};
  for (const mode of ['baseline', 'web']) {
    const game = liveGame(mode, 42);
    const out = [];
    const step = n => { for (let i = 0; i < n; i++) { game.step(1); out.push(game.snapshot()); } };
    const state = () => JSON.parse(game.snapshot());

    // 闹别扭时轻拍 → 跑开（onDown 拒绝触碰）
    game.run("g.refuses = true; g.refusedAt = now; g.moves = [now]"); step(2);
    let p = JSON.parse(game.run('JSON.stringify([pet.x, pet.y])'));
    game.clickRoom(p[0], p[1] - 14); step(40);
    assert.strictEqual(state().g.refuses, true);
    assert.ok(state().pet.lines > state().t - 5000);

    // 洗澡中闹别扭被拍 → 关水
    game.run("room.wet = true; pet.at = 'bath'; pet.move = null; pet.x = 53; pet.y = 289"); step(2);
    game.clickRoom(53, 289 - 14); step(20);
    assert.strictEqual(state().room.wet, false);
    game.run("g.refuses = false; g.moves = []; delete g.refusedAt"); step(2);

    // 调光旋钮：点击与拖动
    game.run("g.lightDial = null"); step(2);
    game.clickRoom(320, 100); step(10);
    assert.notStrictEqual(state().g.lightDial, null);
    game.dragRoom(320, 80, 320, 130, { steps: 4, framesPerStep: 2 }); step(10);

    // 从盘心拖起饭菜 → 暂停端盘的小冻；再从盘沿拖走空盘
    game.run("(()=>{const p=g.plate;dockDish(p,'room',239,300);p.surface='floor';p.dirty=false;p.food='';g.stock.veg='tomato';serve('veg','plate');room.mealAt=t+1e9;room.mealMove='plate';settle('dine',false,[239,312])})()"); step(2);
    game.pointer('pointerdown', 239 + 100, 300 + 8, { pointerId: 41 });
    game.pointer('pointermove', 249 + 100, 300 + 8, { pointerId: 41 }); step(1);
    game.pointer('pointermove', 300 + 100, 330 + 8, { pointerId: 41 }); step(1);
    game.pointer('pointerup', 300 + 100, 330 + 8, { pointerId: 41 }); step(20);
    game.run("press('cab', 0, 0)"); step(5);   // 确保碗柜开着不影响后续
    game.run("press('cab', 0, 0)"); step(5);
    game.pointer('pointerdown', 257 + 100, 300 + 8, { pointerId: 42 });
    game.pointer('pointermove', 270 + 100, 300 + 8, { pointerId: 42 }); step(1);
    game.pointer('pointermove', 300 + 100, 320 + 8, { pointerId: 42 }); step(1);
    game.pointer('pointerup', 300 + 100, 320 + 8, { pointerId: 42 }); step(20);

    // 拖着睡着的小冻放到垫子上 → 拖醒
    game.run("settle('sleep', true)"); step(3);
    p = JSON.parse(game.run('JSON.stringify([pet.x, pet.y])'));
    game.dragRoom(p[0], p[1] - 14, 239, 265, { steps: 4, framesPerStep: 2 }); step(20);
    assert.strictEqual(state().g.napUntil, 0);

    // 拖热锅上的小冻 → 先关火
    game.run("settle('rug', true); g.heatAt = now; room.stove = true"); step(2);
    p = JSON.parse(game.run('JSON.stringify([pet.x, pet.y])'));
    game.dragRoom(p[0], p[1] - 14, p[0] + 20, p[1] - 6, { steps: 3, framesPerStep: 2 }); step(30);
    assert.strictEqual(state().g.heatAt, 0);

    // 拖正在接水的杯子 → 关水
    game.run("g.tumbler.sink = true; room.tap = true; room.filling = t"); step(1);
    game.dragRoom(164, 162, 164, 80, { steps: 4, framesPerStep: 1 }); step(20);
    assert.strictEqual(state().room.filling, 0);

    // 拖飞着的球 → 收起
    game.run("room.volley = { start: t, from: [239, 300], to: [239, 300], back: [239, 300], catching: false, duration: 500, lift: 10 }; room.ballRest = t + 85000; g.layout.ball = [239, 300]"); step(1);
    game.dragRoom(239, 293, 259, 293, { steps: 3, framesPerStep: 1 }); step(20);
    assert.strictEqual(state().room.volley, null);

    // 冰箱面板里拖出货架食材（指针拖拽）
    game.run("press('fridge', 0, 0)"); step(5);
    dragModal(game, 120, 191, 120, 60, { steps: 4, framesPerStep: 1 }); step(20);
    assert.strictEqual(state().panel, '');

    snaps[mode] = out;
    if (mode === 'web') {
      const info = assertKernelRan(game);
      for (const id of ['refuse-touch', 'dial', 'drag-pet-start', 'drag-glass', 'drag-ball', 'fridge-drag-take']) assert.ok(info.reflexes.includes(id), id);
      assert.ok(info.stats.stimuli >= 12, 'gesture stimuli: ' + info.stats.stimuli);
    }
  }
  assertSame('gestures', snaps.baseline, snaps.web);
});

test('gestures: fridge panel tray/cup drag in the egg stage matches baseline', () => {
  const snaps = {};
  for (const mode of ['baseline', 'web']) {
    const game = createGame(mode, { seed: 42 });
    const out = [];
    game.run("press('fridge', 0, 0)"); game.step(5);
    out.push(game.snapshot());
    dragModal(game, 176, 118, 176, 300, { steps: 5, framesPerStep: 1 });   // 拖托盘到下方
    for (let i = 0; i < 10; i++) { game.step(1); out.push(game.snapshot()); }
    assert.strictEqual(JSON.parse(out[out.length - 1]).g.tray, true);
    dragModal(game, 174, 184, 174, 300, { steps: 5, framesPerStep: 1 });   // 拖杯子到下方
    for (let i = 0; i < 10; i++) { game.step(1); out.push(game.snapshot()); }
    assert.strictEqual(JSON.parse(out[out.length - 1]).g.cup, true);
    snaps[mode] = out;
    if (mode === 'web') {
      const info = assertKernelRan(game);
      assert.ok(info.reflexes.includes('fridge-panel-drop'));
    }
  }
  assertSame('fridge-start-drag', snaps.baseline, snaps.web);
});
