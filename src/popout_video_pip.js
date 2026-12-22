// Lazy-loaded Canvas-Stream Video Picture-in-Picture fallback for Safari,
// Mobile Web, and browsers without Document Picture-in-Picture.

const CARD_SIZE = 260;

export function supportsVideoPiP(
  doc = typeof document !== 'undefined' ? document : null,
  win = typeof window !== 'undefined' ? window : null
) {
  if (!doc) return false;

  let hasCanvasStream = false;
  if (typeof HTMLCanvasElement !== 'undefined') {
    hasCanvasStream = typeof HTMLCanvasElement.prototype?.captureStream === 'function';
  } else if (typeof doc.createElement === 'function') {
    try {
      const probeCanvas = doc.createElement('canvas');
      hasCanvasStream = typeof probeCanvas?.captureStream === 'function';
    } catch { /* ignore */ }
  }
  if (!hasCanvasStream) return false;

  const hasStdPiP = Boolean(
    doc.pictureInPictureEnabled &&
    typeof HTMLVideoElement !== 'undefined' &&
    typeof HTMLVideoElement.prototype?.requestPictureInPicture === 'function'
  );

  const hasSafariPiP = Boolean(
    typeof HTMLVideoElement !== 'undefined' &&
    typeof HTMLVideoElement.prototype?.webkitSupportsPresentationMode === 'function' &&
    typeof HTMLVideoElement.prototype?.webkitSetPresentationMode === 'function'
  );

  if (hasStdPiP || hasSafariPiP) return true;

  // Support synthetic/mocked document environments (e.g. unit tests or non-standard hosts)
  if (doc.pictureInPictureEnabled && typeof doc.createElement === 'function') {
    try {
      const probeVideo = doc.createElement('video');
      return Boolean(
        typeof probeVideo?.requestPictureInPicture === 'function' ||
        typeof probeVideo?.webkitSetPresentationMode === 'function'
      );
    } catch { /* ignore */ }
  }

  return Boolean(win && false);
}

function clampPct(value) {
  const num = Number(value);
  if (!Number.isFinite(num)) return 0;
  return Math.max(0, Math.min(100, Math.round(num)));
}

function truncateText(text, maxChars = 28) {
  const str = String(text || '');
  if (str.length <= maxChars) return str;
  return `${str.slice(0, Math.max(0, maxChars - 1))}…`;
}

