// Touch controls for the dungeon run.
//
// The canvas already accepts taps on doors and props, but those targets are
// small and undiscoverable on a phone. This overlay adds a persistent D-pad
// and context action buttons, and only appears while a dungeon run is active.

import './touch_controls.css';
import { computeTouchState } from '../touch_state.js';

export function createTouchControls({ actions, onVisibilityChange }) {
  const root = document.createElement('div');
  root.className = 'touch-dungeon-controls';
  root.id = 'touchDungeonControls';
  root.hidden = true;
  root.innerHTML = `
    <div class="touch-dpad" role="group" aria-label="Dungeon movement">
      <button type="button" class="touch-btn touch-left" data-dir="W" aria-label="Move west">◀</button>
      <button type="button" class="touch-btn touch-up" data-dir="N" aria-label="Move north">▲</button>
      <button type="button" class="touch-btn touch-down" data-dir="S" aria-label="Move south">▼</button>
      <button type="button" class="touch-btn touch-right" data-dir="E" aria-label="Move east">▶</button>
    </div>
    <div class="touch-actions" role="group" aria-label="Dungeon actions">
      <button type="button" class="touch-btn touch-primary" data-action="primary">INTERACT</button>
      <button type="button" class="touch-btn touch-extract" data-action="extract" hidden>EXTRACT</button>
    </div>
  `;

  root.querySelectorAll('[data-dir]').forEach((button) => {
    button.addEventListener('click', (event) => {
      event.preventDefault();
      actions.move(button.dataset.dir);
    });
  });
  root.querySelector('[data-action="primary"]').addEventListener('click', (event) => {
    event.preventDefault();
    actions.primary();
  });
  root.querySelector('[data-action="extract"]').addEventListener('click', (event) => {
    event.preventDefault();
    actions.extract();
  });

  document.body.appendChild(root);

  const primary = root.querySelector('[data-action="primary"]');
  const extract = root.querySelector('[data-action="extract"]');
  let signature = '';

  return {
    update(state) {
      const next = [
        state.visible ? 1 : 0,
        state.canInteract ? 1 : 0,
        state.canDescend ? 1 : 0,
        state.canExtract ? 1 : 0
      ].join('');
      if (next === signature) return;
      signature = next;

      const wasHidden = root.hidden;
      root.hidden = !state.visible;
      primary.textContent = state.canDescend ? 'DESCEND' : state.canInteract ? 'INTERACT' : 'WAIT';
      primary.disabled = !state.canInteract && !state.canDescend;
      primary.classList.toggle('is-ready', Boolean(state.canInteract || state.canDescend));
      extract.hidden = !state.canExtract;
      if (wasHidden !== root.hidden) onVisibilityChange?.(state.visible);
    }
  };
}

// Wire the overlay to live game state. The caller supplies getters so this
// module never reaches into main.js internals.
export function mountDungeonTouchControls({ getExpedition, getScreenMode, onVisibilityChange }) {
  const controls = createTouchControls({
    onVisibilityChange,
    actions: {
      move: (dir) => {
        const expedition = getExpedition();
        if (getScreenMode() === 'expedition' && expedition.inDungeonRun) {
          expedition.moveRoom(dir);
          controls.refresh();
        }
      },
      primary: () => {
        const expedition = getExpedition();
        if (getScreenMode() !== 'expedition' || !expedition.inDungeonRun) return;
        const map = expedition.dungeonMap;
        const room = map?.getCurrentRoom();
        if (map?.bossDefeated && room?.isBoss) expedition.descendFloor();
        else if (room && !room.isCleared) expedition.interactCurrentRoom();
        controls.refresh();
      },
      extract: () => {
        const expedition = getExpedition();
        if (expedition.dungeonMap?.bossDefeated) {
          expedition.extractRun('🏆 Extracted early with your current haul.');
          controls.refresh();
        }
      }
    }
  });

  controls.refresh = () => {
    const modalOpen = Boolean(document.querySelector(
      '.confirm-modal-backdrop, .link-modal-backdrop, .tutorial-modal-backdrop, [role="dialog"][aria-modal="true"]'
    ));
    controls.update(computeTouchState(getExpedition(), getScreenMode(), modalOpen));
  };

  return controls;
}
