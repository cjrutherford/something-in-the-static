import test from 'node:test';
import assert from 'node:assert/strict';
import { selectPopoutStrategy, WidgetController } from '../src/widget.js';
import { supportsVideoPiP, renderVideoPiPFrame, launchVideoPiP } from '../src/popout_video_pip.js';

function createClassList(initial = []) {
  const set = new Set(initial);
  return {
    add(...names) { names.forEach(n => set.add(n)); },
    remove(...names) { names.forEach(n => set.delete(n)); },
    toggle(name, force) {
      if (force === undefined) {
        if (set.has(name)) { set.delete(name); return false; }
        set.add(name); return true;
      }
      if (force) set.add(name);
      else set.delete(name);
      return Boolean(force);
    },
    contains(name) { return set.has(name); }
  };
}

function createMockElement(tag = 'div', id = '') {
  const attrs = new Map();
  const listeners = new Map();
  const children = [];
  const el = {
    tagName: tag.toUpperCase(),
    id,
    textContent: '',
    title: '',
    href: '',
    rel: '',
    width: 160,
    height: 160,
    inert: false,
    classList: createClassList(),
    style: {
      cssText: '',
      setProperty(k, v) { this[k] = v; }
    },
    children,
    parentNode: null,
    appendChild(child) {
      child.parentNode = this;
      children.push(child);
      return child;
    },
    remove() {
      if (this.parentNode) {
        const idx = this.parentNode.children.indexOf(this);
        if (idx >= 0) this.parentNode.children.splice(idx, 1);
        this.parentNode = null;
      }
    },
    setAttribute(k, v) { attrs.set(k, String(v)); },
    getAttribute(k) { return attrs.has(k) ? attrs.get(k) : null; },
    addEventListener(type, fn) {
      if (!listeners.has(type)) listeners.set(type, []);
      listeners.get(type).push(fn);
    },
    removeEventListener(type, fn) {
      const list = listeners.get(type);
      if (!list) return;
      const idx = list.indexOf(fn);
      if (idx >= 0) list.splice(idx, 1);
    },
    dispatchEvent(type, evt = {}) {
      const list = [...(listeners.get(type) || [])];
      list.forEach(fn => fn({ stopPropagation() {}, preventDefault() {}, target: el, ...evt }));
    },
    querySelector(sel) {
      if (sel.startsWith('#')) return findById(el, sel.slice(1));
      if (sel.startsWith('.')) return findByClass(el, sel.slice(1));
      return null;
    },
    querySelectorAll(sel) {
      const out = [];
      walk(el, node => {
        if (sel === '[data-popout-act]' && node.getAttribute('data-popout-act') !== null) out.push(node);
        if (sel === '[data-widget-act]' && node.getAttribute('data-widget-act') !== null) out.push(node);
        if (sel === '[data-hw-btn]' && node.getAttribute('data-hw-btn') !== null) out.push(node);
        if (sel === '[data-bubble-act]' && node.getAttribute('data-bubble-act') !== null) out.push(node);
      });
      return out;
    },
    getBoundingClientRect() { return { left: 100, top: 100, width: 268, height: 340 }; },
    getContext() { return createMock2DContext(el); },
    closest() { return null; }
  };
  return el;
}

function walk(node, fn) {
  for (const child of node.children || []) {
    fn(child);
    walk(child, fn);
  }
}

function findById(root, id) {
  if (root.id === id) return root;
  for (const child of root.children || []) {
    const found = findById(child, id);
    if (found) return found;
  }
  return null;
}

function findByClass(root, cls) {
  if (root.classList?.contains?.(cls)) return root;
  for (const child of root.children || []) {
    const found = findByClass(child, cls);
    if (found) return found;
  }
  return null;
}

function createMock2DContext(canvas = { width: 260, height: 260 }) {
  const ops = [];
  return {
    canvas,
    ops,
    imageSmoothingEnabled: true,
    fillStyle: '',
    strokeStyle: '',
    lineWidth: 1,
    font: '',
    textAlign: 'left',
    textBaseline: 'alphabetic',
    clearRect(...a) { ops.push(['clearRect', ...a]); },
    fillRect(...a) { ops.push(['fillRect', ...a]); },
    strokeRect(...a) { ops.push(['strokeRect', ...a]); },
    beginPath() { ops.push(['beginPath']); },
    moveTo(...a) { ops.push(['moveTo', ...a]); },
    lineTo(...a) { ops.push(['lineTo', ...a]); },
    arc(...a) { ops.push(['arc', ...a]); },
    closePath() { ops.push(['closePath']); },
    fill() { ops.push(['fill']); },
    stroke() { ops.push(['stroke']); },
    fillText(...a) { ops.push(['fillText', ...a]); },
    drawImage(...a) { ops.push(['drawImage', ...a]); },
    createLinearGradient() {
      return { addColorStop() {} };
    }
  };
}