export function renderVideoPiPFrame(ctx, pet, animFrame = 0, speechObj = null, spriteCanvas = null) {
  if (!ctx) return;

  const width = ctx.canvas?.width || CARD_SIZE;
  const height = ctx.canvas?.height || CARD_SIZE;

  ctx.clearRect(0, 0, width, height);

  // Dark nebula gradient background
  if (typeof ctx.createLinearGradient === 'function') {
    const bg = ctx.createLinearGradient(0, 0, 0, height);
    bg.addColorStop(0, '#0c162b');
    bg.addColorStop(0.55, '#070d1c');
    bg.addColorStop(1, '#130b24');
    ctx.fillStyle = bg;
  } else {
    ctx.fillStyle = '#070d1c';
  }
  ctx.fillRect(0, 0, width, height);

  // Subtle retro habitat grid
  ctx.strokeStyle = 'rgba(56, 189, 248, 0.09)';
  ctx.lineWidth = 1;
  for (let x = 16; x < width; x += 24) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, height);
    ctx.stroke();
  }
  for (let y = 16; y < height; y += 24) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(width, y);
    ctx.stroke();
  }

  // Outer cyber frame
  ctx.strokeStyle = 'rgba(192, 132, 252, 0.55)';
  ctx.lineWidth = 2;
  ctx.strokeRect(3, 3, width - 6, height - 6);

  // Header strip: companion name + species/stage
  ctx.fillStyle = 'rgba(7, 11, 22, 0.72)';
  ctx.fillRect(8, 8, width - 16, 26);

  const name = pet?.name || 'COMPANION';
  const stage = pet?.species?.name || (pet?.species?.stageLevel === 0 ? 'Egg' : 'Partner');
  ctx.font = 'bold 12px ui-monospace, SFMono-Regular, Menlo, monospace';
  ctx.textBaseline = 'middle';
  ctx.textAlign = 'left';
  ctx.fillStyle = '#38bdf8';
  ctx.fillText(truncateText(name, 14), 14, 21);

  ctx.textAlign = 'right';
  ctx.fillStyle = '#cbd5e1';
  ctx.font = 'bold 10px ui-monospace, SFMono-Regular, Menlo, monospace';
  ctx.fillText(truncateText(stage, 13), width - 14, 21);

  // Alert badge (!) when companion needs attention or is ready to evolve
  if (pet?.needsAttention || pet?.evolutionReady) {
    ctx.fillStyle = pet?.evolutionReady ? '#22c55e' : '#f43f5e';
    ctx.beginPath();
    ctx.arc(width - 20, 48, 10, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 13px ui-monospace, SFMono-Regular, Menlo, monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('!', width - 20, 49);
  }

  // Animated bobbing companion sprite
  const bobY = animFrame === 1 ? -5 : 0;
  if (spriteCanvas) {
    ctx.imageSmoothingEnabled = false;
    const sw = spriteCanvas.width || 64;
    const sh = spriteCanvas.height || 64;
    const drawSize = 112;
    const dx = Math.round((width - drawSize) / 2);
    const dy = 44 + bobY;
    ctx.drawImage(spriteCanvas, 0, 0, sw, sh, dx, dy, drawSize, drawSize);
  }

  // Speech line pill
  const speechLine = speechObj?.text
    ? `${speechObj.icon ? `${speechObj.icon} ` : ''}${speechObj.text}`
    : (pet?.species?.stageLevel === 0 ? '🔥 Keep me warm...' : '✨ Floating nearby...');
  ctx.fillStyle = 'rgba(16, 185, 129, 0.16)';
  ctx.fillRect(10, 166, width - 20, 22);
  ctx.fillStyle = '#a7f3d0';
  ctx.font = 'bold 11px ui-monospace, SFMono-Regular, Menlo, monospace';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(truncateText(speechLine, 30), width / 2, 177);

  // 3 color-coded vital bars (Food, Energy, Mood)
  const bars = [
    { label: 'Food', value: clampPct(pet?.satiety ?? 100), color: '#f97316' },
    { label: 'Energy', value: clampPct(pet?.energy ?? 100), color: '#38bdf8' },
    { label: 'Mood', value: clampPct(pet?.happiness ?? 100), color: '#ec4899' }
  ];
  const barX = 62;
  const barW = width - barX - 44;
  let barY = 198;

  for (const bar of bars) {
    ctx.font = 'bold 10px ui-monospace, SFMono-Regular, Menlo, monospace';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = '#cbd5e1';
    ctx.fillText(bar.label, 12, barY + 5);

    ctx.fillStyle = 'rgba(30, 41, 59, 0.9)';
    ctx.fillRect(barX, barY, barW, 10);

    ctx.fillStyle = bar.color;
    ctx.fillRect(barX, barY, Math.round((barW * bar.value) / 100), 10);

    ctx.textAlign = 'right';
    ctx.fillStyle = '#f8fafc';
    ctx.fillText(`${bar.value}%`, width - 12, barY + 5);

    barY += 18;
  }
}

