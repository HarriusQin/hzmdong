'use strict';
// Unit tests for the new foundations: module host, ctx, NPC kernel.

const test = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const path = require('node:path');
const { createEnv } = require('./harness/env');

const JS = path.resolve(__dirname, '..', 'web', 'js');
const read = name => fs.readFileSync(path.join(JS, name), 'utf8');

function hostEnv() {
  const env = createEnv({ seed: 1 });
  env.run('var g = {}; var __log = [];');
  env.run(read('module-host.js'), 'module-host.js');
  return env;
}

function kernelEnv() {
  const env = createEnv({ seed: 1 });
  env.run(`
    var dishes = ['plate'];
    var g = { plate: { food: '', served: 0, where: 'room', surface: 'floor', x: 1, y: 2 },
      stage: 'live', day: 1, ill: 0, until: 0, heatAt: 0, refuses: false, study: null };
    function ill(g, ms) { return g.ill > 0 && g.until > ms; }
    function bedtime(g, ms) { return false; }
    var room = { wet: false, mealMove: false, mealAt: 0, running: '', volley: null };
    var pet = { x: 1, y: 2, at: 'rug', hidden: false, move: null, since: 0, arc: 0 };
    var panel = '', drag = null, carry = null, away = null, zoom = 1, now = 1000, t = 500;
    var trace = [];
  `);
  for (const f of ['module-host.js', 'npc-ctx.js', 'npc-kernel.js']) env.run(read(f), f);
  return env;
}

function tick(env, ms = 16) {
  env.run(`t += ${ms}; now += ${ms};`);
  return env.run('Npc.tick()');
}

// ---------------------------------------------------------------- module host

test('module host: resolves dependencies and boots in topological order', () => {
  const env = hostEnv();
  env.run(`
    Modules.defineModule({ id: 'c', version: '3.0.0', requires: ['b'], setup(api) { __log.push('c:' + api.id); } });
    Modules.defineModule({ id: 'b', version: '2.0.0', requires: ['a'], setup(api) { __log.push('b:' + api.id); } });
    Modules.defineModule({ id: 'a', version: '1.0.0', setup(api) { __log.push('a:' + api.id); } });
    var __order = Modules.boot();
  `);
  assert.deepStrictEqual(JSON.parse(env.run('JSON.stringify(__log)')), ['a:a', 'b:b', 'c:c']);
  assert.deepStrictEqual(JSON.parse(env.run('JSON.stringify(__order)')), ['a', 'b', 'c']);
  assert.deepStrictEqual(JSON.parse(env.run('JSON.stringify(Modules.order())')), ['a', 'b', 'c']);
  assert.throws(() => env.run('Modules.boot()'), /already booted/);
});

test('module host: list() reports registered vs ready', () => {
  const env = hostEnv();
  env.run("Modules.defineModule({ id: 'one', requires: [] });");
  assert.deepStrictEqual(JSON.parse(env.run('JSON.stringify(Modules.list())')),
    [{ id: 'one', version: '0.0.0', requires: [], status: 'registered' }]);
  env.run('Modules.boot()');
  assert.strictEqual(JSON.parse(env.run('JSON.stringify(Modules.list())'))[0].status, 'ready');
  assert.strictEqual(env.run('Modules.isBooted()'), true);
  assert.strictEqual(env.run("Modules.has('one')"), true);
});

test('module host: rejects duplicates, cycles, unknown deps; wraps setup errors', () => {
  const dup = hostEnv();
  dup.run("Modules.defineModule({ id: 'x' });");
  assert.throws(() => dup.run("Modules.defineModule({ id: 'x' });"), /duplicate module x/);
  assert.throws(() => dup.run("Modules.defineModule({});"), /id required/);

  const cyc = hostEnv();
  cyc.run("Modules.defineModule({ id: 'a', requires: ['b'] }); Modules.defineModule({ id: 'b', requires: ['a'] });");
  assert.throws(() => cyc.run('Modules.boot()'), /dependency cycle/);

  const unknown = hostEnv();
  unknown.run("Modules.defineModule({ id: 'a', requires: ['missing'] });");
  assert.throws(() => unknown.run('Modules.boot()'), /unknown module: missing/);

  const bad = hostEnv();
  bad.run("Modules.defineModule({ id: 'bad', setup() { throw new Error('boom'); } });");
  assert.throws(() => bad.run('Modules.boot()'), /module setup failed: bad: .*boom/s);
});

test('module host: event bus on/once/off/emit', () => {
  const env = hostEnv();
  env.run(`
    var seen = [];
    var off1 = Modules.events.on('x', d => seen.push('on:' + d));
    Modules.events.once('x', d => seen.push('once:' + d));
    Modules.events.on('y', d => seen.push('y:' + d));
  `);
  assert.strictEqual(env.run("Modules.events.emit('x', 1)"), 2);
  assert.strictEqual(env.run("Modules.events.emit('x', 2)"), 1);
  env.run('off1(); Modules.events.off("x", () => {});');
  assert.strictEqual(env.run("Modules.events.emit('x', 3)"), 0);
  assert.strictEqual(env.run("Modules.events.count('y')"), 1);
  assert.strictEqual(env.run("Modules.events.emit('nope')"), 0);
  assert.deepStrictEqual(JSON.parse(env.run('JSON.stringify(seen)')), ['on:1', 'once:1', 'on:2']);
});

