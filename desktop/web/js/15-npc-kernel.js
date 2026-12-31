// 一颗小冻 · 15 NPC 行为内核：规则表（system 系统 + behavior 行为）按 order 统一排序，Npc.tick() 每帧按序推进；
// 另有反射层：Npc.stimulus(type, data) 同步触发 Npc.reflex({ on, run }) 注册的反应脚本（玩家交互等外部事件）。
const Npc = (() => {
  const perceptDefs = new Map();
  const actionDefs = new Map();
  const rules = [];
  const reflexes = [];
  const stats = { ticks: 0, started: 0, completed: 0, cancelled: 0, stimuli: 0, reflexCalls: 0 };
  let active = null;
  let actCache = null;
  let stimulusSeq = 0;
  const stimulusLog = [];
  const STIMULUS_LOG_MAX = 200;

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
  // 等待一条类型匹配（或 matcher(record) 为真）的刺激；命中时以 { seq, type, data } 恢复脚本
  const waitForStimulus = matcher => {
    const match = typeof matcher === 'function' ? matcher : rec => rec.type === matcher;
    const since = stimulusSeq;
    return {
      wait: () => {
        for (const rec of stimulusLog) if (rec.seq > since && match(rec)) return rec;
        return false;
      },
    };
  };
  actionDefs.set('waitUntil', waitUntil);
  actionDefs.set('wait', wait);
  actionDefs.set('waitForStimulus', waitForStimulus);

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

  function ruleOrder(def) {
    if (def.order !== undefined && !Number.isFinite(def.order)) throw new Error('rule order must be a number: ' + def.id);
    return def.order === undefined ? 0 : def.order;
  }

  function pushRule(rule) {
    if (rules.some(r => r.id === rule.id)) throw new Error('rule already registered: ' + rule.id);
    rules.push(Object.freeze(rule));
    rules.sort((a, b) => a.order - b.order);
  }

  // 行为：轮到自己时可接管本拍的规则（同步脚本或生成器脚本）
  function behavior(def) {
    if (!def || typeof def.id !== 'string' || !def.id) throw new Error('behavior: id required');
    if (typeof def.run !== 'function') throw new Error('behavior needs run(): ' + def.id);
    if (typeof def.when !== 'function') throw new Error('behavior needs when(ctx): ' + def.id);
    if (def.guard !== undefined && typeof def.guard !== 'function') throw new Error('behavior guard must be a function: ' + def.id);
    pushRule({
      kind: 'behavior',
      id: def.id,
      order: ruleOrder(def),
      when: def.when,
      guard: def.guard || def.when,
      run: def.run,
    });
    return def.id;
  }

  // 系统：每拍按 order 执行、不接管本拍（不阻断后续规则）的同步规则，可带 when 条件
  function system(def) {
    if (!def || typeof def.id !== 'string' || !def.id) throw new Error('system: id required');
    if (typeof def.run !== 'function') throw new Error('system needs run(ctx): ' + def.id);
    if (def.when !== undefined && typeof def.when !== 'function') throw new Error('system when must be a function: ' + def.id);
    pushRule({
      kind: 'system',
      id: def.id,
      order: ruleOrder(def),
      when: def.when || null,
      run: def.run,
    });
    return def.id;
  }

  // 反射：对刺激的同步反应脚本。run(ctx, data) 可为普通函数或生成器脚本，但不得 yield 等待
  // （需要跨帧的反应请注册 behavior，用 waitForStimulus 等脚本）。order 决定同一刺激下多条反射的顺序。
  function reflex(def) {
    if (!def || typeof def.id !== 'string' || !def.id) throw new Error('reflex: id required');
    const on = Array.isArray(def.on) ? def.on.slice() : [def.on];
    if (!on.length || on.some(t => typeof t !== 'string' || !t)) throw new Error('reflex needs on: stimulus type(s): ' + def.id);
    if (typeof def.run !== 'function') throw new Error('reflex needs run(ctx, data): ' + def.id);
    if (def.when !== undefined && typeof def.when !== 'function') throw new Error('reflex when must be a function: ' + def.id);
    if (reflexes.some(r => r.id === def.id)) throw new Error('reflex already registered: ' + def.id);
    reflexes.push(Object.freeze({ id: def.id, on: Object.freeze(on), order: ruleOrder(def), when: def.when || null, run: def.run }));
    reflexes.sort((a, b) => a.order - b.order);
    return def.id;
  }

  function runReflex(ref, ctx, data) {
    stats.reflexCalls++;
    const out = ref.run(ctx, data);
    if (out && typeof out.next === 'function' && typeof out.return === 'function') {
      const r = out.next();
      if (!r.done) throw new Error('reflex ' + ref.id + ' must be synchronous (cannot wait)');
    }
  }

  // 发出刺激：按 order 依次同步执行匹配的反射，每条反射拿到当场新建的 ctx（能看到前一条反射的改动）；
  // 返回被触发的反射数。刺激同时记入日志，供脚本里的 waitForStimulus 等待。
  function stimulus(type, data) {
    if (typeof type !== 'string' || !type) throw new Error('stimulus: type required');
    stats.stimuli++;
    stimulusSeq++;
    stimulusLog.push(Object.freeze({ seq: stimulusSeq, type, data }));
    if (stimulusLog.length > STIMULUS_LOG_MAX) stimulusLog.shift();
    let handled = 0;
    for (const ref of reflexes) {
      if (!ref.on.includes(type)) continue;
      const ctx = makeCtx();
      if (ref.when && !ref.when(ctx, data)) continue;
      runReflex(ref, ctx, data);
      handled++;
    }
    return handled;
  }

  function makeCtx() {
    return NpcCtx.build({ perceptDefs, act: buildActions(), stimulus });
  }

  // 在 tick 之外调用已注册的动作原语（旧代码/适配层与模块间调用都走这里）
  function act(name, ...args) {
    const fn = actionDefs.get(name);
    if (typeof fn !== 'function') throw new Error('unknown action: ' + name);
    return fn(...args);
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

  // 启动一个行为：同步跑完就直接返回是否接管本拍，且不触碰其它挂起中的行为；
  // 只有 yield 了等待动作的脚本才成为 active（同一时刻只保留一个挂起中的行为）。
  function begin(rule, ctx) {
    stats.started++;
    const gen = rule.run(ctx);
    const first = gen.next();
    if (first.done) {
      if (first.value === false) return false;   // 同步完成且声明本拍不接管
      stats.completed++;
      return true;
    }
    if (!first.value || typeof first.value.wait !== 'function') {
      throw new Error('behavior ' + rule.id + ' yielded an unsupported action');
    }
    if (active) cancelActive();
    active = { def: rule, gen, action: first.value };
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

  // 每帧按 order 依次执行全部规则：
  //  - system：条件满足就执行，不接管本拍，继续后面的规则
  //  - behavior：轮到自己时先推进活动中的自己（guard 失败即取消）；否则 when 成立就启动
  // 任一 behavior 接管本拍即返回 true，后续规则本拍不再执行（等价于旧 routine 的 return）
  function tick() {
    stats.ticks++;
    for (const rule of rules) {
      if (rule.kind === 'system') {
        const ctx = makeCtx();
        if (!rule.when || rule.when(ctx)) rule.run(ctx);
        continue;
      }
      if (active && active.def === rule) {
        if (rule.guard(makeCtx())) { advance(); return true; }
        cancelActive();
      }
      const ctx = makeCtx();
      if (rule.when(ctx) && begin(rule, ctx)) return true;
    }
    return false;
  }

  function inspect() {
    return {
      active: active ? active.def.id : null,
      behaviors: rules.filter(r => r.kind === 'behavior').map(r => r.id),
      systems: rules.filter(r => r.kind === 'system').map(r => r.id),
      reflexes: reflexes.map(r => r.id),
      percepts: [...perceptDefs.keys()],
      actions: [...actionDefs.keys()],
      stats: { ...stats },
    };
  }

  return Object.freeze({ perceptProvider, action, behavior, system, reflex, stimulus, act, tick, inspect });
})();
