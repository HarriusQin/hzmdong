'use strict';
// Game driver: loads either the frozen upstream baseline or the current web/ build into a
// headless vm sandbox, then advances frames and dispatches player input identically for both.

const fs = require('node:fs');
const path = require('node:path');
const { createEnv } = require('./env');

const ROOT = path.resolve(__dirname, '..', '..');
const WEB = path.join(ROOT, 'web');
const BASELINE = path.join(__dirname, 'fixtures', 'baseline-2.12.8.js');

function webScripts() {
  const html = fs.readFileSync(path.join(WEB, 'index.html'), 'utf8');
  const out = [];
  const re = /<script src="([^"]+)"><\/script>/g;
  let m;
  while ((m = re.exec(html))) out.push(m[1]);
  return out;
}

function createGame(mode, opts = {}) {
  const env = createEnv(opts);
  if (mode === 'baseline') {
    env.run(fs.readFileSync(BASELINE, 'utf8'), 'baseline-2.12.8.js');
  } else if (mode === 'web') {
    for (const rel of webScripts()) {
      env.run(fs.readFileSync(path.join(WEB, rel), 'utf8'), rel);
    }
  } else {
    throw new Error('unknown mode: ' + mode);
  }

  // Pixel rendering is presentation only; skipping redraw keeps the behavioral sim fast.
  // Both builds get the same treatment.
  env.run('redraw = function () {};');

  const DT = 1000 / 60;

  const game = {
    mode,
    env,
    run: env.run,
    clock: env.clock,

    step(frames = 1, dt = DT) {
      for (let i = 0; i < frames; i++) {
        env.clock.frame += dt;
        env.clock.wall += dt;
        env.flushTimers();
        env.run('loop(' + env.clock.frame + ')');
      }
      return game;
    },

    // Advance virtual time until `predicate(game)` is true or maxMs elapses. Returns ms waited.
    runUntil(predicate, maxMs = 60000, dt = DT) {
      let waited = 0;
      while (waited < maxMs) {
        if (predicate(game)) return waited;
        game.step(1, dt);
        waited += dt;
      }
      return predicate(game) ? waited : -1;
    },

    snapshot() {
      return env.run(`JSON.stringify({
        now, t, panel, zoom,
        carry: carry || null,
        away: away || null,
        drag: drag ? { k: drag.k, moved: !!drag.moved } : null,
        g, pet, room
      })`);
    },

    pointer(type, clientX, clientY, opts = {}) {
      const ev = {
        type,
        clientX,
        clientY,
        pointerId: opts.pointerId === undefined ? 1 : opts.pointerId,
        pointerType: opts.pointerType || 'mouse',
        button: 0,
        buttons: type === 'pointerup' ? 0 : 1,
        isPrimary: true,
        preventDefault() {},
        stopPropagation() {},
      };
      env.elements.get('sky').dispatchEvent(ev);
    },

    // Tap in room (game) coordinates: client = game + (100, 8), mapped back by point().
    clickRoom(gx, gy) {
      game.pointer('pointerdown', gx + 100, gy + 8);
      game.pointer('pointerup', gx + 100, gy + 8);
      return game;
    },

    // Tap while a panel is open: modal coordinates map 1:1 through paperView's rect.
    clickModal(gx, gy) {
      game.pointer('pointerdown', gx, gy);
      game.pointer('pointerup', gx, gy);
      return game;
    },

    dragRoom(fromX, fromY, toX, toY, { steps = 10, framesPerStep = 1 } = {}) {
      const x0 = fromX + 100, y0 = fromY + 8, x1 = toX + 100, y1 = toY + 8;
      game.pointer('pointerdown', x0, y0);
      for (let i = 1; i <= steps; i++) {
        game.step(framesPerStep);
        game.pointer('pointermove', x0 + (x1 - x0) * i / steps, y0 + (y1 - y0) * i / steps);
      }
      game.step(framesPerStep);
      game.pointer('pointerup', x1, y1);
      return game;
    },
  };

  return game;
}

module.exports = { createGame, webScripts, ROOT, WEB, BASELINE };