test('module host: save slices default, persist, migrate per version, drop', () => {
  const env = hostEnv();
  env.run(`
    var s1 = Modules.slice('demo', { version: 1, defaults: () => ({ count: 0 }) });
    var a = s1.get(); a.count += 5; s1.set(a);
    var saved = g.mods.demo;
    var s2 = Modules.slice('v2', { version: 2, defaults: () => ({ count: 0 }), migrate: (data, from, to) => ({ count: data.count * 10, from, to }) });
    g.mods.v2 = { v: 1, data: { count: 3 } };
    var migrated = s2.get();
  `);
  assert.deepStrictEqual(JSON.parse(env.run('JSON.stringify(saved)')), { v: 1, data: { count: 5 } });
  assert.deepStrictEqual(JSON.parse(env.run('JSON.stringify(s1.get())')), { count: 5 });
  assert.deepStrictEqual(JSON.parse(env.run('JSON.stringify(migrated)')), { count: 30, from: 1, to: 2 });
  assert.deepStrictEqual(JSON.parse(env.run('JSON.stringify(g.mods.v2)')), { v: 2, data: { count: 30, from: 1, to: 2 } });
  assert.deepStrictEqual(JSON.parse(env.run('JSON.stringify(g.mods.v2)')).v, 2);
  env.run("s1.drop(); s2.drop();");
  assert.strictEqual(env.run('g.mods.demo'), undefined);
  assert.throws(() => env.run("Modules.slice('demo', {}); Modules.slice('demo', {});"), /duplicate namespace/);
});

test('module host: api exposes id, events, save and the npc kernel', () => {
  const env = kernelEnv();
  env.run("Modules.defineModule({ id: 'probe', setup(api) { window.__probe = { id: api.id, ev: typeof api.events.on, slice: typeof api.save.slice, npc: api.npc === Npc }; } }); Modules.boot();");
  assert.deepStrictEqual(JSON.parse(env.run('JSON.stringify(window.__probe)')), { id: 'probe', ev: 'function', slice: 'function', npc: true });
});

// ---------------------------------------------------------------- ctx

test('ctx: frozen read-only snapshot derived from live state', () => {
  const env = kernelEnv();
  env.run(`
    pet.at = 'dine'; pet.hidden = false; pet.move = { n: 1 }; pet.since = 123; pet.arc = 4; pet.x = 33; pet.y = 44;
    g.plate.food = 'tomato'; g.plate.served = 777;
    room.mealMove = 'plate'; room.mealAt = 9000;
    panel = 'fridge'; carry = 'glass'; zoom = 2;
    var c0 = NpcCtx.build({ perceptDefs: new Map(), act: Object.freeze({}) });
    g.plate.food = ''; pet.at = 'rest';          // mutate AFTER building c0
    var c1 = NpcCtx.build({ perceptDefs: new Map(), act: Object.freeze({}) });
  `);
  const c0 = JSON.parse(env.run('JSON.stringify({ time: c0.time, self: c0.self, npc: c0.npc, world: c0.world, player: c0.player0 })'));
  assert.strictEqual(c0.self.at, 'dine');
  assert.strictEqual(c0.self.moving, true);
  assert.strictEqual(c0.self.since, 123);
  assert.strictEqual(c0.npc.mealMove, 'plate');
  assert.strictEqual(c0.npc.mealAt, 9000);
  assert.strictEqual(c0.world.dishes[0].food, 'tomato');   // snapshot does not see later mutation
  assert.strictEqual(c0.world.dishes[0].served, 777);
  assert.strictEqual(c0.time.frame, 500);
  assert.strictEqual(JSON.parse(env.run('JSON.stringify(c0.player)')).panel, 'fridge');
  assert.strictEqual(JSON.parse(env.run('JSON.stringify(c1.world.dishes[0])')).food, ''); // fresh ctx sees it
  assert.strictEqual(env.run('Object.isFrozen(c0) && Object.isFrozen(c0.world) && Object.isFrozen(c0.self) && Object.isFrozen(c0.npc) && Object.isFrozen(c0.player) && Object.isFrozen(c0.time) && Object.isFrozen(c0.p) && Object.isFrozen(c0.world.dishes) && Object.isFrozen(c0.world.dishes[0])'), true);
});

