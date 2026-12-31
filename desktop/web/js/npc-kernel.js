// 一颗小冻 · NPC 行为内核：
//  - 规则表：system 系统 + behavior 行为按 order 统一排序，Npc.tick() 每帧按序推进；
//  - 反射层：Npc.stimulus(type, data) 同步触发 Npc.reflex({ on, run }) 注册的反应脚本（玩家交互等外部事件）；
//  - 行为槽：主行为槽（至多一个挂起中的主行为）、并行行为槽（concurrent: true，可多个同时挂起）、
//    可恢复挂起（resumable: true，被抢占时保存现场而不取消，轮到自己 order 槽时再恢复）；
//  - 观测：Npc.inspect() 结构快照、Npc.trace(n) 最近执行时间线、未处理刺激统计、注册归属（模块 id）。
const Npc = (() => {
  // ---- 注册表 ----------------------------------------------------------------
  const perceptDefs = new Map();   // 感知名 -> fn(ctx)，模块 setup 时用 perceptProvider 注册，结果挂在 ctx.p.*
  const actionDefs = new Map();    // 动作名 -> fn(...args)，挂在 ctx.act.*，也可用 Npc.act(name, ...args) 调用
  const rules = [];                // system + behavior 规则表，按 order 升序（同 order 保持注册顺序）
  const reflexes = [];             // 反射表，按 order 升序
  // 注册归属：记录动作/感知/规则/反射由哪个模块注册（Modules.current()），见 inspect().owners
  const owners = { actions: new Map(), percepts: new Map(), rules: new Map(), reflexes: new Map() };
  // 运行统计：unhandled = 没有任何反射实际执行的刺激次数（类型拼错或缺接收方的信号）
  const stats = { ticks: 0, started: 0, completed: 0, cancelled: 0, stimuli: 0, reflexCalls: 0, unhandled: 0 };

  // ---- 行为槽 ----------------------------------------------------------------
  let active = null;               // 主行为槽：{ def, gen, action }（同一时刻至多一个）
  const running = new Map();       // 并行行为槽：rule -> { def, gen, action }（concurrent: true，可多个同时挂起）
  const suspended = new Map();     // 被抢占挂起的主行为：rule -> { def, gen, action }（resumable: true）

  let actCache = null;             // ctx.act 的冻结缓存；注册新动作后置空重建
  let stimulusSeq = 0;
  const stimulusLog = [];
  const STIMULUS_LOG_MAX = 200;    // 刺激日志容量（供 waitForStimulus 回看最近事件）
  const unhandledTypes = new Map(); // 未处理刺激类型 -> 次数（inspect().unhandledStimuli）

  // ---- 执行时间线（环形缓冲） -------------------------------------------------
  // 记录刺激派发与行为生命周期（start/done/cancel/suspend/resume），供调试与测试排查；满后丢最旧记录。
  const traceLog = [];
  const TRACE_LOG_MAX = 300;
  let traceSeq = 0;
  function record(kind, fields) {
    traceSeq++;
    traceLog.push(Object.freeze(Object.assign({ seq: traceSeq, kind }, fields)));
    if (traceLog.length > TRACE_LOG_MAX) traceLog.shift();
  }
  // 返回最近 limit 条时间线记录（副本，可直接 JSON.stringify / console.log）
  function trace(limit = 50) {
    if (typeof limit !== 'number' || limit <= 0) return [];
    return traceLog.slice(-limit).map(e => Object.assign({}, e));
  }

  // 注册归属：模块 setup 期间 Modules.current() 给出正在加载的模块 id；无模块环境（如内核单测）为 null
  function ownerId() {
    return (typeof Modules !== 'undefined' && typeof Modules.current === 'function') ? Modules.current() : null;
  }
  function claim(map, id) {
    const own = ownerId();
    if (own) map.set(id, own);
  }

  // ---- 等待原语（动作机制） ---------------------------------------------------
  // 动作原语挂在 ctx.act 上：普通函数直接调用即生效；
  // 需要等待的则 yield 一个 { wait(ctx) } 对象，wait 返回真值时把该值交回脚本。
  // 模块也可以自己用 Npc.action 注册返回 { wait(ctx) } 的自定义等待动作。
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
    claim(owners.percepts, name);
    return name;
  }

  function action(name, fn) {
    if (typeof name !== 'string' || !name) throw new Error('action: name required');
    if (typeof fn !== 'function') throw new Error('action: fn required: ' + name);
    if (actionDefs.has(name)) throw new Error('action already registered: ' + name);
    actionDefs.set(name, fn);
    claim(owners.actions, name);
    actCache = null;
    return name;
  }

  function ruleOrder(def) {
    if (def.order !== undefined && !Number.isFinite(def.order)) throw new Error('rule order must be a number: ' + def.id);
    return def.order === undefined ? 0 : def.order;
  }

  function pushRule(rule) {
    if (rules.some(r => r.id === rule.id)) throw new Error('rule already registered: ' + rule.id);
    if (rule.owner) owners.rules.set(rule.id, rule.owner);
    rules.push(Object.freeze(rule));
    rules.sort((a, b) => a.order - b.order);
  }

  // 行为：轮到自己时可接管本拍的规则（同步脚本或生成器脚本）。两种可选模式：
  //  - concurrent: true 并行行为：拥有独立的挂起槽，可多个同时运行；每拍轮到自己的 order 槽时推进一步，
  //    但**永不接管本拍**（不阻断后续规则），也不受主行为槽的取消/挂起影响（只由自己的 guard 判定去留）。
  //  - resumable: true 可恢复行为：主行为槽里被更高优先级（更小 order）的行为抢占时，不调用 gen.return() 取消，
  //    而是保存生成器与当前等待放进 suspended；之后轮到自己 order 槽且 guard 仍成立时，从原处继续执行。
  //    不声明 resumable 的行为保持旧语义：被抢占即取消（stats.cancelled++）。
  // 两种模式互斥。
  function behavior(def) {
    if (!def || typeof def.id !== 'string' || !def.id) throw new Error('behavior: id required');
    if (typeof def.run !== 'function') throw new Error('behavior needs run(): ' + def.id);
    if (typeof def.when !== 'function') throw new Error('behavior needs when(ctx): ' + def.id);
    if (def.guard !== undefined && typeof def.guard !== 'function') throw new Error('behavior guard must be a function: ' + def.id);
    if (def.concurrent !== undefined && typeof def.concurrent !== 'boolean') throw new Error('behavior concurrent must be a boolean: ' + def.id);
    if (def.resumable !== undefined && typeof def.resumable !== 'boolean') throw new Error('behavior resumable must be a boolean: ' + def.id);
    if (def.concurrent && def.resumable) throw new Error('behavior cannot be both concurrent and resumable: ' + def.id);
    pushRule({
      kind: 'behavior',
      id: def.id,
      order: ruleOrder(def),
      when: def.when,
      guard: def.guard || def.when,
      run: def.run,
      concurrent: !!def.concurrent,
      resumable: !!def.resumable,
      owner: ownerId(),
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
      owner: ownerId(),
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
    claim(owners.reflexes, def.id);
    reflexes.sort((a, b) => a.order - b.order);
    return def.id;
  }

  // 同步执行一条反射脚本：生成器脚本必须立刻跑完（yield 等待 = 编程错误）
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
  // 若没有任何反射实际执行（类型拼错/无接收方/全被 when 过滤），计入 stats.unhandled 与 unhandledStimuli，不抛错。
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
    if (!handled) {
      stats.unhandled++;
      unhandledTypes.set(type, (unhandledTypes.get(type) || 0) + 1);
    }
    record('stimulus', { type, handled });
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

  // ---- 生成器槽推进 -----------------------------------------------------------
  // 推进一个挂起中的行为槽：每次判断等待条件都用当场重建的新 ctx（脚本里的即时动作可能刚改过世界），
  // 同一拍内可连续跨过多个已成立的等待。返回 true 表示仍在挂起（槽里保留），false 表示脚本已结束；
  // 抛错表示脚本 yield 了不支持的值或跑飞（由调用方把该槽清掉）。
  function advanceEntry(entry) {
    let spins = 0;
    for (;;) {
      if (++spins > 100) throw new Error('behavior ' + entry.def.id + ' runaway loop');
      const hit = entry.action.wait(makeCtx());
      if (!hit) return true;
      const r = entry.gen.next(hit);
      if (r.done) {
        if (r.value !== false) stats.completed++;   // 生成器 return false 表示只观察不接管（不计完成）
        return false;
      }
      if (!r.value || typeof r.value.wait !== 'function') {
        throw new Error('behavior ' + entry.def.id + ' yielded an unsupported action');
      }
      entry.action = r.value;
    }
  }

  // 取消一个槽里的行为：从槽里移除的活由调用方做，这里只计数并让生成器执行 finally/return 清理
  function cancelEntry(entry) {
    stats.cancelled++;
    record('behavior', { id: entry.def.id, event: 'cancel' });
    try { entry.gen.return(); } catch (err) { /* 清理失败不阻塞本拍 */ }
  }

  // 推进主行为槽；若脚本结束则清空 active 并记录 trace
  function advanceMain() {
    if (!active) return;
    const entry = active;
    try {
      if (!advanceEntry(entry)) {
        active = null;
        record('behavior', { id: entry.def.id, event: 'done' });
      }
    } catch (err) {
      active = null;
      throw err;
    }
  }

  // 启动一个主行为：同步跑完就直接返回是否接管本拍，且不触碰其它挂起中的行为；
  // 只有 yield 了等待动作的脚本才成为 active（同一时刻至多一个主行为挂起）。
  // 若此时已有主行为：resumable 的挂起保存，其余按旧语义取消。
  function begin(rule, ctx) {
    stats.started++;
    record('behavior', { id: rule.id, event: 'start' });
    const gen = rule.run(ctx);
    const first = gen.next();
    if (first.done) {
      record('behavior', { id: rule.id, event: 'done' });
      if (first.value === false) return false;   // 同步完成且声明本拍不接管
      stats.completed++;
      return true;
    }
    if (!first.value || typeof first.value.wait !== 'function') {
      throw new Error('behavior ' + rule.id + ' yielded an unsupported action');
    }
    if (active) suspendOrCancelActive();
    active = { def: rule, gen, action: first.value };
    advanceMain();
    return true;
  }

  function cancelActive() {
    if (!active) return;
    const cur = active;
    active = null;
    cancelEntry(cur);
  }

  // 新主行为要接管主槽时处理原有的主行为：可恢复的挂起（保留生成器与当前等待），否则取消
  function suspendOrCancelActive() {
    if (active.def.resumable) {
      suspended.set(active.def, active);
      record('behavior', { id: active.def.id, event: 'suspend' });
      active = null;
    } else {
      cancelActive();
    }
  }

  // ---- 并行行为槽 --------------------------------------------------------------
  // 启动一个并行行为并立刻推进一次（与主行为的 begin 一致：同一拍内可跨过已成立的等待）
  function startConcurrent(rule, ctx) {
    stats.started++;
    record('behavior', { id: rule.id, event: 'start', slot: 'concurrent' });
    const gen = rule.run(ctx);
    const first = gen.next();
    if (first.done) {
      record('behavior', { id: rule.id, event: 'done', slot: 'concurrent' });
      if (first.value !== false) stats.completed++;
      return;
    }
    if (!first.value || typeof first.value.wait !== 'function') {
      throw new Error('behavior ' + rule.id + ' yielded an unsupported action');
    }
    const entry = { def: rule, gen, action: first.value };
    running.set(rule, entry);
    try {
      if (!advanceEntry(entry)) {
        running.delete(rule);
        record('behavior', { id: rule.id, event: 'done', slot: 'concurrent' });
      }
    } catch (err) {
      running.delete(rule);
      throw err;
    }
  }

  // 每拍轮到并行行为的 order 槽时调用：在跑就查 guard 并推进（guard 失败即取消）；没跑且 when 成立就启动
  function stepConcurrent(rule) {
    const entry = running.get(rule);
    if (entry) {
      if (!rule.guard(makeCtx())) {
        running.delete(rule);
        cancelEntry(entry);
        return;
      }
      try {
        if (!advanceEntry(entry)) {
          running.delete(rule);
          record('behavior', { id: rule.id, event: 'done', slot: 'concurrent' });
        }
      } catch (err) {
        running.delete(rule);
        throw err;
      }
      return;
    }
    const ctx = makeCtx();
    if (rule.when(ctx)) startConcurrent(rule, ctx);
  }

  // 每帧按 order 依次执行全部规则（任一 behavior 接管本拍即返回 true，后续规则本拍不再执行，等价于旧 routine 的 return）：
  //  - system：条件满足就执行，不接管本拍，继续后面的规则
  //  - behavior（concurrent）：在自己的独立槽里推进/启动，永不接管本拍
  //  - behavior（可恢复且处于 suspended）：guard 成立则恢复为主行为并接管本拍；不成立则取消后按普通规则重新判断
  //  - behavior（主行为）：轮到自己时先推进挂起中的自己（guard 失败即取消）；否则 when 成立就启动
  function tick() {
    stats.ticks++;
    for (const rule of rules) {
      if (rule.kind === 'system') {
        const ctx = makeCtx();
        if (!rule.when || rule.when(ctx)) rule.run(ctx);
        continue;
      }
      if (rule.concurrent) {
        stepConcurrent(rule);
        continue;
      }
      if (suspended.has(rule)) {
        const entry = suspended.get(rule);
        const ctx = makeCtx();
        suspended.delete(rule);
        if (rule.guard(ctx)) {
          // 恢复：若此刻主槽被别的行为占着（例如更晚 order 的新行为），按抢占规则挂起或取消它
          if (active) suspendOrCancelActive();
          active = entry;
          record('behavior', { id: rule.id, event: 'resume' });
          advanceMain();
          return true;
        }
        cancelEntry(entry);
      }
      if (active && active.def === rule) {
        if (rule.guard(makeCtx())) { advanceMain(); return true; }
        cancelActive();
      }
      const ctx = makeCtx();
      if (rule.when(ctx) && begin(rule, ctx)) return true;
    }
    return false;
  }

  // ---- 观测 --------------------------------------------------------------------
  function mapToObject(map) {
    const out = {};
    for (const [k, v] of map) out[k] = v;
    return out;
  }

  function inspect() {
    return {
      active: active ? active.def.id : null,
      running: [...running.keys()].map(r => r.id),        // 并行行为槽里挂起中的行为 id
      suspended: [...suspended.keys()].map(r => r.id),    // 被抢占挂起、等待恢复的主行为 id
      behaviors: rules.filter(r => r.kind === 'behavior').map(r => r.id),
      systems: rules.filter(r => r.kind === 'system').map(r => r.id),
      reflexes: reflexes.map(r => r.id),
      percepts: [...perceptDefs.keys()],
      actions: [...actionDefs.keys()],
      stats: { ...stats },
      unhandledStimuli: mapToObject(unhandledTypes),
      owners: {
        actions: mapToObject(owners.actions),
        percepts: mapToObject(owners.percepts),
        rules: mapToObject(owners.rules),
        reflexes: mapToObject(owners.reflexes),
      },
    };
  }

  return Object.freeze({ perceptProvider, action, behavior, system, reflex, stimulus, act, tick, inspect, trace });
})();
