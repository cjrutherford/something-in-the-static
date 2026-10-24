// The Cyber Boutique: 100% Non-Pay-To-Win Cosmetic Customization Engine
import { sound } from './sound.js';

export const BOUTIQUE_KEY = 'AETHERIA_BOUTIQUE_DATA';

// 1. HARDWARE DEVICE SHELL CASINGS (Aesthetic Device Borders)
export const SHELL_THEMES = [
  {
    id: 'cyber_dark',
    name: 'Cyber Onyx (Default)',
    category: 'shell',
    cost: 0,
    priceGems: 0,
    unlocked: true,
    desc: 'Matte carbon black shell with cyber cyan illumination accents.',
    bodyBg: '#07090e',
    panelBg: 'rgba(13, 20, 34, 0.90)',
    accentColor: '#00f2fe',
    borderCol: 'rgba(56, 189, 248, 0.32)'
  },
  {
    id: 'atomic_purple',
    name: '1998 Atomic Purple',
    category: 'shell',
    cost: 15,
    priceGems: 100,
    unlocked: false,
    desc: 'Iconic translucent violet resin revealing internal circuit traces.',
    bodyBg: '#1c1033',
    panelBg: 'rgba(59, 23, 102, 0.82)',
    accentColor: '#c084fc',
    borderCol: 'rgba(192, 132, 252, 0.5)'
  },
  {
    id: 'glacier_cyan',
    name: 'Glacier Blue Frost',
    category: 'shell',
    cost: 15,
    priceGems: 100,
    unlocked: false,
    desc: 'Translucent frosted ice blue casing with glowing PCB contacts.',
    bodyBg: '#082f49',
    panelBg: 'rgba(12, 74, 110, 0.82)',
    accentColor: '#38bdf8',
    borderCol: 'rgba(56, 189, 248, 0.55)'
  },
  {
    id: 'solar_amber',
    name: 'Solar Amber Resin',
    category: 'shell',
    cost: 20,
    priceGems: 150,
    unlocked: false,
    desc: 'Translucent warm golden resin modeled after vintage digivices.',
    bodyBg: '#291804',
    panelBg: 'rgba(88, 48, 10, 0.85)',
    accentColor: '#f59e0b',
    borderCol: 'rgba(245, 158, 11, 0.55)'
  },
  {
    id: 'brushed_gold',
    name: '24K Celestial Gold',
    category: 'shell',
    cost: 35,
    priceGems: 250,
    unlocked: false,
    desc: 'Luxurious reflective brushed metallic gold chassis with jewel trim.',
    bodyBg: '#1c1917',
    panelBg: 'rgba(68, 48, 18, 0.92)',
    accentColor: '#fde047',
    borderCol: 'rgba(253, 224, 71, 0.7)'
  },
  {
    id: 'smoke_stealth',
    name: 'Arctic Smoke Translucent',
    category: 'shell',
    cost: 20,
    priceGems: 150,
    unlocked: false,
    desc: 'Smokey semi-transparent polycarbonate shell.',
    bodyBg: '#0f172a',
    panelBg: 'rgba(30, 41, 59, 0.88)',
    accentColor: '#94a3b8',
    borderCol: 'rgba(148, 163, 184, 0.45)'
  }
];

// 2. AUTHENTIC LCD SCREEN SHADERS & MATRIX FILTERS
export const SCREEN_SHADERS = [
  {
    id: 'shader_oled',
    name: 'Vibrant OLED (Default)',
    category: 'screen',
    cost: 0,
    priceGems: 0,
    unlocked: true,
    desc: 'High-contrast modern gaming display with pure black depth.',
    filter: 'none'
  },
  {
    id: 'shader_pocket_green',
    name: '1989 Pocket Green',
    category: 'screen',
    cost: 12,
    priceGems: 80,
    unlocked: false,
    desc: 'Nostalgic pea-soup green phosphor reflective LCD screen matrix.',
    filter: 'sepia(1) hue-rotate(50deg) saturate(2.2) brightness(0.95)'
  },
  {
    id: 'shader_amber_crt',
    name: 'Cyber Amber CRT',
    category: 'screen',
    cost: 15,
    priceGems: 100,
    unlocked: false,
    desc: 'Warm orange terminal phosphor glow with retro scanline depth.',
    filter: 'sepia(1) hue-rotate(345deg) saturate(2.8) contrast(1.15)'
  },
  {
    id: 'shader_lcd_classic',
    name: '1997 Passive Monochrome',
    category: 'screen',
    cost: 15,
    priceGems: 100,
    unlocked: false,
    desc: 'Classic silver-grey dot matrix LCD with authentic retro pixel tones.',
    filter: 'grayscale(0.9) contrast(1.25) brightness(0.9)'
  },
  {
    id: 'shader_cyber_neon',
    name: 'Neon Cyber Blue Glow',
    category: 'screen',
    cost: 20,
    priceGems: 150,
    unlocked: false,
    desc: 'Ultra-saturated electric cyan grid aura.',
    filter: 'hue-rotate(185deg) saturate(1.8) contrast(1.1)'
  }
];