test('ctx: percepts are lazy and cached per context', () => {
  const env = kernelEnv();
  env.run(`
    var calls = 0;
    var defs = new Map([['twice', c => { calls++; return c.self.x * 2; }]]);
    var ctx = NpcCtx.build({ perceptDefs: defs, act: Object.freeze({}) });
    var before = calls;
    var v1 = ctx.p.twice, v2 = ctx.p.twice, afterTwo = calls;
  `);
  assert.strictEqual(env.run('before'), 0);
  assert.strictEqual(env.run('v1'), 2);
  assert.strictEqual(env.run('v2'), 2);
  assert.strictEqual(env.run('afterTwo'), 1);
  assert.throws(() => env.run("'use strict'; ctx.p.injected = 1;"), /not extensible|Cannot add property/);
});

test('ctx: rng uses Math.random and emit forwards to the module event bus', () => {
  const env = kernelEnv();
  env.run(`
    var heard = [];
    Modules.events.on('ping', d => heard.push(d));
    var ctx = NpcCtx.build({ perceptDefs: new Map(), act: Object.freeze({}) });
    ctx.emit('ping', 'hello');
    var before = Math.random; Math.random = () => 0.25;
    var r = ctx.rng();
  `);
  assert.strictEqual(env.run('r'), 0.25);
  assert.deepStrictEqual(JSON.parse(env.run('JSON.stringify(heard)')), ['hello']);
});

// ---------------------------------------------------------------- kernel

test('kernel: behaviors run in order; a claimed tick skips the rest', () => {
  const env = kernelEnv();
  env.run(`
    var firstDone = false;
    Npc.behavior({ id: 'second', order: 20, when: c => true, run: function* (c) { trace.push('second'); } });
    Npc.behavior({ id: 'first', order: 10, when: c => !firstDone, run: function* (c) { trace.push('first'); firstDone = true; } });
  `);
  assert.strictEqual(tick(env), true);          // 'first' (order 10) runs, completes synchronously, claims the tick
  assert.strictEqual(tick(env), true);          // 'first' no longer eligible -> 'second' runs next
  assert.strictEqual(tick(env), true);          // only 'second' left
  assert.deepStrictEqual(JSON.parse(env.run('JSON.stringify(trace)')), ['first', 'second', 'second']);
});

test('kernel: when=false is skipped; sync `return false` releases the tick', () => {
  const env = kernelEnv();
  env.run(`
    Npc.behavior({ id: 'nope', order: 1, when: c => false, run: function* (c) { trace.push('nope'); } });
    Npc.behavior({ id: 'observer', order: 2, when: c => true, run: function* (c) { trace.push('observer'); return false; } });
    Npc.behavior({ id: 'worker', order: 3, when: c => true, run: function* (c) { trace.push('worker'); } });
  `);
  assert.strictEqual(tick(env), true);          // observer does not claim -> worker runs same tick
  assert.deepStrictEqual(JSON.parse(env.run('JSON.stringify(trace)')), ['observer', 'worker']);
  const info = JSON.parse(env.run('JSON.stringify(Npc.inspect())'));
  assert.strictEqual(info.stats.completed, 1);  // only `worker` counts as completed
});

test('kernel: waitUntil polls fresh ctx each tick and resumes with its value', () => {
  const env = kernelEnv();
  env.run(`
    var turns = 0;
    Npc.behavior({ id: 'waiter', order: 1, when: c => true, run: function* (c) {
      trace.push('start');
      c.act.add(10);
      const r = yield c.act.waitUntil(x => (++turns >= 3) ? { ready: x.self.x } : false);
      trace.push('done:' + r.ready + ':' + (c === undefined ? 'stale' : 'hasCtx'));
      c.act.add(5);
    } });
    Npc.action('add', n => { pet.x += n; trace.push('add:' + n); });
  `);
  assert.strictEqual(tick(env), true);
  assert.strictEqual(tick(env), true);
  assert.strictEqual(tick(env), true);
  assert.deepStrictEqual(JSON.parse(env.run('JSON.stringify(trace)')), ['start', 'add:10', 'done:11:hasCtx', 'add:5']);
  assert.strictEqual(env.run('turns'), 3);
  assert.strictEqual(env.run('pet.x'), 16);
});

test('kernel: wait(ms) resumes once frame time has elapsed', () => {
  const env = kernelEnv();
  env.run(`
    Npc.behavior({ id: 'timer', order: 1, when: c => true, run: function* (c) {
      trace.push('t0:' + c.time.frame);
      yield c.act.wait(50);
      trace.push('t1');
    } });
  `);
  tick(env, 30); // starts at frame 530, waits until >= 580
  assert.deepStrictEqual(JSON.parse(env.run('JSON.stringify(trace)')), ['t0:530']);
  tick(env, 30); // 560
  assert.deepStrictEqual(JSON.parse(env.run('JSON.stringify(trace)')), ['t0:530']);
  tick(env, 30); // 590
  assert.deepStrictEqual(JSON.parse(env.run('JSON.stringify(trace)')), ['t0:530', 't1']);
});

