// Habitat rendering: elemental backgrounds, holo-pedestal, foreground depth
// silhouettes and the cinematic vignette. Pure draw calls against a 2D context.

export function renderElementBackground(ctx, width, height, tick, elementName) {
    const w = width;
    const h = height;
    const t = tick;

    if (elementName === 'FIRE') {
      const bgGrad = ctx.createLinearGradient(0, 0, 0, h);
      bgGrad.addColorStop(0, '#1c0a00');
      bgGrad.addColorStop(0.65, '#431407');
      bgGrad.addColorStop(1, '#7c2d12');
      ctx.fillStyle = bgGrad;
      ctx.fillRect(0, 0, w, h);

      for (let i = 0; i < 35; i++) {
        const ex = (i * 47 + t * 1.5) % w;
        const ey = (h - ((t * 2 + i * 35) % h));
        const size = (i % 3) + 1.5;
        ctx.fillStyle = i % 2 === 0 ? 'rgba(249, 115, 22, 0.7)' : 'rgba(239, 68, 68, 0.7)';
        ctx.fillRect(ex, ey, size, size);
      }

      const floorY = h * 0.75;
      ctx.fillStyle = '#0f0502';
      ctx.beginPath();
      ctx.moveTo(0, floorY + 20);
      ctx.lineTo(w * 0.3, floorY);
      ctx.lineTo(w * 0.7, floorY + 10);
      ctx.lineTo(w, floorY - 15);
      ctx.lineTo(w, h);
      ctx.lineTo(0, h);
      ctx.fill();

      ctx.strokeStyle = '#ea580c';
      ctx.lineWidth = 3;
      ctx.stroke();

    } else if (elementName === 'WATER') {
      const bgGrad = ctx.createLinearGradient(0, 0, 0, h);
      bgGrad.addColorStop(0, '#082f49');
      bgGrad.addColorStop(0.7, '#0c4a6e');
      bgGrad.addColorStop(1, '#0284c7');
      ctx.fillStyle = bgGrad;
      ctx.fillRect(0, 0, w, h);

      for (let i = 0; i < 30; i++) {
        const bx = (i * 59 + Math.sin(t * 0.05 + i) * 15) % w;
        const by = (h - ((t * 1.5 + i * 38) % h));
        const r = (i % 4) + 2;
        ctx.fillStyle = 'rgba(186, 230, 253, 0.45)';
        ctx.beginPath();
        ctx.arc(bx, by, r, 0, Math.PI * 2);
        ctx.fill();
      }

      const floorY = h * 0.78;
      ctx.fillStyle = '#03253a';
      ctx.fillRect(0, floorY, w, h - floorY);
      ctx.fillStyle = '#0284c7';
      ctx.fillRect(0, floorY, w, 3);

    } else if (elementName === 'EARTH') {
      const bgGrad = ctx.createLinearGradient(0, 0, 0, h);
      bgGrad.addColorStop(0, '#022c22');
      bgGrad.addColorStop(0.7, '#064e3b');
      bgGrad.addColorStop(1, '#065f46');
      ctx.fillStyle = bgGrad;
      ctx.fillRect(0, 0, w, h);

      for (let i = 0; i < 28; i++) {
        const sx = (i * 53 + Math.cos(t * 0.04 + i) * 20) % w;
        const sy = (i * 39 + t * 0.8) % h;
        ctx.fillStyle = 'rgba(167, 243, 208, 0.55)';
        ctx.fillRect(sx, sy, 2.5, 2.5);
      }

      const floorY = h * 0.78;
      ctx.fillStyle = '#021e17';
      ctx.fillRect(0, floorY, w, h - floorY);
      ctx.fillStyle = '#10b981';
      ctx.fillRect(0, floorY, w, 4);

    } else if (elementName === 'CYBER') {
      ctx.fillStyle = '#050b14';
      ctx.fillRect(0, 0, w, h);

      const horizon = h * 0.65;
      ctx.strokeStyle = 'rgba(0, 240, 255, 0.22)';
      ctx.lineWidth = 1.5;

      for (let y = horizon; y < h; y += (y - horizon + 10) * 0.4) {
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.lineTo(w, y);
        ctx.stroke();
      }

      for (let x = -w * 0.5; x < w * 1.5; x += 45) {
        ctx.beginPath();
        ctx.moveTo(w * 0.5, horizon);
        ctx.lineTo(x, h);
        ctx.stroke();
      }

    } else if (elementName === 'VOID') {
      const bgGrad = ctx.createRadialGradient(w * 0.5, h * 0.5, 30, w * 0.5, h * 0.5, Math.max(w, h));
      bgGrad.addColorStop(0, '#3b0764');
      bgGrad.addColorStop(0.5, '#1e1b4b');
      bgGrad.addColorStop(1, '#020617');
      ctx.fillStyle = bgGrad;
      ctx.fillRect(0, 0, w, h);

      for (let i = 0; i < 30; i++) {
        const vx = (i * 61 + t * 1.2) % w;
        const vy = (i * 43 + Math.sin(t * 0.08 + i) * 30) % h;
        ctx.fillStyle = 'rgba(192, 132, 252, 0.6)';
        ctx.fillRect(vx, vy, 2, 2);
      }

    } else {
      const bgGrad = ctx.createLinearGradient(0, 0, 0, h);
      bgGrad.addColorStop(0, '#180a29');
      bgGrad.addColorStop(0.6, '#2e1065');
      bgGrad.addColorStop(1, '#030712');
      ctx.fillStyle = bgGrad;
      ctx.fillRect(0, 0, w, h);

      for (let i = 0; i < 45; i++) {
        const sx = (i * 67) % w;
        const sy = (i * 37) % (h * 0.75);
        const tw = Math.sin(t * 0.1 + i);
        if (tw > 0) {
          ctx.fillStyle = '#ffffff';
          ctx.fillRect(sx, sy, 2, 2);
        }
      }
    }
  }

  // FULLSCREEN PET ROOM WITH HIGH-RES MONSTER & DYNAMIC AURA