function buildMockKonfabCasing() {
  const root = createMockElement('div', 'konfabWidgetRoot');
  root.classList.add('konfab-widget-root', 'radial-open');

  const ring = createMockElement('div');
  ring.classList.add('konfab-radial-ring');
  root.appendChild(ring);

  const casing = createMockElement('div', 'konfabHardwareCasing');
  casing.classList.add('konfab-hardware-casing');

  const topBezel = createMockElement('div', 'konfabDragHandle');
  topBezel.classList.add('konfab-top-bezel');
  const btnRadial = createMockElement('button', 'btnKonfabRadial');
  const btnScale = createMockElement('button', 'btnKonfabScale');
  const btnClose = createMockElement('button', 'btnKonfabClose');
  topBezel.appendChild(btnRadial);
  topBezel.appendChild(btnScale);
  topBezel.appendChild(btnClose);
  casing.appendChild(topBezel);

  const canvas = createMockElement('canvas', 'konfabMiniCanvas');
  casing.appendChild(canvas);

  for (const id of ['konfabPetName', 'konfabEpochBadge', 'konfabSpeechTicker', 'konfabFoodVal', 'konfabNrgVal', 'konfabHapVal', 'konfabEvoVal']) {
    casing.appendChild(createMockElement('span', id));
  }

  const toast = createMockElement('div', 'konfabPopoutToast');
  toast.classList.add('konfab-popout-toast');
  casing.appendChild(toast);

  const careBar = createMockElement('div', 'konfabPopoutCareBar');
  careBar.classList.add('konfab-popout-care-bar');
  const primary = createMockElement('button', 'btnPopoutPrimaryCare');
  primary.setAttribute('data-popout-act', 'feed');
  primary.textContent = '🍖 FEED';
  careBar.appendChild(primary);
  for (const [act, label] of [['clean', '🧹 CLEAN'], ['train', '🏋️ DRILL'], ['sleep', '💤 SLEEP'], ['pet_tap', '💖 PET']]) {
    const btn = createMockElement('button');
    btn.setAttribute('data-popout-act', act);
    btn.textContent = label;
    careBar.appendChild(btn);
  }
  casing.appendChild(careBar);

  root.appendChild(casing);
  return { root, ring, casing, toast, primary, careBar, btnRadial, btnClose, topBezel };
}

function makePet(overrides = {}) {
  return {
    name: 'Sparky',
    speciesId: 'ember_egg',
    species: { name: 'Solar Egg', stageLevel: 0, element: 'FIRE' },
    satiety: 88,
    energy: 76,
    happiness: 91,
    needsAttention: false,
    evolutionReady: false,
    getEvolutionForecast: () => ({ epochProgressPct: 45, remainingText: '1.2h' }),
    ...overrides
  };
}

test('selectPopoutStrategy selects correct tier across browsers and mobile', () => {
  // Chromium Desktop -> document-pip
  assert.equal(
    selectPopoutStrategy({ hasDocPiP: true, hasVideoPiP: true, isMobile: false }),
    'document-pip'
  );
  // Chromium Desktop with preferVideoPiP -> video-pip
  assert.equal(
    selectPopoutStrategy({ hasDocPiP: true, hasVideoPiP: true, isMobile: false, preferVideoPiP: true }),
    'video-pip'
  );
  // Firefox Desktop (no DocPiP, no VideoPiP) -> popup
  assert.equal(
    selectPopoutStrategy({ hasDocPiP: false, hasVideoPiP: false, isMobile: false }),
    'popup'
  );
  // Safari macOS (no DocPiP, has VideoPiP, desktop) -> popup by default, video-pip if preferred
  assert.equal(
    selectPopoutStrategy({ hasDocPiP: false, hasVideoPiP: true, isMobile: false }),
    'popup'
  );
  assert.equal(
    selectPopoutStrategy({ hasDocPiP: false, hasVideoPiP: true, isMobile: false, preferVideoPiP: true }),
    'video-pip'
  );
  // Mobile Chrome / iOS Safari -> video-pip
  assert.equal(
    selectPopoutStrategy({ hasDocPiP: false, hasVideoPiP: true, isMobile: true }),
    'video-pip'
  );
  // Mobile without Video PiP -> bubble fallback
  assert.equal(
    selectPopoutStrategy({ hasDocPiP: false, hasVideoPiP: false, isMobile: true }),
    'bubble'
  );
});