test('kernel: guard failure cancels the active behavior; it can restart later', () => {
  const env = kernelEnv();
  env.run(`
    Npc.behavior({ id: 'flag', order: 1, when: c => c.self.x === 1, run: function* (c) {
      trace.push('begin');
      yield c.act.waitUntil(x => x.self.x === 99);
      trace.push('never');
    } });
  `);
  tick(env);                                             // starts (x=1)
  let info = JSON.parse(env.run('JSON.stringify(Npc.inspect())'));
  assert.strictEqual(info.active, 'flag');
  env.run('pet.x = 2;');  tick(env);                      // guard fails -> cancel
  info = JSON.parse(env.run('JSON.stringify(Npc.inspect())'));
  assert.strictEqual(info.active, null);
  assert.strictEqual(info.stats.cancelled, 1);
  env.run('pet.x = 1;');  tick(env);                      // starts again
  info = JSON.parse(env.run('JSON.stringify(Npc.inspect())'));
  assert.strictEqual(info.active, 'flag');
  assert.strictEqual(info.stats.started, 2);
  assert.deepStrictEqual(JSON.parse(env.run('JSON.stringify(trace)')), ['begin', 'begin']);
});

test('kernel: event bus is reachable from scripts via ctx.emit', () => {
  const env = kernelEnv();
  env.run(`
    Modules.events.on('pet:ate', d => trace.push('heard:' + d));
    Npc.behavior({ id: 'eater', when: c => true, run: function* (c) { c.emit('pet:ate', 'tomato'); } });
  `);
  tick(env);
  assert.deepStrictEqual(JSON.parse(env.run('JSON.stringify(trace)')), ['heard:tomato']);
});

test('kernel: registration validation and inspect()', () => {
  const env = kernelEnv();
  assert.throws(() => env.run("Npc.behavior({ id: 'x', when: () => true });"), /needs run/);
  assert.throws(() => env.run("Npc.behavior({ id: 'x', run: function* () {} });"), /needs when/);
  assert.throws(() => env.run("Npc.perceptProvider('p', () => 1); Npc.perceptProvider('p', () => 2);"), /already registered/);
  assert.throws(() => env.run("Npc.action('a', () => 1); Npc.action('a', () => 2);"), /already registered/);
  assert.throws(() => env.run("Npc.behavior({ id: 'b', when: () => true, run: function* () {} }); Npc.behavior({ id: 'b', when: () => true, run: function* () {} });"), /already registered/);
  const info = JSON.parse(env.run('JSON.stringify(Npc.inspect())'));
  assert.deepStrictEqual(info.behaviors, ['b']);
  assert.deepStrictEqual(info.systems, []);
  assert.deepStrictEqual(info.reflexes, []);
  assert.deepStrictEqual(info.actions, ['waitUntil', 'wait', 'waitForStimulus', 'a']);
  assert.deepStrictEqual(info.stats, { ticks: 0, started: 0, completed: 0, cancelled: 0, stimuli: 0, reflexCalls: 0, unhandled: 0 });
});

test('kernel: system rules run in order, never claim the tick, and honor when', () => {
  const env = kernelEnv();
  env.run(`
    Npc.system({ id: 'sys-a', order: 5, run: c => trace.push('sys-a:' + c.self.x) });
    Npc.behavior({ id: 'mid-observer', order: 10, when: () => true, run: function* () { trace.push('mid-observer'); return false; } });
    Npc.system({ id: 'sys-b', order: 15, when: c => c.self.x === 1, run: c => trace.push('sys-b') });
    Npc.behavior({ id: 'late', order: 20, when: () => true, run: function* () { trace.push('late'); } });
  `);
  assert.strictEqual(tick(env), true);   // late claims; systems never do
  assert.deepStrictEqual(JSON.parse(env.run('JSON.stringify(trace)')), ['sys-a:1', 'mid-observer', 'sys-b', 'late']);
  env.run('trace.length = 0; pet.x = 2;');
  tick(env);
  assert.deepStrictEqual(JSON.parse(env.run('JSON.stringify(trace)')), ['sys-a:2', 'mid-observer', 'late']);   // sys-b when=false skipped
});

test('kernel: an active behavior is advanced at its own order slot', () => {
  const env = kernelEnv();
  env.run(`
    Npc.behavior({ id: 'blocker', order: 10, when: c => c.player.panel === 'x', run: function* () { trace.push('blocker'); } });
    Npc.behavior({ id: 'waiter', order: 20, when: c => true, run: function* (c) {
      trace.push('w-start');
      yield c.act.waitUntil(x => x.time.frame >= 600);
      trace.push('w-end');
    } });
  `);
  tick(env);                       // frame 516: waiter starts, waits
  assert.deepStrictEqual(JSON.parse(env.run('JSON.stringify(trace)')), ['w-start']);
  env.run("panel = 'x';");  tick(env);   // earlier rule claims -> waiter is NOT advanced this tick
  assert.deepStrictEqual(JSON.parse(env.run('JSON.stringify(trace)')), ['w-start', 'blocker']);
  env.run("panel = ''; t = 700;");  tick(env);   // waiter's slot reached again; its wait resolved -> finishes
  assert.deepStrictEqual(JSON.parse(env.run('JSON.stringify(trace)')), ['w-start', 'blocker', 'w-end']);
});

