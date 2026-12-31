'use strict';
// Unit tests for the new foundations: module host (13), ctx (14), NPC kernel (15).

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
  env.run(read('13-module-host.js'), '13-module-host.js');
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
  for (const f of ['13-module-host.js', '14-npc-ctx.js', '15-npc-kernel.js']) env.run(read(f), f);
  return env;
}

function tick(env, ms = 16) {
  env.run(`t += ${ms}; now += ${ms};`);
  return env.run('Npc.preempt()');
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
  assert.deepStrictEqual(info.actions, ['waitUntil', 'wait', 'a']);
  assert.deepStrictEqual(info.stats, { ticks: 0, started: 0, completed: 0, cancelled: 0 });
});

test('kernel: yielding anything but a wait action throws a clear error', () => {
  const env = kernelEnv();
  env.run("Npc.behavior({ id: 'bad', when: () => true, run: function* () { yield 123; } });");
  assert.throws(() => tick(env), /behavior bad yielded an unsupported action/);
  const info = JSON.parse(env.run('JSON.stringify(Npc.inspect())'));
  assert.strictEqual(info.active, null);
  assert.strictEqual(info.stats.started, 1);
});

test('kernel: percept providers run once per context during preempt', () => {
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
