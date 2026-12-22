const { execFile } = require('node:child_process');
const { promisify } = require('node:util');
const query = promisify(execFile);
const options = { timeout: 900, maxBuffer: 16384, env: { ...process.env, LC_ALL: 'C' } };

// X11 exposes a foreground rectangle. Only the geometry leaves this function.
// Other compositors use the sanctuary window or the edge of the work area.
async function activeRect(screen, main, win) {
  const fallback = () => main.isVisible() && !main.isMinimized() ? main.getBounds() : null;
  if (process.platform !== 'linux' || !process.env.DISPLAY) return fallback();
  try {
    const active = await query('/usr/bin/xprop', ['-root', '_NET_ACTIVE_WINDOW'], options);
    const id = active.stdout.match(/0x[0-9a-f]+/i)?.[0];
    if (!Number(id) || win.isDestroyed() || Number(id) === win.getNativeWindowHandle().readUInt32LE()) return fallback();
    const { stdout } = await query('/usr/bin/xwininfo', ['-id', id, '-stats'], options);
    const number = label => Number(stdout.match(new RegExp(label + ': +(-?[0-9]+)'))?.[1]);
    const rect = { x: number('Absolute upper-left X'), y: number('Absolute upper-left Y'), width: number('Width'), height: number('Height') };
    if (!Object.values(rect).every(Number.isFinite)) return fallback();
    return screen.screenToDipRect(null, rect);
  } catch { return fallback(); }
}

function step(bounds, area, mode, cursor, rect) {
  const { x, y, width, height } = bounds;
  const right = area.x + area.width - width, bottom = area.y + area.height - height;
  const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
  let targetX = x, targetY = bottom, pose = 'rest';
  if (mode === 'chase') {
    const distance = Math.hypot(cursor.x - x - width / 2, cursor.y - y - 52);
    if (distance <= 135) return { x, y, pose: 'watch' };
    targetX = cursor.x - width / 2;
    targetY = cursor.y - 52;
    pose = 'chase';
  } else if (mode === 'perch' && rect) {
    targetX = rect.x + rect.width * 0.65 - width / 2;
    targetY = rect.y - 102;
    pose = 'perch';
    if (targetY < area.y) {
      targetY = rect.y + rect.height / 3;
      targetX = rect.x + rect.width + width / 2 <= area.x + area.width ? rect.x + rect.width - width / 2 : rect.x - width / 2;
      pose = 'peek';
    }
  }
  const dx = clamp(targetX, area.x, right) - x;
  const dy = clamp(targetY, area.y, bottom) - y;
  const distance = Math.hypot(dx, dy);
  const scale = Math.min(1, (mode === 'chase' ? 11 : 8) / (distance || 1));
  return { x: Math.round(x + dx * scale), y: Math.round(y + dy * scale), pose: distance < 10 ? pose : 'walk' };
}
const ROAMER_COMPACT = { width: 148, height: 156 };
const ROAMER_EXPANDED = { width: 272, height: 288 };

function clampBounds(bounds, area) {
  const width = Math.round(bounds.width);
  const height = Math.round(bounds.height);
  const maxX = Math.max(area.x, area.x + area.width - width);
  const maxY = Math.max(area.y, area.y + area.height - height);
  const x = Math.round(Math.max(area.x, Math.min(maxX, bounds.x)));
  const y = Math.round(Math.max(area.y, Math.min(maxY, bounds.y)));
  return { x, y, width, height };
}

function resizeAnchored(bounds, nextSize, area) {
  const width = Math.round(nextSize.width);
  const height = Math.round(nextSize.height);
  const centerX = bounds.x + bounds.width / 2;
  const bottomY = bounds.y + bounds.height;
  return clampBounds({
    x: Math.round(centerX - width / 2),
    y: Math.round(bottomY - height),
    width,
    height
  }, area);
}

module.exports = { activeRect, step, ROAMER_COMPACT, ROAMER_EXPANDED, clampBounds, resizeAnchored };