test('kernel: system registration validation and id uniqueness across kinds', () => {
  const env = kernelEnv();
  assert.throws(() => env.run('Npc.system({});'), /id required/);
  assert.throws(() => env.run("Npc.system({ id: 'noRun' });"), /needs run/);
  assert.throws(() => env.run("Npc.system({ id: 'badWhen', run: () => {}, when: 1 });"), /when must be a function/);
  assert.throws(() => env.run("Npc.system({ id: 'dup', run: () => {} }); Npc.system({ id: 'dup', run: () => {} });"), /already registered/);
  assert.throws(() => env.run("Npc.behavior({ id: 'cross', when: () => true, run: function* () {} }); Npc.system({ id: 'cross', run: () => {} });"), /already registered/);
  const info = JSON.parse(env.run('JSON.stringify(Npc.inspect())'));
  assert.deepStrictEqual(info.systems, ['dup']);
  assert.deepStrictEqual(info.behaviors, ['cross']);
});

test('kernel: yielding anything but a wait action throws a clear error', () => {
  const env = kernelEnv();
  env.run("Npc.behavior({ id: 'bad', when: () => true, run: function* () { yield 123; } });");
  assert.throws(() => tick(env), /behavior bad yielded an unsupported action/);
  const info = JSON.parse(env.run('JSON.stringify(Npc.inspect())'));
  assert.strictEqual(info.active, null);
  assert.strictEqual(info.stats.started, 1);
});

test('kernel: percept providers run once per context during tick', () => {
  const env = kernelEnv();
  env.run(`
    var pcalls = 0;
    Npc.perceptProvider('twice', c => { pcalls++; return c.self.x * 2; });
    Npc.behavior({ id: 'peek', when: c => { return c.p.twice === 2 && c.p.twice === 2; }, run: function* (c) { trace.push('peek:' + c.p.twice); } });
  `);
  assert.strictEqual(tick(env), true);
  assert.deepStrictEqual(JSON.parse(env.run('JSON.stringify(trace)')), ['peek:2']);
  assert.strictEqual(env.run('pcalls'), 1);
});

test('reflex: stimulus runs matching reflexes synchronously in order, each with a fresh ctx', () => {
  const env = kernelEnv();
  env.run(`
    Npc.action('setX', v => { pet.x = v; });
    Npc.reflex({ id: 'other', on: 'poke', run: (c, d) => trace.push('other:' + d) });
    Npc.reflex({ id: 'gated', on: 'tap', order: 30, when: (c, d) => d === 'yes', run: () => trace.push('gated') });
    Npc.reflex({ id: 'second', on: 'tap', order: 20, run: function* (c, d) { trace.push('second:' + d + ':' + c.self.x); } });
    Npc.reflex({ id: 'first', on: ['tap', 'poke'], order: 10, run: (c, d) => { trace.push('first:' + d + ':' + c.self.x); c.act.setX(9); } });
  `);
  assert.strictEqual(env.run("Npc.stimulus('tap', 'no')"), 2);   // first + second; gated when=false skipped
  assert.deepStrictEqual(JSON.parse(env.run('JSON.stringify(trace)')), ['first:no:1', 'second:no:9']);
  assert.strictEqual(env.run("Npc.stimulus('tap', 'yes')"), 3);
  assert.deepStrictEqual(JSON.parse(env.run('JSON.stringify(trace)')), ['first:no:1', 'second:no:9', 'first:yes:9', 'second:yes:9', 'gated']);
  assert.strictEqual(env.run("Npc.stimulus('poke', 7)"), 2);     // order 0 reflex runs before order 10
  assert.deepStrictEqual(JSON.parse(env.run('JSON.stringify(trace)')).slice(-2), ['other:7', 'first:7:9']);
  assert.strictEqual(env.run("Npc.stimulus('unknown', 0)"), 0);
  const info = JSON.parse(env.run('JSON.stringify(Npc.inspect())'));
  assert.deepStrictEqual(info.reflexes, ['other', 'first', 'second', 'gated']);
  assert.strictEqual(info.stats.stimuli, 4);
  assert.strictEqual(info.stats.reflexCalls, 7);
  assert.strictEqual(info.stats.started, 0);   // reflexes never touch behavior stats
});

test('reflex: registration validation and synchronous-only scripts', () => {
  const env = kernelEnv();
  assert.throws(() => env.run('Npc.reflex({});'), /id required/);
  assert.throws(() => env.run("Npc.reflex({ id: 'a', run: () => {} });"), /needs on/);
  assert.throws(() => env.run("Npc.reflex({ id: 'a', on: [] });"), /needs on/);
  assert.throws(() => env.run("Npc.reflex({ id: 'a', on: 'x' });"), /needs run/);
  assert.throws(() => env.run("Npc.reflex({ id: 'a', on: 'x', when: 1, run: () => {} });"), /when must be a function/);
  assert.throws(() => env.run("Npc.reflex({ id: 'a', on: 'x', run: () => {} }); Npc.reflex({ id: 'a', on: 'y', run: () => {} });"), /already registered/);
  assert.throws(() => env.run("Npc.stimulus('');"), /type required/);
  env.run("Npc.reflex({ id: 'slow', on: 'x', run: function* (c) { yield c.act.wait(10); } });");
  assert.throws(() => env.run("Npc.stimulus('x')"), /must be synchronous/);
  // a plain function reflex may return any value (ignored), generators must finish at once
  env.run("Npc.reflex({ id: 'instant', on: 'y', run: function* () { trace.push('instant'); } });");
  assert.strictEqual(env.run("Npc.stimulus('y')"), 1);
  assert.deepStrictEqual(JSON.parse(env.run('JSON.stringify(trace)')), ['instant']);
});