test('popout-mode applies class, sets ring.inert, swaps egg WARM vs FEED label, and shows inline feedback toast', async () => {
  const orig = [globalThis.window, globalThis.document];
  const stateChanges = [];
  const actions = [];
  let currentPet = makePet({ species: { name: 'Solar Egg', stageLevel: 0, element: 'FIRE' } });

  const dom = buildMockKonfabCasing();
  const appEl = createMockElement('div', 'app');
  appEl.appendChild(dom.root);

  const pipHead = createMockElement('head');
  const pipBody = createMockElement('body');
  const pipListeners = new Map();
  const rafQueue = [];

  const pipWin = {
    closed: false,
    document: {
      title: '',
      head: pipHead,
      body: pipBody,
      createElement: (tag) => createMockElement(tag),
      getElementById: (id) => findById(pipBody, id)
    },
    requestAnimationFrame(cb) {
      rafQueue.push(cb);
      return rafQueue.length;
    },
    cancelAnimationFrame() {},
    addEventListener(type, fn) {
      if (!pipListeners.has(type)) pipListeners.set(type, []);
      pipListeners.get(type).push(fn);
    },
    removeEventListener(type, fn) {
      const list = pipListeners.get(type);
      if (!list) return;
      const idx = list.indexOf(fn);
      if (idx >= 0) list.splice(idx, 1);
    },
    close() {
      this.closed = true;
      for (const fn of [...(pipListeners.get('pagehide') || [])]) fn();
    }
  };

  let focused = false;
  globalThis.document = {
    baseURI: 'https://example.test/sanctuary/',
    hidden: false,
    styleSheets: [],
    body: { classList: createClassList() },
    createElement: (tag) => createMockElement(tag),
    getElementById: (id) => (id === 'app' ? appEl : findById(appEl, id))
  };
  globalThis.window = {
    innerWidth: 1280,
    innerHeight: 800,
    documentPictureInPicture: {
      requestWindow: async () => pipWin
    },
    focus() { focused = true; },
    addEventListener() {},
    removeEventListener() {}
  };

  try {
    const ctrl = new WidgetController({
      getPet: () => currentPet,
      getSpeech: () => ({ icon: '🔥', text: 'Warm and cozy' }),
      onQuickAction: (act) => actions.push(act),
      onPopoutStateChange: (active) => stateChanges.push(active)
    });
    ctrl.konfabContainer = dom.root;
    ctrl.bubbleContainer = createMockElement('div', 'mobileBubbleRoot');
    ctrl.bindInteractions();

    const res = await ctrl.launchAlwaysOnTopWidget();
    assert.equal(res.method, 'document-pip');
    assert.equal(ctrl.isPoppedOut, true);
    assert.deepEqual(stateChanges, [true]);

    // Base tag injected in head before stylesheets
    assert.equal(pipHead.children[0]?.tagName, 'BASE');
    assert.equal(pipHead.children[0]?.href, 'https://example.test/sanctuary/');

    // popout-mode class & radial ring inert
    assert.equal(dom.root.classList.contains('popout-mode'), true);
    assert.equal(dom.root.classList.contains('radial-open'), false);
    assert.equal(dom.ring.inert, true);
    assert.equal(dom.ring.getAttribute('aria-hidden'), 'true');

    // Egg stage -> 🔥 WARM and clicking sends 'pet_tap'
    assert.equal(dom.primary.textContent, '🔥 WARM');
    dom.primary.dispatchEvent('click');
    assert.equal(actions[actions.length - 1], 'pet_tap');

    // Hatched stage -> 🍖 FEED and clicking sends 'feed'
    currentPet = makePet({ species: { name: 'Ignis', stageLevel: 1, element: 'FIRE' } });
    ctrl.renderFrame(currentPet, 1, { icon: '✨', text: 'Ready!' });
    assert.equal(dom.primary.textContent, '🍖 FEED');
    dom.primary.dispatchEvent('click');
    assert.equal(actions[actions.length - 1], 'feed');

    // Inline pop-out feedback toast
    ctrl.showPopoutFeedback('Fed crunchy ember!');
    assert.equal(dom.toast.textContent, 'Fed crunchy ember!');
    assert.equal(dom.toast.classList.contains('visible'), true);

    // Close button inside pop-out focuses parent window and closes pipWin
    dom.btnClose.dispatchEvent('click');
    assert.equal(focused, true);
    assert.equal(ctrl.isPoppedOut, false);
    assert.deepEqual(stateChanges, [true, false]);
    assert.equal(dom.root.classList.contains('popout-mode'), false);
    assert.equal(dom.ring.inert, false);
    assert.equal(dom.toast.classList.contains('visible'), false);
    assert.equal(dom.root.parentNode, appEl);
  } finally {
    [globalThis.window, globalThis.document] = orig;
  }
});

