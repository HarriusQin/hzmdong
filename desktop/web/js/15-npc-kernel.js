// 一颗小冻 · 15 NPC 行为内核：感知/行为/动作注册表 + 每拍仲裁 + 生成器脚本执行器
const Npc = (() => {
  const perceptDefs = new Map();
  const actionDefs = new Map();
  const behaviorList = [];
  const stats = { ticks: 0, started: 0, completed: 0, cancelled: 0 };
  let active = null;
  let actCache = null;

  // 动作原语挂在 ctx.act 上：普通函数直接调用即生效；
  // 需要等待的则 yield 一个 { wait(ctx) } 对象，wait 返回真值时把该值交回脚本。
  const waitUntil = pred => {
    if (typeof pred !== 'function') throw new Error('waitUntil: predicate required');
    return { wait: pred };
  };
  const wait = ms => {
    let from = null;
    return { wait: ctx => { if (from === null) from = ctx.time.frame; return ctx.time.frame - from >= ms; } };
  };
  actionDefs.set('waitUntil', waitUntil);
  actionDefs.set('wait', wait);

  function buildActions() {
    if (!actCache) {
      const act = {};
      for (const [name, fn] of actionDefs) act[name] = fn;
      actCache = Object.freeze(act);
    }
    return actCache;
  }

  function perceptProvider(name, fn) {
    if (typeof name !== 'string' || !name) throw new Error('perceptProvider: name required');
    if (typeof fn !== 'function') throw new Error('perceptProvider: fn required: ' + name);
    if (perceptDefs.has(name)) throw new Error('percept already registered: ' + name);
    perceptDefs.set(name, fn);
    return name;
  }

  function action(name, fn) {
    if (typeof name !== 'string' || !name) throw new Error('action: name required');
    if (typeof fn !== 'function') throw new Error('action: fn required: ' + name);
    if (actionDefs.has(name)) throw new Error('action already registered: ' + name);
    actionDefs.set(name, fn);
    actCache = null;
    return name;
  }

  function behavior(def) {
    if (!def || typeof def.id !== 'string' || !def.id) throw new Error('behavior: id required');
    if (typeof def.run !== 'function') throw new Error('behavior needs run(): ' + def.id);
    if (typeof def.when !== 'function') throw new Error('behavior needs when(ctx): ' + def.id);
    if (def.guard !== undefined && typeof def.guard !== 'function') throw new Error('behavior guard must be a function: ' + def.id);
    if (behaviorList.some(b => b.id === def.id)) throw new Error('behavior already registered: ' + def.id);
    behaviorList.push(Object.freeze({
      id: def.id,
      order: Number.isFinite(def.order) ? def.order : 0,
      when: def.when,
      guard: def.guard || def.when,
      run: def.run,
    }));
    behaviorList.sort((a, b) => a.order - b.order);
    return def.id;
  }

  function makeCtx() {
    return NpcCtx.build({ perceptDefs, act: buildActions() });
  }

  // 恢复生成器；返回 false 表示脚本已结束（active 被清空）
  function resume(value) {
    const cur = active;
    const r = cur.gen.next(value);
    if (r.done) {
      active = null;
      if (r.value !== false) stats.completed++;
      return false;
    }
    if (!r.value || typeof r.value.wait !== 'function') {
      const id = cur.def.id;
      active = null;
      throw new Error('behavior ' + id + ' yielded an unsupported action');
    }
    cur.action = r.value;
    return true;
  }

  // 推进当前活动行为；同一拍内可连续跨过多个已成立的等待。
  // 每次判断等待条件都用当场重建的新 ctx：脚本里的即时动作可能刚改过世界。
  function advance() {
    let spins = 0;
    while (active) {
      if (++spins > 100) throw new Error('behavior ' + active.def.id + ' runaway loop');
      const hit = active.action.wait(makeCtx());
      if (!hit) return;
      if (!resume(hit)) return;
    }
  }

  function start(def, ctx) {
    stats.started++;
    const gen = def.run(ctx);
    active = { def, gen, action: null };
    const first = gen.next();
    if (first.done) {
      active = null;
      if (first.value === false) return false;   // 同步完成且声明本拍不接管
      stats.completed++;
      return true;
    }
    if (!first.value || typeof first.value.wait !== 'function') {
      active = null;
      throw new Error('behavior ' + def.id + ' yielded an unsupported action');
    }
    active.action = first.value;
    advance();
    return true;
  }

  function cancelActive() {
    if (!active) return;
    const cur = active;
    active = null;
    stats.cancelled++;
    try { cur.gen.return(); } catch (err) { /* 清理失败不阻塞本拍 */ }
  }

  // 每拍在 routine 的接管点调用；返回 true 表示本拍已被行为接管（调用方应 return）
  function preempt() {
    stats.ticks++;
    const ctx = makeCtx();
    if (active) {
      if (active.def.guard(ctx)) {
        advance();
        return true;
      }
      cancelActive();
    }
    for (const def of behaviorList) {
      if (!def.when(ctx)) continue;
      if (start(def, ctx)) return true;
    }
    return false;
  }

  function inspect() {
    return {
      active: active ? active.def.id : null,
      behaviors: behaviorList.map(b => b.id),
      percepts: [...perceptDefs.keys()],
      actions: [...actionDefs.keys()],
      stats: { ...stats },
    };
  }

  return Object.freeze({ perceptProvider, action, behavior, preempt, inspect });
})();
