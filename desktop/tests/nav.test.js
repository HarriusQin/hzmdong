'use strict';
// Tests for the nav module (grid A* pathfinding + settle() integration).
// Default-off: existing equivalence tests keep using the legacy hand-written waypoints.

const test = require('node:test');
const assert = require('node:assert');
const { createGame } = require('./harness/game');

const NAMING = `(() => {
  g.hue = 7; g.gender = 0; g.name = '桃冻';
  g.stage = 'name'; arrive(g, now); show(''); save(g);
  settle('rug', true); pet.untilWake = now + 10 * 60000; pet.nextTalk = t + 4200;
  happy(true, 'name'); sound('hop'); flare(238, 254);
})()`;

function liveGame(seed = 42) {
  const game = createGame('web', { seed });
  game.run(NAMING);
  game.step(30);
  return game;
}

function navOn(game) { game.run('Npc.act("navSetEnabled", true)'); return game; }
function walkable(game, x, y) { return game.run(`Npc.act("navWalkable", ${x}, ${y})`); }
function route(game, from, to) {
  return JSON.parse(game.run(`JSON.stringify(Npc.act("navRoute", ${from[0]}, ${from[1]}, ${to[0]}, ${to[1]}))`));
}
function lineClear(game, a, b) {
  return game.run(`Npc.act("navClearLine", ${a[0]}, ${a[1]}, ${b[0]}, ${b[1]})`);
}
function length(pts, start) {
  let len = 0, cur = start;
  for (const p of pts) { len += Math.hypot(p[0] - cur[0], p[1] - cur[1]); cur = p; }
  return Math.round(len);
}

test('nav: module is registered and disabled by default', () => {
  const game = liveGame();
  const mods = JSON.parse(game.run('JSON.stringify(Modules.list())')).map(m => m.id);
  assert.ok(mods.includes('nav'));
  assert.strictEqual(game.run('Npc.act("navEnabled")'), false);
  // 关闭时 settle 只走旧路点：navRoute 直接返回 null
  assert.strictEqual(game.run('Npc.act("navRoute", 239, 273, 224, 390)'), null);
});

test('nav: walkable separates open floor from furniture, walls and rails', () => {
  const game = navOn(liveGame());
  // 可走：房间常用落点与旧手工门洞路点
  for (const [x, y] of [[239, 273], [341, 333], [235, 267], [162, 253], [101, 349], [224, 390], [227, 385], [284, 340], [188, 343], [124, 285]]) {
    assert.strictEqual(walkable(game, x, y), true, 'expected walkable at ' + x + ',' + y);
  }
  // 不可走：厨房台面、冰箱、浴室隔墙、浴室门洞、阳台栏杆、床/浴缸/椅子落点
  assert.strictEqual(walkable(game, 192, 197), false);     // 台面（平面 u=60,v=20）
  assert.strictEqual(walkable(game, 92, 257), false);      // 冰箱（平面 u=170,v=30）
  assert.strictEqual(walkable(game, 66, 270), false);      // 浴室隔墙（平面 u=196,v=30）
  assert.strictEqual(walkable(game, 116, 295), true);      // 浴室门洞（平面 u=196,v=80）
  assert.strictEqual(walkable(game, 325, 360), false);     // 阳台栏杆（平面 u=157,v=250）
  assert.strictEqual(walkable(game, 445, 308), false);     // 床上的落点
  assert.strictEqual(walkable(game, 53, 289), false);      // 浴缸里的落点
  assert.strictEqual(walkable(game, 339, 255), false);     // 椅子上的落点
});

test('nav: A* routes stay on walkable cells and pass the porch gate', () => {
  const game = navOn(liveGame());
  const from = [239, 273], to = [224, 390];
  const r = route(game, from, to);
  assert.ok(Array.isArray(r) && r.length >= 2, 'expected a multi-waypoint route');
  assert.deepStrictEqual(r[r.length - 1], to);
  let prev = from;
  for (const p of r) {
    assert.strictEqual(walkable(game, p[0], p[1]), true, 'waypoint should be walkable: ' + p);
    assert.strictEqual(lineClear(game, prev, p), true, 'segment should be clear: ' + prev + ' -> ' + p);
    prev = p;
  }
  // 终点在阳台（平面 u>157 且 v>161）
  assert.ok(r.some(([x, y]) => { const u = y - 157 - (x - 232) / 2, v = y - 157 + (x - 232) / 2; return u >= 157 && v >= 161; }));
  // 比旧版手工门洞路点（251px）明显更短
  assert.ok(length(r, from) < 200, 'route length ' + length(r, from));
});

test('nav: furniture targets snap to the nearest free cell then hop on', () => {
  const game = navOn(liveGame());
  const from = [239, 273];
  for (const to of [[53, 289], [445, 308], [339, 255]]) {
    const r = route(game, from, to);
    assert.ok(r && r.length >= 2, 'route to ' + to);
    assert.deepStrictEqual(r[r.length - 1], to);
    const anchor = r[r.length - 2];
    assert.strictEqual(walkable(game, anchor[0], anchor[1]), true, 'approach cell for ' + to);
    // 倒数第二段到锚点之前都应可走（最后一段是跳上家具）
    let prev = from;
    for (let i = 0; i < r.length - 1; i++) {
      assert.strictEqual(lineClear(game, prev, r[i]), true, 'segment ' + prev + ' -> ' + r[i]);
      prev = r[i];
    }
  }
  // 起点在家具上（浴缸）时，第一段跳下到最近可走格，之后各段可走
  const start = [53, 289], to = [224, 390];
  const r = route(game, start, to);
  assert.ok(r && r.length >= 2);
  assert.strictEqual(walkable(game, r[0][0], r[0][1]), true, 'first waypoint off the tub should be walkable');
  assert.deepStrictEqual(r[r.length - 1], to);
  for (let i = 1; i < r.length; i++) {
    assert.strictEqual(lineClear(game, r[i - 1], r[i]), true);
  }
});

test('nav: settle() walks the A* route when enabled and keeps legacy waypoints when off', () => {
  // 关闭（默认）：跨区仍走旧版手工门洞路点
  const off = liveGame();
  off.run("pet.x=239; pet.y=273; pet.at='rug'; pet.move=null;");
  off.run("Npc.act('settle', 'garden');");
  let mv = JSON.parse(off.run('JSON.stringify(pet.move)'));
  assert.deepStrictEqual([mv.x, mv.y], [287, 322]);                  // right 门洞第一点
  assert.deepStrictEqual(mv.points, [[284, 340], [261, 351], [224, 390]]);

  // 开启：settle 用 navRoute 的路点推进，逐渐走到目标
  const on = navOn(liveGame());
  on.run("pet.x=239; pet.y=273; pet.at='rug'; pet.move=null;");
  const r = route(on, [239, 273], [224, 390]);
  on.run("Npc.act('settle', 'garden');");
  mv = JSON.parse(on.run('JSON.stringify(pet.move)'));
  assert.deepStrictEqual([mv.x, mv.y], r[0]);
  assert.deepStrictEqual(mv.points, r.slice(1));
  for (let i = 0; i < 400 && on.run('!!pet.move'); i++) on.step(1);
  assert.strictEqual(on.run('!!pet.move'), false);
  assert.strictEqual(on.run('pet.x'), 224);
  assert.strictEqual(on.run('pet.y'), 390);
  assert.strictEqual(on.run('pet.at'), 'garden');
});