export function renderHabitatPlatform(context, tick, cx, cy, drawSize, elemName) {
    const centerX = cx + drawSize * 0.5;
    const ctx = context;
    const floorY = cy + drawSize * 0.94;
    const rx = drawSize * 0.66;
    const ry = drawSize * 0.14;
    const t = tick;
    const palette = {
      FIRE: ['#f97316', '#fbbf24'],
      WATER: ['#22d3ee', '#38bdf8'],
      EARTH: ['#34d399', '#10b981'],
      CYBER: ['#facc15', '#22d3ee'],
      VOID: ['#a78bfa', '#ec4899'],
      ASTRAL: ['#f472b6', '#c084fc'],
      POISON: ['#84cc16', '#22c55e']
    }[elemName] || ['#38bdf8', '#00f2fe'];

    ctx.save();

    // Soft radial ground glow.
    ctx.globalAlpha = 0.30;
    const glow = ctx.createRadialGradient(centerX, floorY, 2, centerX, floorY, rx);
    glow.addColorStop(0, palette[0]);
    glow.addColorStop(0.55, palette[1]);
    glow.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.ellipse(centerX, floorY, rx, ry, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = 1;

    // Platform disc.
    ctx.beginPath();
    ctx.ellipse(centerX, floorY, rx * 0.86, ry * 0.86, 0, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(2, 6, 23, 0.55)';
    ctx.fill();
    ctx.strokeStyle = palette[1];
    ctx.lineWidth = 1.5;
    ctx.stroke();

    // Rotating concentric rune rings.
    for (let ring = 0; ring < 3; ring++) {
      const ringRx = rx * (0.94 - ring * 0.17);
      const ringRy = ry * (0.94 - ring * 0.17);
      ctx.beginPath();
      ctx.ellipse(centerX, floorY, ringRx, ringRy, 0, 0, Math.PI * 2);
      ctx.globalAlpha = 0.55 - ring * 0.12;
      ctx.strokeStyle = ring % 2 === 0 ? palette[1] : palette[0];
      ctx.lineWidth = ring === 0 ? 2 : 1;
      ctx.setLineDash(ring === 0 ? [14, 10] : [6, 12]);
      ctx.lineDashOffset = (ring % 2 === 0 ? 1 : -1) * (t * 0.9 + ring * 8);
      ctx.stroke();
    }
    ctx.setLineDash([]);
    ctx.globalAlpha = 1;

    // Rune ticks around the rim.
    for (let i = 0; i < 10; i++) {
      const angle = (i / 10) * Math.PI * 2 + t * 0.006;
      const px = centerX + Math.cos(angle) * rx * 0.92;
      const py = floorY + Math.sin(angle) * ry * 0.92;
      ctx.globalAlpha = 0.35 + 0.35 * Math.sin(t * 0.05 + i);
      ctx.fillStyle = i % 2 === 0 ? palette[1] : palette[0];
      ctx.fillRect(px - 1.5, py - 1.5, 3, 3);
    }
    ctx.globalAlpha = 1;

    // Vertical light shaft behind the companion.
    const shaft = ctx.createLinearGradient(centerX, cy - drawSize * 0.18, centerX, floorY);
    shaft.addColorStop(0, 'rgba(255,255,255,0)');
    shaft.addColorStop(0.7, palette[1]);
    shaft.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.globalAlpha = 0.06;
    ctx.fillStyle = shaft;
    ctx.beginPath();
    ctx.moveTo(centerX - drawSize * 0.16, floorY);
    ctx.lineTo(centerX - drawSize * 0.06, cy - drawSize * 0.18);
    ctx.lineTo(centerX + drawSize * 0.06, cy - drawSize * 0.18);
    ctx.lineTo(centerX + drawSize * 0.16, floorY);
    ctx.closePath();
    ctx.fill();
    ctx.globalAlpha = 1;
    ctx.restore();
  }

  // Subtle foreground silhouettes to give the habitat depth on wide screens.
export function renderHabitatForeground(context, frameWidth, frameHeight, tick, elemName) {
    const ctx = context;
    const w = frameWidth;
    const h = frameHeight;
    const t = tick;
    ctx.save();
    ctx.globalAlpha = 0.35;
    ctx.fillStyle = '#020617';

    if (elemName === 'FIRE') {
      // Jagged volcanic rocks at the edges.
      for (const side of [0, 1]) {
        const baseX = side === 0 ? 0 : w;
        const dir = side === 0 ? 1 : -1;
        ctx.beginPath();
        ctx.moveTo(baseX, h);
        ctx.lineTo(baseX + dir * w * 0.10, h * 0.82);
        ctx.lineTo(baseX + dir * w * 0.16, h * 0.89);
        ctx.lineTo(baseX + dir * w * 0.22, h * 0.78);
        ctx.lineTo(baseX + dir * w * 0.30, h);
        ctx.closePath();
        ctx.fill();
      }
    } else if (elemName === 'WATER') {
      for (let i = 0; i < 3; i++) {
        const x = i % 2 === 0 ? w * (0.05 + i * 0.03) : w * (0.92 - i * 0.03);
        const base = h * 0.86;
        ctx.beginPath();
        ctx.moveTo(x, base);
        ctx.quadraticCurveTo(x + Math.sin(t * 0.02 + i) * 30, base - 90, x + 10, base - 140);
        ctx.lineWidth = 7;
        ctx.strokeStyle = '#031f33';
        ctx.stroke();
      }
    } else if (elemName === 'EARTH') {
      for (let i = 0; i < 14; i++) {
        const x = (i * (w / 14)) + Math.sin(i * 2.1) * 20;
        ctx.fillRect(x, h * 0.84, 3, 24 + (i % 4) * 8);
      }
    } else if (elemName === 'CYBER') {
      for (let i = 0; i < 9; i++) {
        const x = i < 5 ? 20 + i * 18 : w - 20 - (i - 5) * 18;
        const barH = 40 + ((i * 37 + Math.floor(t * 0.2)) % 90);
        ctx.fillRect(x, h * 0.86 - barH, 8, barH);
      }
    } else if (elemName === 'VOID' || elemName === 'ASTRAL') {
      for (let i = 0; i < 7; i++) {
        const x = i % 2 === 0 ? w * (0.04 + i * 0.02) : w * (0.94 - i * 0.02);
        const y = h * (0.35 + ((i * 0.13 + t * 0.003) % 0.4));
        ctx.save();
        ctx.translate(x, y);
        ctx.rotate(t * 0.004 + i);
        ctx.beginPath();
        ctx.moveTo(0, -18);
        ctx.lineTo(9, 0);
        ctx.lineTo(0, 18);
        ctx.lineTo(-9, 0);
        ctx.closePath();
        ctx.fill();
        ctx.restore();
      }
    }
    ctx.restore();
  }

export function renderVignette(context, frameWidth, frameHeight) {
    const ctx = context;
    const w = frameWidth;
    const h = frameHeight;
    const g = ctx.createRadialGradient(w * 0.5, h * 0.52, Math.min(w, h) * 0.18, w * 0.5, h * 0.52, Math.max(w, h) * 0.72);
    g.addColorStop(0, 'rgba(0,0,0,0)');
    g.addColorStop(0.72, 'rgba(0,0,0,0.10)');
    g.addColorStop(1, 'rgba(0,0,0,0.55)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);
  }
