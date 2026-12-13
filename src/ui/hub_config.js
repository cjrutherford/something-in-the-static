import { favorite } from '../habits.js';
// Data-driven CARE / TRAIN / EXPLORE hub cards.
// The caller supplies the live pet plus the action callbacks, keeping this
// module free of module-level globals and easy to test.
import { EXPEDITION_ZONES } from '../adventure.js';

export function getHubConfig(mode, ctx) {
  const { pet, expedition, deviceLink, showToast, updateStageActivityUI, setScreenMode, triggerStageActivity, startTraining, startTargetTossActivity, startGuardDrill, startComboDrill, openMenu, showProngLinkModal, sound } = ctx;
  if (mode === 'hub_care') {
    const meatCount = pet.inventory?.meat || 0;
    const berryCount = pet.inventory?.energyBerries || 0;
    return {
      title: '🍖 SANCTUARY CARE & HYGIENE HUB',
      subtitle: `${pet.name} • Satiety: ${Math.round(pet.satiety)}% • Energy: ${Math.round(pet.energy)}% • Weight: ${pet.weight}g • 🔥 ${pet.careStreak?.days || 0}d streak`,
      cards: [
        {
          icon: '🍖',
          title: 'PROTEIN MEAT' + (favorite(pet, 'food') === 'meat' ? ' ♥' : ''),
          subtitle: `+30% Satiety, +${pet.personality === 'Glutton' ? 3 : 2}g Weight, +Bond XP & -10m Epoch`,
          badge: `x${meatCount}`,
          badgeColor: '#f97316',
          action: () => {
            if (pet.species.stageLevel === 0) {
              showToast('🥚 Eggs absorb warmth! Tap shell or use TRAIN to incubate.');
              return;
            }
            if (meatCount <= 0) {
              showToast('❌ Out of Protein Meat! Forage in a dungeon or wait for the daily supply drop.');
              return;
            }
            if (pet.feedMeat()) {
              showToast(`🍖 Fed Protein Meat! (${pet.inventory.meat} left, +30% Satiety)`);
              updateStageActivityUI();
              setScreenMode('room');
            } else {
              showToast('🍖 Companion is already full or asleep.');
            }
          }
        },
        {
          icon: '🍒',
          title: 'AGILITY BERRY' + (favorite(pet, 'food') === 'berry' ? ' ♥' : ''),
          subtitle: '+15% Satiety, +20% Energy, +25% Happiness',
          badge: `x${berryCount}`,
          badgeColor: '#ec4899',
          action: () => {
            if (pet.species.stageLevel === 0) {
              showToast('🥚 Eggs absorb warmth! Tap shell or use TRAIN to incubate.');
              return;
            }
            if (berryCount <= 0) {
              showToast('❌ Out of Agility Berries! Forage in a dungeon or wait for the daily supply drop.');
              return;
            }
            if (pet.feedSnack()) {
              showToast(`🍒 Fed Agility Berry! (${pet.inventory.energyBerries} left, +Energy & Happiness)`);
              updateStageActivityUI();
              setScreenMode('room');
            } else {
              showToast('🍒 Companion is already full or asleep.');
            }
          }
        },
        {
          icon: '🧹',
          title: 'CLEAN HABITAT',
          subtitle: 'Flush droppings & prevent bacterial sickness',
          badge: pet.poopCount > 0 ? `${pet.poopCount} MESS` : 'CLEAN',
          badgeColor: pet.poopCount > 0 ? '#ef4444' : '#4ade80',
          alert: pet.poopCount > 0,
          action: () => {
            if (pet.cleanPoop()) {
              sound.poopClean();
              showToast('✨ Habitat scrubbed sparkling clean! (+15% Happiness)');
            } else {
              sound.select();
              showToast('✨ Habitat is already spotless!');
            }
            updateStageActivityUI();
            setScreenMode('room');
          }
        },
        {
          icon: '💡',
          title: pet.isSleeping ? 'WAKE COMPANION' : 'SLEEP / LIGHTS OUT',
          subtitle: 'Slows metabolic decay by 70% while resting',
          badge: pet.isSleeping ? 'SLEEPING' : 'AWAKE',
          badgeColor: pet.isSleeping ? '#a855f7' : '#38bdf8',
          action: () => {
            pet.toggleSleep();
            showToast(pet.isSleeping ? '🌙 Lights out! Metabolic decay slowed by 70%.' : '☀️ Lights on! Companion is awake.');
            updateStageActivityUI();
            setScreenMode('room');
          }
        },
        {
          icon: '💉',
          title: 'MEDICAL TREATMENT',
          subtitle: 'Cure sickness & restore cellular health',
          badge: pet.isSick ? 'URGENT!' : 'HEALTHY',
          badgeColor: pet.isSick ? '#ef4444' : '#4ade80',
          alert: pet.isSick,
          action: () => {
            if (pet.isSick) {
              pet.heal();
              showToast('💊 Administered nanomedicine! Companion cured.');
            } else {
              sound.select();
              showToast('💚 Companion is in peak health!');
            }
            updateStageActivityUI();
            setScreenMode('room');
          }
        },
        {
          icon: '🏠',
          title: 'RETURN TO HABITAT',
          subtitle: 'Close Care Hub and watch companion',
          badge: 'ESC / C',
          action: () => {
            setScreenMode('room');
          }
        }
      ]
    };
  }

  if (mode === 'hub_train') {
    const stage = pet.species.stageLevel;
    const stageLabels = ['Warm Egg Shell', 'Nursery Bonding', 'Target Toss Drill', 'Sparring Bout', 'Colosseum Trial', 'Cosmic Meditation'];
    const stageBadges = ['-30s EPOCH', 'NURSERY', '-30m EPOCH', 'ARENA', 'TRIALS', 'MEDITATE'];
    const shards = pet.inventory?.elementalShards || 0;
    const runes = pet.inventory?.ancientRunes || 0;
    const guardMastery = pet.drillMastery?.guard || { best: 0, runs: 0, rank: 'NONE' };
    const comboMastery = pet.drillMastery?.combo || { best: 0, runs: 0, rank: 'NONE' };
    const rankColor = (rank) => rank === 'GOLD' ? '#fbbf24' : rank === 'SILVER' ? '#cbd5e1' : rank === 'BRONZE' ? '#d97706' : '#00f2fe';
    return {
      title: '🥊 TRAINING & GROWTH ACCELERATION HUB',
      subtitle: 'Active training builds RPG stats and shaves hours off your stage evolution epoch!',
      cards: [
        {
          icon: '✨',
          title: 'STAGE BONDING',
          subtitle: stageLabels[stage] || 'Interactive Bonding',
          badge: stageBadges[stage] || '-30m EPOCH',
          badgeColor: '#fde047',
          action: () => {
            triggerStageActivity();
          }
        },
        {
          icon: '🏋️',
          title: 'HEAVY POWER DRILL',
          subtitle: 'Timing meter strike (+ATK/SPD, -1g Weight)',
          badge: '-30m EPOCH',
          badgeColor: '#38bdf8',
          action: () => {
            startTraining();
          }
        },
        {
          icon: '🛡️',
          title: 'GUARD TIMING DRILL',
          subtitle: `Best ${guardMastery.best}/3 · ${guardMastery.runs} runs · +DEF & Discipline`,
          badge: guardMastery.rank === 'NONE' ? 'NEW' : guardMastery.rank,
          badgeColor: rankColor(guardMastery.rank),
          action: () => {
            if (pet.species.stageLevel === 0) {
              showToast('🥚 Hatch your egg first before Guard Drill!');
              return;
            }
            startGuardDrill();
          }
        },
        {
          icon: '🧠',
          title: 'COMBO SEQUENCE DRILL',
          subtitle: `Best ${comboMastery.best}/3 · ${comboMastery.runs} runs · +SPI/SPD & Discipline`,
          badge: comboMastery.rank === 'NONE' ? 'NEW' : comboMastery.rank,
          badgeColor: rankColor(comboMastery.rank),
          action: () => {
            if (pet.species.stageLevel === 0) {
              showToast('🥚 Hatch your egg first before Combo Drill!');
              return;
            }
            startComboDrill();
          }
        },
        {
          icon: '🎯',
          title: 'TARGET TOSS DRILL',
          subtitle: 'Moving bullseye reflex game (+SPD & Discipline)',
          badge: stage >= 2 ? `${pet.targetDrillsHit || 0} HITS` : 'IN-TRAINING',
          badgeColor: stage >= 2 ? '#4ade80' : '#94a3b8',
          action: () => {
            if (pet.species.stageLevel === 0) {
              showToast('🥚 Hatch your egg first before Target Toss!');
              return;
            }
            startTargetTossActivity();
          }
        },
        {
          icon: '🔨',
          title: 'ANCIENT SIGNAL FORGE',
          subtitle: 'Combine 5 Shards + 1 Rune (+2 All Stats & Relic)',
          badge: `${shards}💎 / ${runes}📜`,
          badgeColor: shards >= 5 && runes >= 1 ? '#4ade80' : '#94a3b8',
          action: () => {
            if (pet.forgeRelic()) {
              showToast('✨ Ancient Relic Forged! +2 All Stats, +100 Bond XP & -2h Epoch!');
              updateStageActivityUI();
            } else {
              sound.cancel();
              showToast(`❌ Need 5 Elemental Shards & 1 Ancient Rune (Have: ${shards}💎, ${runes}📜). Explore Dungeons!`);
            }
          }
        },
        {
          icon: '🧸',
          title: 'NURSERY & LULLABY',
          subtitle: stage === 1 ? 'Peek-a-boo, Lullaby & Crawl exercises' : 'Unlocks at Baby I',
          badge: stage === 1 ? '+DISCIPLINE' : 'BABY I',
          badgeColor: stage === 1 ? '#f472b6' : '#94a3b8',
          action: () => {
            openMenu('menu_baby_activities');
          }
        },
        {
          icon: '🏠',
          title: 'RETURN TO HABITAT',
          subtitle: 'Close Training Hub',
          badge: 'ESC / C',
          action: () => {
            setScreenMode('room');
          }
        }
      ]
    };
  }

  if (mode === 'hub_explore') {
    return {
      title: '🧭 EXPEDITIONS & COLOSSEUM ARENA HUB',
      subtitle: `Zone: ${expedition.currentZone.name} • Record: ${pet.battlesWon}W - ${pet.battlesLost}L • Steps: ${pet.stepsWalked}`,
      cards: [
        {
          icon: '🗺️',
          title: 'DUNGEON EXPEDITION',
          subtitle: `Find the Warden Sigil, defeat the guardian, then descend or extract`,
          badge: '12 🕯️',
          badgeColor: '#4ade80',
          action: () => {
            if (pet.isDead) {
              showToast('💀 Rebirth your companion first.');
              return;
            }
            setScreenMode('expedition');
          }
        },
        {
          icon: '🌍',
          title: 'SELECT BIOME ZONE',
          subtitle: `Choose from ${EXPEDITION_ZONES.length} elemental expedition regions`,
          badge: `${EXPEDITION_ZONES.length} ZONES`,
          badgeColor: '#38bdf8',
          action: () => {
            openMenu('menu_expedition_zones');
          }
        },
        {
          icon: '⚔️',
          title: 'COLOSSEUM ARENA',
          subtitle: 'Duel NPC Champions (+Wins, +Bond & -1h Epoch)',
          badge: `${pet.battlesWon} WINS`,
          badgeColor: '#f59e0b',
          action: () => {
            openMenu('menu_battle');
          }
        },
        {
          icon: '🔗',
          title: 'P2P PRONG DUEL',
          subtitle: 'Link devices via WebRTC code',
          badge: deviceLink.conn?.open ? 'LINKED' : 'ONLINE',
          badgeColor: '#a855f7',
          action: () => {
            showProngLinkModal();
          }
        }
      ]
    };
  }

  return null;
}