// 3. DYNAMIC HABITAT BIOMES (Ambient Canvas Wallpapers)
export const HABITAT_BIOMES = [
  {
    id: 'biome_cyber',
    name: 'Cyber Cityscape (Default)',
    category: 'biome',
    cost: 0,
    priceGems: 0,
    unlocked: true,
    desc: 'High-tech metropolis illuminated by neon skyscrapers and data rain.'
  },
  {
    id: 'biome_starlight',
    name: 'Starlight Observatory',
    category: 'biome',
    cost: 20,
    priceGems: 120,
    unlocked: false,
    desc: 'Cosmic celestial terrace surrounded by swirling star nebulae.'
  },
  {
    id: 'biome_magma',
    name: 'Primordial Magma Forge',
    category: 'biome',
    cost: 25,
    priceGems: 150,
    unlocked: false,
    desc: 'Underground volcanic caldera with glowing molten lava rivulets.'
  },
  {
    id: 'biome_abyssal',
    name: 'Bioluminescent Trench',
    category: 'biome',
    cost: 25,
    priceGems: 150,
    unlocked: false,
    desc: 'Luminous deep-sea coral reef with floating phosphorescent orbs.'
  }
];

export class BoutiqueEngine {
  constructor() {
    this.data = this.loadData();
  }

  loadData() {
    try {
      const raw = localStorage.getItem(BOUTIQUE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        return {
          aetherGems: parsed.aetherGems !== undefined ? parsed.aetherGems : 250,
          activeShell: parsed.activeShell || 'cyber_dark',
          activeShader: parsed.activeShader || 'shader_oled',
          activeBiome: parsed.activeBiome || 'biome_cyber',
          unlockedItems: parsed.unlockedItems || {
            cyber_dark: true,
            shader_oled: true,
            biome_cyber: true
          }
        };
      }
    } catch (e) {
      console.warn('[Boutique] Failed to load boutique data:', e);
    }
    return {
      aetherGems: 250,
      activeShell: 'cyber_dark',
      activeShader: 'shader_oled',
      activeBiome: 'biome_cyber',
      unlockedItems: {
        cyber_dark: true,
        shader_oled: true,
        biome_cyber: true
      }
    };
  }

  saveData() {
    try {
      localStorage.setItem(BOUTIQUE_KEY, JSON.stringify(this.data));
    } catch (e) {
      console.warn('[Boutique] Save failed:', e);
    }
  }

  isUnlocked(id) {
    return !!this.data.unlockedItems[id];
  }

  equipShell(id) {
    if (!this.isUnlocked(id)) return false;
    this.data.activeShell = id;
    this.saveData();
    this.applyActiveCosmetics();
    sound.select();
    return true;
  }

  equipShader(id) {
    if (!this.isUnlocked(id)) return false;
    this.data.activeShader = id;
    this.saveData();
    this.applyActiveCosmetics();
    sound.select();
    return true;
  }

  equipBiome(id) {
    if (!this.isUnlocked(id)) return false;
    this.data.activeBiome = id;
    this.saveData();
    sound.select();
    return true;
  }

  purchaseItemWithShards(item, pet) {
    if (this.isUnlocked(item.id)) return { success: false, reason: 'Already unlocked' };
    const cost = item.cost;
    const shards = pet.inventory.elementalShards || 0;

    if (shards < cost) {
      sound.cancel();
      return { success: false, reason: `Need ${cost - shards} more Elemental Shards!` };
    }

    pet.inventory.elementalShards -= cost;
    this.data.unlockedItems[item.id] = true;
    this.saveData();
    sound.victory();

    // Auto-equip upon purchase
    if (item.category === 'shell') this.equipShell(item.id);
    if (item.category === 'screen') this.equipShader(item.id);
    if (item.category === 'biome') this.equipBiome(item.id);

    return { success: true, item };
  }

  purchaseItemWithGems(item) {
    if (this.isUnlocked(item.id)) return { success: false, reason: 'Already unlocked' };
    const price = item.priceGems;

    if (this.data.aetherGems < price) {
      sound.cancel();
      return { success: false, reason: `Need ${price - this.data.aetherGems} more Aether Gems!` };
    }

    this.data.aetherGems -= price;
    this.data.unlockedItems[item.id] = true;
    this.saveData();
    sound.victory();

    // Auto-equip upon purchase
    if (item.category === 'shell') this.equipShell(item.id);
    if (item.category === 'screen') this.equipShader(item.id);
    if (item.category === 'biome') this.equipBiome(item.id);

    return { success: true, item };
  }

  applyActiveCosmetics() {
    const shell = SHELL_THEMES.find(s => s.id === this.data.activeShell) || SHELL_THEMES[0];
    const shader = SCREEN_SHADERS.find(s => s.id === this.data.activeShader) || SCREEN_SHADERS[0];

    // Apply CSS Variables for dynamic shell styling
    const root = document.documentElement;
    root.style.setProperty('--bg-abyss', shell.bodyBg);
    root.style.setProperty('--panel-glass', shell.panelBg);
    root.style.setProperty('--panel-glass-border', shell.borderCol);
    root.style.setProperty('--cyan-core', shell.accentColor);

    // Apply LCD Screen Matrix Shader Filter to Canvas
    const canvas = document.getElementById('lcdCanvas');
    if (canvas) {
      canvas.style.filter = shader.filter;
    }
  }
}

export const boutique = new BoutiqueEngine();