test('independent pipWin.requestAnimationFrame loop renders frames, ticks when hidden, and cleans up on silent closed=true', async () => {
  const orig = [globalThis.window, globalThis.document];
  const origDateNow = Date.now;
  let fakeNow = 100000;
  Date.now = () => fakeNow;

  const stateChanges = [];
  const renderedFrames = [];
  let hiddenTicks = 0;

  const dom = buildMockKonfabCasing();
  const appEl = createMockElement('div', 'app');
  appEl.appendChild(dom.root);

  const pipHead = createMockElement('head');
  const pipBody = createMockElement('body');
  const rafQueue = [];

  const pipWin = {
    closed: false,
    document: {
      title: '',
      head: pipHead,
      body: pipBody,
      createElement: (tag) => createMockElement(tag),
      getElementById: (id) => findById(pipBody, id)
    },
    requestAnimationFrame(cb) {
      rafQueue.push(cb);
      return rafQueue.length;
    },
    cancelAnimationFrame() {},
    addEventListener() {},
    removeEventListener() {},
    close() { this.closed = true; }
  };

  globalThis.document = {
    baseURI: 'https://example.test/',
    hidden: false,
    styleSheets: [],
    body: { classList: createClassList() },
    createElement: (tag) => createMockElement(tag),
    getElementById: (id) => (id === 'app' ? appEl : findById(appEl, id))
  };
  globalThis.window = {
    open: () => pipWin,
    addEventListener() {},
    removeEventListener() {}
  };

  try {
    const pet = makePet({ species: { name: 'Ignis', stageLevel: 1, element: 'FIRE' } });
    const ctrl = new WidgetController({
      getPet: () => pet,
      getSpeech: () => ({ icon: '💫', text: 'Floating!' }),
      onPopoutStateChange: (active) => stateChanges.push(active),
      onPopoutTick: () => { hiddenTicks++; }
    });
    ctrl.konfabContainer = dom.root;

    const origRender = ctrl.renderFrame.bind(ctrl);
    ctrl.renderFrame = (p, frame, speech) => {
      renderedFrames.push({ frame, speech: speech?.text });
      return origRender(p, frame, speech);
    };

    const res = await ctrl.launchAlwaysOnTopWidget();
    assert.equal(res.method, 'popup');
    assert.equal(renderedFrames.length, 1);
    assert.equal(rafQueue.length, 1);

    // Advance 400ms -> sprite animFrame flips and rAF renders a new frame
    fakeNow += 400;
    rafQueue.shift()();
    assert.equal(renderedFrames.length, 2);
    assert.notEqual(renderedFrames[0].frame, renderedFrames[1].frame);
    assert.equal(renderedFrames[1].speech, 'Floating!');

    // Parent tab goes hidden and 16s passes -> onPopoutTick fires
    globalThis.document.hidden = true;
    fakeNow += 16000;
    rafQueue.shift()();
    assert.equal(hiddenTicks, 1);

    // Popup closes silently without firing pagehide -> next rAF auto-cleans up
    pipWin.closed = true;
    rafQueue.shift()();
    assert.equal(ctrl.pipWindow, null);
    assert.equal(ctrl.isPoppedOut, false);
    assert.deepEqual(stateChanges, [true, false]);
    assert.equal(dom.root.parentNode, appEl);
  } finally {
    Date.now = origDateNow;
    [globalThis.window, globalThis.document] = orig;
  }
});

