import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { getFocusable, prefersReducedMotion } from '../src/a11y.js';

const root = fileURLToPath(new URL('..', import.meta.url));

test('viewport metadata allows browser zoom', () => {
  const html = readFileSync(`${root}/index.html`, 'utf8');
  assert.ok(!html.includes('maximum-scale'), 'maximum-scale must not lock zoom');
  assert.ok(!html.includes('user-scalable=no'), 'user-scalable=no must not lock zoom');
  assert.ok(html.includes('viewport-fit=cover'));
});

test('global user-select suppression is scoped away from prose', () => {
  const css = readFileSync(`${root}/src/style.css`, 'utf8');
  assert.ok(!/\*\s*\{[^}]*user-select:\s*none/s.test(css), 'the universal selector must not disable selection');
  assert.ok(css.includes('user-select: none'), 'interactive controls should still suppress accidental selection');
});

test('focusable helper filters hidden and zero-layout elements', () => {
  const hidden = { tagName: 'BUTTON', hasAttribute: () => true, getClientRects: () => [1] };
  const zeroLayout = { tagName: 'BUTTON', hasAttribute: () => false, getClientRects: () => [] };
  const visible = { tagName: 'BUTTON', hasAttribute: () => false, getClientRects: () => [1] };
  const container = { querySelectorAll: () => [hidden, zeroLayout, visible] };
  assert.deepEqual(getFocusable(container), [visible]);
});

test('prefersReducedMotion is safe outside a browser', () => {
  assert.equal(typeof prefersReducedMotion(), 'boolean');
});