test('kernel: waitForStimulus resumes a behavior with the matching stimulus record', () => {
  const env = kernelEnv();
  env.run(`
    Npc.behavior({ id: 'listener', when: c => true, run: function* (c) {
      trace.push('waiting');
      const rec = yield c.act.waitForStimulus('player:tap');
      trace.push(rec.type + ':' + rec.data);
      return false;
    } });
  `);
  tick(env);
  assert.deepStrictEqual(JSON.parse(env.run('JSON.stringify(trace)')), ['waiting']);
  env.run("Npc.stimulus('other', 1);");
  tick(env);
  assert.deepStrictEqual(JSON.parse(env.run('JSON.stringify(trace)')), ['waiting']);   // unrelated stimulus: still waiting
  env.run("Npc.stimulus('player:tap', 42);");
  tick(env);
  assert.deepStrictEqual(JSON.parse(env.run('JSON.stringify(trace)')), ['waiting', 'player:tap:42']);
  const info = JSON.parse(env.run('JSON.stringify(Npc.inspect())'));
  assert.strictEqual(info.active, null);
  assert.strictEqual(info.stats.completed, 0);   // generator returned false: did not claim the tick
});

test('kernel: Npc.act invokes registered actions outside tick', () => {
  const env = kernelEnv();
  env.run("Npc.action('add', (a, b = 1) => { trace.push('add:' + a + ':' + b); return a + b; });");
  assert.strictEqual(env.run("Npc.act('add', 2, 5)"), 7);
  assert.strictEqual(env.run("Npc.act('add', 2)"), 3);
  assert.deepStrictEqual(JSON.parse(env.run('JSON.stringify(trace)')), ['add:2:5', 'add:2:1']);
  assert.throws(() => env.run("Npc.act('nope')"), /unknown action/);
});

test('kernel: reflex scripts can emit nested stimuli via ctx.stimulus', () => {
  const env = kernelEnv();
  env.run(`
    Npc.reflex({ id: 'outer', on: 'outer', order: 10, run: function* (c, d) {
      trace.push('outer:' + d);
      const n = c.stimulus('inner', d * 2);
      trace.push('nested:' + n);
    } });
    Npc.reflex({ id: 'inner', on: 'inner', order: 10, run: (c, d) => trace.push('inner:' + d) });
  `);
  assert.strictEqual(env.run("Npc.stimulus('outer', 3)"), 1);
  assert.deepStrictEqual(JSON.parse(env.run('JSON.stringify(trace)')), ['outer:3', 'inner:6', 'nested:1']);
  const info = JSON.parse(env.run('JSON.stringify(Npc.inspect())'));
  assert.strictEqual(info.stats.stimuli, 2);
  assert.strictEqual(info.stats.reflexCalls, 2);
});

// --------------------------------------------------- concurrent / resumable behaviors

test('kernel: behavior option validation (concurrent / resumable)', () => {
  const env = kernelEnv();
  assert.throws(() => env.run("Npc.behavior({ id: 'c', concurrent: 1, when: () => true, run: function* () {} });"), /concurrent must be a boolean/);
  assert.throws(() => env.run("Npc.behavior({ id: 'c', resumable: 'yes', when: () => true, run: function* () {} });"), /resumable must be a boolean/);
  assert.throws(() => env.run("Npc.behavior({ id: 'c', concurrent: true, resumable: true, when: () => true, run: function* () {} });"), /cannot be both concurrent and resumable/);
});

