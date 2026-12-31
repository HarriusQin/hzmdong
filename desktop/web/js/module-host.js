// 一颗小冻 · 模块宿主：模块清单 / 依赖排序 / 生命周期 / 事件总线 / 存档切片
// Modules.current() 在模块 setup 期间返回该模块 id，内核据此记录动作/规则/反射的注册归属。
const Modules = (() => {
  const defs = new Map();
  const instances = new Map();
  const listeners = new Map();
  const sliceDefs = new Map();
  const bootOrder = [];
  let booted = false;
  let currentId = null;   // 正在执行 setup 的模块 id（仅 boot 期间非空）

  function defineModule(def) {
    if (!def || typeof def.id !== 'string' || !def.id) throw new Error('defineModule: id required');
    if (defs.has(def.id)) throw new Error('defineModule: duplicate module ' + def.id);
    if (def.setup !== undefined && typeof def.setup !== 'function') throw new Error('defineModule: setup must be a function: ' + def.id);
    const manifest = Object.freeze({
      id: def.id,
      version: def.version || '0.0.0',
      requires: Object.freeze(def.requires ? [...def.requires] : []),
      setup: def.setup || (() => {}),
    });
    defs.set(manifest.id, manifest);
    return manifest.id;
  }

  function resolveOrder() {
    const mark = new Map();
    const out = [];
    const visit = (id, trail) => {
      const state = mark.get(id) || 0;
      if (state === 2) return;
      if (state === 1) throw new Error('module dependency cycle: ' + [...trail, id].join(' -> '));
      const def = defs.get(id);
      if (!def) throw new Error('unknown module: ' + id);
      mark.set(id, 1);
      for (const dep of def.requires) visit(dep, [...trail, id]);
      mark.set(id, 2);
      out.push(id);
    };
    for (const id of defs.keys()) visit(id, []);
    return out;
  }

  const events = {
    on(type, fn) {
      if (typeof fn !== 'function') throw new Error('events.on: listener required');
      if (!listeners.has(type)) listeners.set(type, new Set());
      listeners.get(type).add(fn);
      return () => events.off(type, fn);
    },
    once(type, fn) {
      const off = events.on(type, data => { off(); fn(data); });
      return off;
    },
    off(type, fn) {
      const set = listeners.get(type);
      if (!set) return;
      set.delete(fn);
      if (!set.size) listeners.delete(type);
    },
    emit(type, data) {
      const set = listeners.get(type);
      if (!set) return 0;
      let n = 0;
      for (const fn of [...set]) { fn(data); n++; }
      return n;
    },
    count(type) { return listeners.has(type) ? listeners.get(type).size : 0; },
  };

  // 每模块独立存档切片：g.mods[namespace] = { v: 版本, data }
  function slice(namespace, spec = {}) {
    if (typeof namespace !== 'string' || !namespace) throw new Error('save.slice: namespace required');
    if (sliceDefs.has(namespace)) throw new Error('save.slice: duplicate namespace ' + namespace);
    const version = spec.version || 1;
    const defaults = spec.defaults || (() => ({}));
    const migrate = spec.migrate || (data => data);
    sliceDefs.set(namespace, { version });
    return {
      namespace,
      get() {
        const mods = g.mods || (g.mods = {});
        const entry = mods[namespace];
        if (!entry) {
          const init = defaults();
          mods[namespace] = { v: version, data: init };
          return init;
        }
        let data = entry.data;
        if (entry.v !== version) {
          data = migrate(entry.data, entry.v, version);
          mods[namespace] = { v: version, data };
        }
        return data;
      },
      set(data) {
        const mods = g.mods || (g.mods = {});
        mods[namespace] = { v: version, data };
      },
      drop() { if (g.mods) delete g.mods[namespace]; },
    };
  }

  function apiFor(def) {
    return Object.freeze({
      id: def.id,
      events: { on: events.on, once: events.once, off: events.off, emit: events.emit },
      save: { slice },
      npc: typeof Npc !== 'undefined' ? Npc : null,
    });
  }

  // 当前（正在 setup 的）模块 id；供内核把注册归属记到具体模块，非 setup 期间返回 null
  function current() {
    return currentId;
  }

  function boot() {
    if (booted) throw new Error('Modules.boot: already booted');
    const order = resolveOrder();
    booted = true;
    for (const id of order) {
      const def = defs.get(id);
      try {
        currentId = id;               // 记录归属：setup 里注册的动作/规则/反射都算到该模块名下
        def.setup(apiFor(def));
      } catch (err) {
        throw new Error('module setup failed: ' + id + ': ' + (err && err.stack || err));
      } finally {
        currentId = null;
      }
      instances.set(id, Object.freeze({ id, version: def.version, requires: def.requires, status: 'ready' }));
      bootOrder.push(id);
    }
    events.emit('modules:booted', { order: [...bootOrder] });
    return [...bootOrder];
  }

  function list() {
    return [...defs.values()].map(def => ({
      id: def.id,
      version: def.version,
      requires: [...def.requires],
      status: instances.has(def.id) ? 'ready' : 'registered',
    }));
  }

  return Object.freeze({
    defineModule, boot, list, events, slice,
    isBooted: () => booted,
    has: id => defs.has(id),
    order: () => [...bootOrder],
    slices: () => [...sliceDefs.keys()],
    current,
  });
})();