test('renderVideoPiPFrame draws retro card cleanly onto mock 2D context without throwing', () => {
  const ctx = createMock2DContext({ width: 260, height: 260 });
  const sprite = { width: 64, height: 64 };
  const pet = makePet({
    name: 'Ember',
    species: { name: 'Pyrokit', stageLevel: 2, element: 'FIRE' },
    satiety: 42,
    energy: 85,
    happiness: 67,
    needsAttention: true
  });

  renderVideoPiPFrame(ctx, pet, 1, { icon: '🔥', text: 'Hungry!' }, sprite);

  assert.ok(ctx.ops.some(op => op[0] === 'fillRect'), 'draws background & vital bars');
  assert.ok(ctx.ops.some(op => op[0] === 'drawImage'), 'draws companion sprite');
  assert.ok(ctx.ops.some(op => op[0] === 'fillText' && String(op[1]).includes('Ember')), 'draws companion name');
  assert.ok(ctx.ops.some(op => op[0] === 'fillText' && op[1] === '!'), 'draws attention badge');

  // Null/minimal pet should also not throw
  assert.doesNotThrow(() => renderVideoPiPFrame(ctx, null, 0, null, null));
});

test('launchVideoPiP streams canvas, enters PiP, wires mediaSession, and cleans up cleanly', async () => {
  const orig = [globalThis.document, globalThis.navigator];
  const stateChanges = [];
  const cared = [];
  const tracksStopped = [];
  const mediaHandlers = {};
  let pipRequested = false;
  let pipExited = false;

  const mockCanvas = createMockElement('canvas');
  mockCanvas.captureStream = () => ({
    getTracks: () => [{ stop() { tracksStopped.push(true); } }]
  });

  const mockVideo = createMockElement('video');
  mockVideo.play = async () => {};
  mockVideo.requestPictureInPicture = async () => {
    pipRequested = true;
    globalThis.document.pictureInPictureElement = mockVideo;
  };

  const body = createMockElement('body');
  globalThis.document = {
    pictureInPictureEnabled: true,
    pictureInPictureElement: null,
    body,
    createElement(tag) {
      if (tag === 'canvas') return mockCanvas;
      if (tag === 'video') return mockVideo;
      return createMockElement(tag);
    },
    exitPictureInPicture: async () => {
      pipExited = true;
      globalThis.document.pictureInPictureElement = null;
    }
  };
  Object.defineProperty(globalThis, 'navigator', {
    configurable: true,
    value: {
      mediaSession: {
        setActionHandler(action, fn) { mediaHandlers[action] = fn; }
      }
    }
  });

  try {
    assert.equal(supportsVideoPiP(globalThis.document), true);
    const session = await launchVideoPiP({
      getPet: () => makePet({ species: { name: 'Ignis', stageLevel: 1, element: 'FIRE' } }),
      getSpeech: () => ({ icon: '✨', text: 'Vibing' }),
      getSprite: () => ({ width: 64, height: 64 }),
      onCare: (act) => cared.push(act),
      onStateChange: (active) => stateChanges.push(active)
    });

    assert.ok(session);
    assert.equal(pipRequested, true);
    assert.equal(typeof mediaHandlers.play, 'function');
    assert.equal(typeof mediaHandlers.nexttrack, 'function');

    mediaHandlers.play();
    mediaHandlers.nexttrack();
    assert.deepEqual(cared, ['pet_tap', 'feed']);

    await session.close();
    assert.equal(pipExited, true);
    assert.equal(tracksStopped.length, 1);
    assert.deepEqual(stateChanges, [false]);
    assert.equal(mediaHandlers.play, null);
    assert.equal(mediaHandlers.nexttrack, null);
  } finally {
    globalThis.document = orig[0];
    Object.defineProperty(globalThis, 'navigator', { configurable: true, value: orig[1] });
  }
});

