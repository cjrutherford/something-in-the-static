import { spriteEngine } from '../src/highres_sprites.js';
import { ALL_SPECIES } from '../src/creatures.js';

// Preserve legacy installed launches and game shortcuts at the old root.
const query = new URLSearchParams(location.search);
if (navigator.standalone || matchMedia('(display-mode: standalone)').matches ||
    ['care', 'mode', 'popout', 'dev', 'debug', 'play'].some(key => query.has(key))) {
  location.replace('./play.html' + location.search + location.hash);
}

function sprite(id) {
  const canvas = spriteEngine.getSprite(id, 0, ALL_SPECIES[id].element);
  const copy = canvas.cloneNode();
  copy.getContext('2d').drawImage(canvas, 0, 0);
  copy.setAttribute('aria-hidden', 'true');
  return copy;
}
document.querySelectorAll('[data-sprite]').forEach(el => el.append(sprite(el.dataset.sprite)));

for (const gallery of document.querySelectorAll('[data-gallery]')) {
  const picker = gallery.querySelector('.picker');
  const entries = [...gallery.querySelectorAll(':scope > article')];
  const buttons = entries.map(entry => {
    const button = document.createElement('button');
    const label = entry.querySelector('h3').textContent;
    if (gallery.dataset.gallery === 'shells') {
      button.append(sprite(entry.id));
      button.title = label;
      button.setAttribute('aria-label', label);
    } else button.textContent = label;
    button.setAttribute('aria-controls', entry.id);
    button.onclick = () => {
      select(entry);
      history.replaceState(null, '', '#' + entry.id);
    };
    picker.append(button);
    return button;
  });
  function select(active) {
    entries.forEach((entry, i) => {
      entry.hidden = entry !== active;
      buttons[i].setAttribute('aria-pressed', String(entry === active));
    });
  }
  function deepLink() {
    const match = entries.find(entry => location.hash === '#' + entry.id);
    if (match) {
      select(match);
      gallery.scrollIntoView({block:'start'});
    }
  }
  select(entries[0]);
  window.addEventListener('hashchange', deepLink);
  deepLink();
}
