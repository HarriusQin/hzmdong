// 一颗小冻 · 14 NPC 上下文 ctx：内核每拍构建的只读快照（感知惰性求值）
const NpcCtx = (() => {
  function snapshotWorld() {
    const list = [];
    for (const k of dishes) {
      const p = g[k];
      list.push(Object.freeze({
        key: k, food: p.food || '', served: p.served || 0,
        where: p.where || '', surface: p.surface || '', x: p.x || 0, y: p.y || 0,
      }));
    }
    return Object.freeze({
      stage: g.stage,
      day: g.day,
      ill: ill(g, now),
      heat: !!g.heatAt,
      refusing: !!g.refuses,
      wet: !!room.wet,
      night: bedtime(g, now),
      study: g.study ? Object.freeze({ start: g.study.start, rest: !!g.study.rest }) : null,
      favorites: Object.freeze((g.favorites || []).slice()),
      dishes: Object.freeze(list),
    });
  }

  function snapshotSelf() {
    return Object.freeze({
      x: pet.x, y: pet.y, at: pet.at, hidden: !!pet.hidden,
      moving: !!pet.move, since: pet.since, arc: pet.arc,
    });
  }

  function snapshotNpc() {
    return Object.freeze({
      mealMove: room.mealMove,
      mealAt: room.mealAt,
      running: room.running,
      volley: !!room.volley,
      refusing: !!g.refuses,
      nextAct: pet.nextAct,
      nextTalk: pet.nextTalk,
      nextBlink: pet.nextBlink,
      listenUntil: pet.listenUntil,
      untilWake: pet.untilWake,
      napUntil: g.napUntil || 0,
      restedUntil: g.restedUntil || 0,
    });
  }

  function snapshotPlayer() {
    return Object.freeze({
      panel: panel || '',
      dragging: !!drag,
      dragKind: drag ? drag.k : null,
      dragMoved: !!(drag && drag.moved),
      carry: carry || null,
      away: !!away,
      zoom,
    });
  }

  function build({ perceptDefs, act, stimulus }) {
    const base = {
      time: Object.freeze({ wall: now, frame: t }),
      world: snapshotWorld(),
      self: snapshotSelf(),
      npc: snapshotNpc(),
      player: snapshotPlayer(),
    };
    const cache = new Map();
    const p = {};
    for (const [name, fn] of perceptDefs) {
      Object.defineProperty(p, name, {
        enumerable: true,
        get() {
          if (!cache.has(name)) cache.set(name, fn(base));
          return cache.get(name);
        },
      });
    }
    base.p = Object.freeze(p);
    base.rng = () => Math.random();
    base.emit = (type, data) => Modules.events.emit(type, data);
    base.stimulus = (type, data) => stimulus(type, data);
    base.act = act;
    return Object.freeze(base);
  }

  return Object.freeze({ build });
})();
