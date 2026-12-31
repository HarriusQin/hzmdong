// 一颗小冻 · NPC 上下文 ctx：内核每拍构建的只读快照（感知惰性求值）
const NpcCtx = (() => {
  // 世界快照：舞台/天数/生病/过热/闹别扭/洗澡水/昼夜/番茄钟/偏好/所有碗盘的状态（只读副本）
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

  // 小冻自身快照：位置/所在处（at）/是否藏起来/是否在移动/进入当前状态的帧 since/跳跃弧高 arc
  function snapshotSelf() {
    return Object.freeze({
      x: pet.x, y: pet.y, at: pet.at, hidden: !!pet.hidden,
      moving: !!pet.move, since: pet.since, arc: pet.arc,
    });
  }

  // 小冻相关状态位快照：端盘标记/开饭时间/进行中的活动/抛球/闹别扭，以及各类行为计时器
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

  // 玩家侧快照：当前面板/是否在拖拽（拖什么、是否已拖动）/手上是否拿着东西/是否离开/缩放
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

  // 组装一份冻结的 ctx：基本信息（time/world/self/npc/player）+ 惰性感知 p.*（首次读取才计算并缓存到本 ctx）+
  // rng / emit / stimulus（发嵌套刺激）/ act（动作原语）。内核每条规则、每条反射都各拿一份新的 ctx。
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
