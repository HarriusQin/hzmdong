'use strict';
// Node vm sandbox standing in for the browser so the game scripts can run headless.
// Deterministic clocks (frame + wall) and a seeded Math.random let two builds be compared tick by tick.
process.env.TZ = 'UTC';

const vm = require('node:vm');

function mulberry32(seed) {
  let a = seed >>> 0;
  return function () {
    a = (a + 0x6D2B79F5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function make2d(canvas) {
  const gradient = () => ({ addColorStop() {} });
  return {
    canvas,
    fillStyle: '#000', strokeStyle: '#000', globalAlpha: 1, font: '', textAlign: 'start', textBaseline: 'alphabetic',
    createLinearGradient: gradient, createRadialGradient: gradient,
    fillRect() {}, clearRect() {}, strokeRect() {}, putImageData() {},
    drawImage() {}, fillText() {}, strokeText() {},
    beginPath() {}, moveTo() {}, lineTo() {}, closePath() {}, fill() {}, stroke() {},
    save() {}, restore() {}, translate() {}, rotate() {}, scale() {},
    arc() {}, ellipse() {}, rect() {}, clip() {},
    measureText: s => ({ width: String(s).length * 8 }),
    getImageData: (x, y, w, h) => ({ data: new Uint8ClampedArray(w * h * 4), width: w, height: h }),
    createImageData: (w, h) => ({ data: new Uint8ClampedArray(w * h * 4), width: w, height: h }),
  };
}

class StubElement {
  constructor(id = '', tag = 'div') {
    this.id = id;
    this.tagName = tag.toUpperCase();
    this.style = {
      setProperty(name, value) { this[name] = value; },
      getPropertyValue(name) { return this[name] || ''; },
      removeProperty(name) { delete this[name]; },
    };
    this.hidden = false;
    this.textContent = '';
    this.value = '';
    this.width = 0;
    this.height = 0;
    this.title = '';
    this.className = '';
    this.children = [];
    this.listeners = new Map();
    this.offsetWidth = 0;
    this.offsetHeight = 0;
    this.disabled = false;
    this.onclick = null;
    this.onfocus = null;
    this.onblur = null;
    this.onsubmit = null;
  }
  getContext(kind) {
    if (kind !== '2d') return null;
    if (!this._ctx2d) this._ctx2d = make2d(this);
    return this._ctx2d;
  }
  addEventListener(type, fn) {
    if (!this.listeners.has(type)) this.listeners.set(type, []);
    this.listeners.get(type).push(fn);
  }
  removeEventListener(type, fn) {
    const list = this.listeners.get(type);
    if (!list) return;
    const i = list.indexOf(fn);
    if (i >= 0) list.splice(i, 1);
  }
  dispatchEvent(ev) {
    const direct = this['on' + ev.type];
    if (typeof direct === 'function') direct(ev);
    const list = this.listeners.get(ev.type);
    if (list) for (const fn of list.slice()) fn(ev);
    return true;
  }
  setPointerCapture() {}
  releasePointerCapture() {}
  getBoundingClientRect() {
    // Canonical rects: map client coords 1:1 onto game coords via the game's own point() math.
    if (this.id === 'home') return { left: 0, top: 0, width: 664, height: 504, right: 664, bottom: 504 };
    if (this.id === 'paperView') return { left: 0, top: 0, width: 464, height: 400, right: 464, bottom: 400 };
    const w = this.width || 0, h = this.height || 0;
    return { left: 0, top: 0, width: w, height: h, right: w, bottom: h };
  }
  appendChild(child) { this.children.push(child); return child; }
  setAttribute() {}
  getAttribute() { return null; }
  focus() {}
  blur() {}
  select() {}
  remove() {}
}

function createEnv({ seed = 1, startWall, startFrame = 0, quiet = true } = {}) {
  const clock = {
    frame: startFrame,
    wall: startWall === undefined ? Date.UTC(2026, 5, 15, 10, 0, 0) : startWall,
  };
  const prng = mulberry32(seed);
  const timers = new Map();
  let timerSeq = 0;

  const elements = new Map();
  for (const id of ['sky', 'home', 'paperView', 'name', 'given', 'answer', 'nameTag']) {
    elements.set(id, new StubElement(id));
  }
  const answerSpan = new StubElement('answer-span', 'span');
  const mainEl = new StubElement('main', 'main');
  const bodyEl = new StubElement('body', 'body');
  const headEl = new StubElement('head', 'head');

  const windowListeners = new Map();
  const docListeners = new Map();
  const addTo = (map, type, fn) => {
    if (!map.has(type)) map.set(type, []);
    map.get(type).push(fn);
  };
  const removeFrom = (map, type, fn) => {
    const list = map.get(type);
    if (!list) return;
    const i = list.indexOf(fn);
    if (i >= 0) list.splice(i, 1);
  };

  const documentStub = {
    hidden: false,
    visibilityState: 'visible',
    title: '',
    body: bodyEl,
    head: headEl,
    documentElement: new StubElement('html', 'html'),
    getElementById(id) {
      if (!elements.has(id)) elements.set(id, new StubElement(id));
      return elements.get(id);
    },
    querySelector(sel) {
      if (sel === 'main') return mainEl;
      if (sel === '#answer span') return answerSpan;
      return null;
    },
    createElement(tag) { return new StubElement('', tag); },
    addEventListener(type, fn) { addTo(docListeners, type, fn); },
    removeEventListener(type, fn) { removeFrom(docListeners, type, fn); },
    dispatchEvent() { return true; },
  };

  const store = new Map();
  const localStorageStub = {
    getItem(k) { return store.has(String(k)) ? store.get(String(k)) : null; },
    setItem(k, v) { store.set(String(k), String(v)); },
    removeItem(k) { store.delete(String(k)); },
    clear() { store.clear(); },
    key(i) { return [...store.keys()][i] ?? null; },
    get length() { return store.size; },
  };

  function AudioStub(src) {
    const el = {
      src, loop: false, preload: '', volume: 1, paused: true, currentTime: 0, error: null,
      play() { el.paused = false; return Promise.resolve(); },
      pause() { el.paused = true; },
      addEventListener() {},
      removeEventListener() {},
    };
    return el;
  }

  function setTimeoutStub(fn, ms) {
    const id = ++timerSeq;
    timers.set(id, { fn, due: clock.wall + Math.max(0, Number(ms) || 0) });
    return id;
  }
  function clearTimeoutStub(id) { timers.delete(id); }

  class ImageDataStub {
    constructor(data, width, height) {
      this.data = data;
      this.width = width;
      this.height = height;
    }
  }

  const sandbox = {
    console: quiet ? { log() {}, warn() {}, error() {}, info() {}, debug() {} } : console,
    document: documentStub,
    localStorage: localStorageStub,
    location: { protocol: 'http:', href: 'http://localhost/', origin: 'http://localhost' },
    navigator: { userAgent: 'node-test', language: 'zh-CN' },
    performance: { now: () => clock.frame },
    innerWidth: 1024,
    innerHeight: 768,
    devicePixelRatio: 1,
    visualViewport: { width: 1024, height: 768, offsetLeft: 0, offsetTop: 0, addEventListener() {}, removeEventListener() {} },
    Audio: AudioStub,
    ImageData: ImageDataStub,
    requestAnimationFrame: () => 0,
    cancelAnimationFrame: () => {},
    setTimeout: setTimeoutStub,
    clearTimeout: clearTimeoutStub,
    addEventListener(type, fn) { addTo(windowListeners, type, fn); },
    removeEventListener(type, fn) { removeFrom(windowListeners, type, fn); },
    __rng: () => prng(),
    __now: () => clock.wall,
  };

  const ctx = vm.createContext(sandbox);
  vm.runInContext(`
    var window = globalThis;
    var self = globalThis;
    Date.now = function () { return __now(); };
    Math.random = function () { return __rng(); };
  `, ctx);

  function run(code, filename) {
    return vm.runInContext(code, ctx, filename ? { filename } : undefined);
  }

  function flushTimers() {
    for (;;) {
      let dueId = null, dueAt = null;
      for (const [id, t] of timers) {
        if (t.due <= clock.wall && (dueAt === null || t.due < dueAt)) { dueAt = t.due; dueId = id; }
      }
      if (dueId === null) break;
      const t = timers.get(dueId);
      timers.delete(dueId);
      t.fn();
    }
  }

  return {
    ctx, sandbox, clock, elements, document: documentStub, localStorage: localStorageStub,
    windowListeners, docListeners, run, flushTimers,
  };
}

module.exports = { createEnv, mulberry32 };