test('kernel: concurrent behaviors have their own slots and never claim the tick', () => {
  const env = kernelEnv();
  env.run(`
    Npc.action('bump', n => { pet.x += n; });
    Npc.behavior({ id: 'ticker', order: 5, concurrent: true, when: c => c.self.x < 100, run: function* (c) {
      trace.push('tick');
      yield c.act.wait(30);
      c.act.bump(1);
    } });
    Npc.behavior({ id: 'main', order: 10, when: c => c.self.x < 100, run: function* (c) {
      trace.push('main-start');
      yield c.act.waitUntil(x => x.self.x >= 3);
      trace.push('main-end');
    } });
  `);
  assert.strictEqual(tick(env), true);   // 516：ticker 启动并挂起（不接管本拍）；main 启动并挂起（接管本拍）
  let info = JSON.parse(env.run('JSON.stringify(Npc.inspect())'));
  assert.strictEqual(info.active, 'main');            // main 占主行为槽
  assert.deepStrictEqual(info.running, ['ticker']);   // ticker 在并行行为槽
  assert.deepStrictEqual(info.suspended, []);
  tick(env);                             // 532：ticker 的 wait(30) 未到；main 仍在等
  tick(env);                             // 548：ticker 等到 30ms，bump 一次后结束（x=2）
  tick(env);                             // 564：ticker 再次启动并挂起
  tick(env);                             // 580：都未到点
  tick(env);                             // 596：ticker 再 bump（x=3）→ main 的等待成立，main 结束
  assert.deepStrictEqual(JSON.parse(env.run('JSON.stringify(trace)')), ['tick', 'main-start', 'tick', 'main-end']);
  info = JSON.parse(env.run('JSON.stringify(Npc.inspect())'));
  assert.strictEqual(info.active, null);
  assert.deepStrictEqual(info.running, []);
  assert.strictEqual(info.stats.started, 3);     // ticker×2 + main×1
  assert.strictEqual(info.stats.completed, 3);   // ticker 两次跑完 + main 跑完
  assert.strictEqual(env.run('pet.x'), 3);
});

test('kernel: a concurrent behavior is cancelled by its guard without touching the main slot', () => {
  const env = kernelEnv();
  env.run(`
    Npc.behavior({ id: 'watch', order: 5, concurrent: true, when: c => c.self.x < 10, run: function* (c) {
      trace.push('watch-start');
      yield c.act.waitUntil(x => x.self.x === 99);
      trace.push('never');
    } });
    Npc.behavior({ id: 'main', order: 10, when: c => c.player.panel === 'x', run: function* (c) {
      trace.push('main-start');
      yield c.act.waitUntil(x => x.player.panel === '');
      trace.push('main-end');
    } });
  `);
  tick(env);                             // watch 启动并挂起（主槽为空）
  let info = JSON.parse(env.run('JSON.stringify(Npc.inspect())'));
  assert.deepStrictEqual(info.running, ['watch']);
  assert.strictEqual(info.active, null);
  env.run("panel = 'x'"); tick(env);     // main 启动并挂起；并行行为 watch 不受抢占影响
  info = JSON.parse(env.run('JSON.stringify(Npc.inspect())'));
  assert.strictEqual(info.active, 'main');
  assert.deepStrictEqual(info.running, ['watch']);
  env.run('pet.x = 20'); tick(env);      // watch 的 guard（默认 when：x<10）失败 → 只取消 watch
  info = JSON.parse(env.run('JSON.stringify(Npc.inspect())'));
  assert.deepStrictEqual(info.running, []);
  assert.strictEqual(info.active, 'main');
  assert.strictEqual(info.stats.cancelled, 1);
  assert.deepStrictEqual(JSON.parse(env.run('JSON.stringify(trace)')), ['watch-start', 'main-start']);
  env.run('pet.x = 1'); tick(env);       // guard 恢复后重新启动
  info = JSON.parse(env.run('JSON.stringify(Npc.inspect())'));
  assert.deepStrictEqual(info.running, ['watch']);
  assert.strictEqual(info.stats.started, 3);   // watch×2 + main×1
});

test('kernel: resumable behavior is suspended by a higher-priority behavior and resumed later', () => {
  const env = kernelEnv();
  env.run(`
    Npc.behavior({ id: 'urgent', order: 10, when: c => c.player.panel === 'x', run: function* (c) {
      trace.push('urgent-start');
      yield c.act.waitUntil(x => x.player.panel !== 'x');
      trace.push('urgent-end');
    } });
    Npc.behavior({ id: 'long', order: 20, resumable: true, when: c => c.self.x === 1, run: function* (c) {
      trace.push('long-start');
      yield c.act.waitUntil(x => x.time.frame >= 700);
      trace.push('long-end');
    } });
  `);
  tick(env);                               // 516：long 启动并挂起
  let info = JSON.parse(env.run('JSON.stringify(Npc.inspect())'));
  assert.strictEqual(info.active, 'long');
  env.run("panel = 'x'"); tick(env);       // 532：urgent 启动；long 被挂起而不是取消
  info = JSON.parse(env.run('JSON.stringify(Npc.inspect())'));
  assert.strictEqual(info.active, 'urgent');
  assert.deepStrictEqual(info.suspended, ['long']);
  assert.strictEqual(info.stats.cancelled, 0);
  env.run("panel = ''"); tick(env);        // 548：urgent 的 guard 失败被取消；long 在 20 槽恢复
  info = JSON.parse(env.run('JSON.stringify(Npc.inspect())'));
  assert.strictEqual(info.active, 'long');
  assert.deepStrictEqual(info.suspended, []);
  assert.strictEqual(info.stats.cancelled, 1);   // 只有 urgent 被取消，long 的现场保留
  env.run('t = 700'); tick(env);           // 716：long 的等待成立，正常跑完
  info = JSON.parse(env.run('JSON.stringify(Npc.inspect())'));
  assert.strictEqual(info.active, null);
  assert.deepStrictEqual(JSON.parse(env.run('JSON.stringify(trace)')), ['long-start', 'urgent-start', 'long-end']);
  assert.strictEqual(info.stats.completed, 1);   // 只有 long 正常完成（urgent 被取消）
  assert.strictEqual(info.stats.started, 2);
});