test('Konfab dragging is disabled while popped out', async () => {
  const orig = [globalThis.window, globalThis.document];
  const dom = buildMockKonfabCasing();
  const appEl = createMockElement('div', 'app');
  appEl.appendChild(dom.root);
  const pipBody = createMockElement('body');
  const winListeners = new Map();

  const pipWin = {
    closed: false,
    document: {
      title: '',
      head: createMockElement('head'),
      body: pipBody,
      createElement: (tag) => createMockElement(tag),
      getElementById: (id) => findById(pipBody, id)
    },
    requestAnimationFrame: () => 1,
    cancelAnimationFrame() {},
    addEventListener() {},
    removeEventListener() {},
    close() { this.closed = true; }
  };

  globalThis.document = {
    baseURI: 'https://example.test/',
    styleSheets: [],
    body: { classList: createClassList() },
    createElement: (tag) => createMockElement(tag),
    getElementById: (id) => (id === 'app' ? appEl : findById(appEl, id))
  };
  globalThis.window = {
    innerWidth: 1280,
    innerHeight: 800,
    open: () => pipWin,
    addEventListener(type, fn) {
      if (!winListeners.has(type)) winListeners.set(type, []);
      winListeners.get(type).push(fn);
    },
    removeEventListener() {}
  };

  try {
    const ctrl = new WidgetController();
    ctrl.konfabContainer = dom.root;
    ctrl.bubbleContainer = createMockElement('div', 'mobileBubbleRoot');
    ctrl.bindInteractions();

    await ctrl.launchAlwaysOnTopWidget();
    dom.topBezel.dispatchEvent('mousedown', { clientX: 120, clientY: 120 });
    for (const fn of winListeners.get('mousemove') || []) {
      fn({ clientX: 250, clientY: 250 });
    }

    assert.equal(dom.root.style.left, '');
    assert.equal(dom.root.style.top, '');
    ctrl._cleanupPopout?.();
  } finally {
    [globalThis.window, globalThis.document] = orig;
  }
});

test('blocked desktop popup falls back to lazy Video PiP when supported, and closes cleanly on second toggle', async () => {
  const orig = [globalThis.window, globalThis.document, globalThis.navigator];
  const stateChanges = [];
  const mockCanvas = createMockElement('canvas');
  mockCanvas.captureStream = () => ({ getTracks: () => [{ stop() {} }] });
  const mockVideo = createMockElement('video');
  mockVideo.play = async () => {};
  mockVideo.requestPictureInPicture = async () => {
    globalThis.document.pictureInPictureElement = mockVideo;
  };

  const body = createMockElement('body');
  globalThis.document = {
    pictureInPictureEnabled: true,
    pictureInPictureElement: null,
    styleSheets: [],
    body,
    createElement(tag) {
      if (tag === 'canvas') return mockCanvas;
      if (tag === 'video') return mockVideo;
      return createMockElement(tag);
    },
    exitPictureInPicture: async () => {
      globalThis.document.pictureInPictureElement = null;
    },
    getElementById: () => null
  };
  globalThis.window = {
    open: () => null,
    addEventListener() {},
    removeEventListener() {}
  };
  Object.defineProperty(globalThis, 'navigator', {
    configurable: true,
    value: { userAgent: 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7)' }
  });

  try {
    const ctrl = new WidgetController({
      getPet: () => makePet(),
      onPopoutStateChange: (active) => stateChanges.push(active)
    });

    const opened = await ctrl.launchAlwaysOnTopWidget();
    assert.equal(opened.method, 'video-pip');
    assert.equal(ctrl.isPoppedOut, true);
    assert.deepEqual(stateChanges, [true]);

    const closed = await ctrl.launchAlwaysOnTopWidget();
    assert.equal(closed.method, 'closed');
    assert.equal(ctrl.isPoppedOut, false);
    assert.deepEqual(stateChanges, [true, false]);
  } finally {
    globalThis.window = orig[0];
    globalThis.document = orig[1];
    Object.defineProperty(globalThis, 'navigator', { configurable: true, value: orig[2] });
  }
});

test('mobile without Video PiP gracefully falls back to in-page bubble mode', async () => {
  const orig = [globalThis.window, globalThis.document, globalThis.navigator];
  const modes = [];
  globalThis.document = {
    pictureInPictureEnabled: false,
    styleSheets: [],
    body: { classList: createClassList() },
    getElementById: () => null
  };
  globalThis.window = {
    open: () => null,
    addEventListener() {},
    removeEventListener() {}
  };
  Object.defineProperty(globalThis, 'navigator', {
    configurable: true,
    value: { userAgent: 'Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) Mobile' }
  });

  try {
    const ctrl = new WidgetController({ onModeChange: (m) => modes.push(m) });
    const res = await ctrl.launchAlwaysOnTopWidget();
    assert.equal(res.method, 'bubble');
    assert.equal(ctrl.mode, 'bubble');
    assert.deepEqual(modes, ['bubble']);
  } finally {
    globalThis.window = orig[0];
    globalThis.document = orig[1];
    Object.defineProperty(globalThis, 'navigator', { configurable: true, value: orig[2] });
  }
});