export async function launchVideoPiP({
  getPet = null,
  getSpeech = null,
  getSprite = null,
  onCare = null,
  onStateChange = null,
  onToast = null
} = {}) {
  if (typeof document === 'undefined' || !supportsVideoPiP(document, typeof window !== 'undefined' ? window : null)) {
    return null;
  }

  const canvas = document.createElement('canvas');
  canvas.width = CARD_SIZE;
  canvas.height = CARD_SIZE;
  const ctx = canvas.getContext('2d');

  const video = document.createElement('video');
  video.muted = true;
  video.playsInline = true;
  video.autoplay = true;
  video.setAttribute?.('playsinline', '');
  if (video.style) {
    Object.assign(video.style, {
      position: 'fixed',
      width: '1px',
      height: '1px',
      opacity: '0',
      pointerEvents: 'none',
      left: '-9999px',
      top: '-9999px'
    });
  }
  document.body?.appendChild?.(video);

  let stream = null;
  let intervalId = null;
  let cleaned = false;
  let opened = false;
  const wiredMediaActions = [];

  const drawNow = () => {
    const pet = getPet?.() || null;
    const frame = Math.floor(Date.now() / 400) % 2;
    const speech = getSpeech?.() || null;
    const sprite = pet && getSprite ? getSprite(pet, frame) : null;
    renderVideoPiPFrame(ctx, pet, frame, speech, sprite);
  };

  const cleanup = async (exitPiP = false) => {
    if (cleaned) return;
    cleaned = true;

    if (intervalId !== null) {
      clearInterval(intervalId);
      intervalId = null;
    }

    video.removeEventListener?.('leavepictureinpicture', onLeavePiP);
    video.removeEventListener?.('webkitpresentationmodechanged', onWebkitModeChange);

    try {
      const ms = typeof navigator !== 'undefined' ? navigator.mediaSession : null;
      if (ms && typeof ms.setActionHandler === 'function') {
        for (const action of wiredMediaActions) {
          ms.setActionHandler(action, null);
        }
      }
    } catch { /* ignore */ }

    if (exitPiP) {
      try {
        if (document.pictureInPictureElement === video && typeof document.exitPictureInPicture === 'function') {
          await document.exitPictureInPicture();
        } else if (
          typeof video.webkitSetPresentationMode === 'function' &&
          video.webkitPresentationMode === 'picture-in-picture'
        ) {
          video.webkitSetPresentationMode('inline');
        }
      } catch { /* ignore */ }
    }

    try {
      stream?.getTracks?.().forEach((track) => track.stop?.());
    } catch { /* ignore */ }

    video.srcObject = null;
    video.remove?.();

    if (opened) {
      onStateChange?.(false);
    }
  };

  const onLeavePiP = () => {
    cleanup(false);
  };

  const onWebkitModeChange = () => {
    if (video.webkitPresentationMode !== 'picture-in-picture') {
      cleanup(false);
    }
  };

  try {
    drawNow();
    stream = canvas.captureStream(12);
    video.srcObject = stream;
    await video.play();

    if (typeof video.requestPictureInPicture === 'function') {
      await video.requestPictureInPicture();
    } else if (typeof video.webkitSetPresentationMode === 'function') {
      video.webkitSetPresentationMode('picture-in-picture');
    } else {
      await cleanup(false);
      return null;
    }

    opened = true;
    video.addEventListener?.('leavepictureinpicture', onLeavePiP);
    video.addEventListener?.('webkitpresentationmodechanged', onWebkitModeChange);

    intervalId = setInterval(drawNow, 350);
    intervalId?.unref?.();

    try {
      const ms = typeof navigator !== 'undefined' ? navigator.mediaSession : null;
      if (ms && typeof ms.setActionHandler === 'function') {
        ms.setActionHandler('play', () => {
          onCare?.('pet_tap');
          drawNow();
        });
        wiredMediaActions.push('play');

        ms.setActionHandler('nexttrack', () => {
          const pet = getPet?.();
          onCare?.(pet?.species?.stageLevel === 0 ? 'pet_tap' : 'feed');
          drawNow();
        });
        wiredMediaActions.push('nexttrack');
      }
    } catch { /* MediaSession is optional */ }

    return {
      close: () => cleanup(true)
    };
  } catch (err) {
    await cleanup(false);
    onToast?.('Picture-in-Picture unavailable.');
    throw err;
  }
}