test('kernel: a suspended behavior whose guard fails is cancelled instead of resumed', () => {
  const env = kernelEnv();
  env.run(`
    Npc.behavior({ id: 'urgent', order: 10, when: c => c.player.panel === 'x', run: function* (c) {
      trace.push('urgent-start');
      yield c.act.waitUntil(x => x.player.panel !== 'x');
      trace.push('urgent-end');
    } });
    Npc.behavior({ id: 'long', order: 20, resumable: true, when: c => c.self.x === 1, run: function* (c) {
      trace.push('long-start');
      yield c.act.waitUntil(x => x.time.frame >= 700);
      trace.push('never');
    } });
  `);
  tick(env);                                 // long 启动
  env.run("panel = 'x'"); tick(env);         // urgent 抢占，long 挂起
  env.run("panel = ''; pet.x = 2");          // long 的 guard（when：x===1）已不成立
  tick(env);
  const info = JSON.parse(env.run('JSON.stringify(Npc.inspect())'));
  assert.strictEqual(info.active, null);
  assert.deepStrictEqual(info.suspended, []);
  assert.strictEqual(info.stats.cancelled, 2);   // urgent 被 guard 取消 + 挂起中的 long guard 失败被取消
  assert.deepStrictEqual(JSON.parse(env.run('JSON.stringify(trace)')), ['long-start', 'urgent-start']);
});

test('kernel: modules can author custom wait actions (yield any { wait(ctx) })', () => {
  const env = kernelEnv();
  env.run(`
    Npc.action('waitForX', n => ({ wait: ctx => ctx.self.x >= n ? { x: ctx.self.x } : false }));
    Npc.behavior({ id: 'w', when: c => true, run: function* (c) {
      const r = yield c.act.waitForX(3);
      trace.push('done:' + r.x);
    } });
  `);
  tick(env);
  assert.deepStrictEqual(JSON.parse(env.run('JSON.stringify(trace)')), []);
  env.run('pet.x = 3'); tick(env);
  assert.deepStrictEqual(JSON.parse(env.run('JSON.stringify(trace)')), ['done:3']);
});

// ------------------------------------------------------- observability (trace / owners)

test('kernel: trace() records stimuli and behavior lifecycle; unanswered stimuli are counted', () => {
  const env = kernelEnv();
  env.run(`
    Npc.reflex({ id: 'r', on: 'poke', run: (c, d) => trace.push('r:' + d) });
    Npc.behavior({ id: 'once', when: c => true, run: function* (c) { c.stimulus('poke', 1); c.stimulus('nobody', 2); } });
  `);
  tick(env);
  const tr = JSON.parse(env.run('JSON.stringify(Npc.trace())'));
  assert.deepStrictEqual(tr.map(e => e.kind + ':' + (e.type || e.id) + ':' + (e.event || e.handled)), [
    'behavior:once:start', 'stimulus:poke:1', 'stimulus:nobody:0', 'behavior:once:done',
  ]);
  assert.deepStrictEqual(JSON.parse(env.run('JSON.stringify(Npc.trace(2))')).map(e => e.type || e.id), ['nobody', 'once']);
  assert.deepStrictEqual(JSON.parse(env.run('JSON.stringify(Npc.trace(0))')), []);
  const info = JSON.parse(env.run('JSON.stringify(Npc.inspect())'));
  assert.strictEqual(info.stats.unhandled, 1);
  assert.deepStrictEqual(info.unhandledStimuli, { nobody: 1 });
});

test('kernel: registrations are attributed to the module being set up (Modules.current)', () => {
  const env = kernelEnv();
  assert.strictEqual(env.run('Modules.current()'), null);
  env.run(`
    Modules.defineModule({ id: 'alpha', setup(api) {
      api.npc.action('alphaAct', () => 1);
      api.npc.perceptProvider('alphaP', () => 1);
      api.npc.behavior({ id: 'alphaBeh', order: 1, when: () => false, run: function* () {} });
      api.npc.system({ id: 'alphaSys', order: 2, run: () => {} });
      api.npc.reflex({ id: 'alphaRef', on: 'alpha', run: () => {} });
    } });
    Modules.boot();
  `);
  assert.strictEqual(env.run('Modules.current()'), null);
  const info = JSON.parse(env.run('JSON.stringify(Npc.inspect())'));
  assert.deepStrictEqual(info.owners, {
    actions: { alphaAct: 'alpha' },
    percepts: { alphaP: 'alpha' },
    rules: { alphaBeh: 'alpha', alphaSys: 'alpha' },
    reflexes: { alphaRef: 'alpha' },
  });
});
