// PROCEDURAL DUNGEON MAP GENERATOR
// Creates interconnected room grids (e.g. 4x4 or 5x5) with doorways, entities, challenges, and boss chambers.

export const ROOM_TYPES = {
  SPAWN: { id: 'spawn', name: 'Sanctuary Gateway', icon: '🚪', color: '#38bdf8' },
  FORAGE: { id: 'forage', name: 'Foraging Glade', icon: '🌿', color: '#22c55e' },
  MINE: { id: 'mine', name: 'Crystal Quarry', icon: '💎', color: '#06b6d4' },
  SHRINE: { id: 'shrine', name: 'Ancient Shrine', icon: '🏛️', color: '#a855f7' },
  CHEST: { id: 'chest', name: 'Treasure Vault', icon: '🎁', color: '#eab308' },
  CAMPFIRE: { id: 'campfire', name: 'Warm Campfire', icon: '⛺', color: '#f97316' },
  FOUNTAIN: { id: 'fountain', name: 'Celestial Spring', icon: '⛲', color: '#38bdf8' },
  MYSTERY: { id: 'mystery', name: 'Spacetime Rift', icon: '🌀', color: '#ec4899' },
  TRAP: { id: 'trap', name: 'Trapped Hall', icon: '⚠️', color: '#f43f5e' },
  ELITE: { id: 'elite', name: 'Elite Arena', icon: '💀', color: '#fb7185' },
  BEAST: { id: 'battle', name: 'Combat Arena', icon: '⚔️', color: '#ef4444' },
  BOSS: { id: 'boss', name: 'Guardian Lair', icon: '👑', color: '#fbbf24' }
};

export class DungeonMap {
  constructor(zone, floorIndex = 0, totalFloors = 5) {
    this.zone = zone;
    this.floorIndex = floorIndex;
    this.totalFloors = totalFloors;
    this.isFinalFloor = floorIndex >= totalFloors - 1;

    // Grid dimensions
    this.gridWidth = 4;
    this.gridHeight = 4;
    this.rooms = new Map(); // Key: "x,y" -> Room
    this.spawnX = 1;
    this.spawnY = 1;
    this.playerX = 1;
    this.playerY = 1;
    this.sigilFound = false;
    this.bossDefeated = false;
    this.stairsOpen = false;
    this.lastMoveReason = '';

    this.generate();
  }

  getRoomKey(x, y) {
    return `${x},${y}`;
  }

  getRoom(x, y) {
    return this.rooms.get(this.getRoomKey(x, y)) || null;
  }

  getCurrentRoom() {
    return this.getRoom(this.playerX, this.playerY);
  }

  generate() {
    // 1. Generate interconnected room coordinates using random walk
    const targetRoomCount = this.isFinalFloor ? 6 : 7 + Math.floor(Math.random() * 3);
    const coords = [{ x: 1, y: 1 }];
    const visitedSet = new Set(['1,1']);

    while (coords.length < targetRoomCount) {
      const current = coords[Math.floor(Math.random() * coords.length)];
      const dirs = [
        { dx: 0, dy: -1 }, // N
        { dx: 0, dy: 1 },  // S
        { dx: 1, dy: 0 },  // E
        { dx: -1, dy: 0 }  // W
      ];
      const dir = dirs[Math.floor(Math.random() * dirs.length)];
      const nx = current.x + dir.dx;
      const ny = current.y + dir.dy;

      if (nx >= 0 && nx < this.gridWidth && ny >= 0 && ny < this.gridHeight) {
        const key = `${nx},${ny}`;
        if (!visitedSet.has(key)) {
          visitedSet.add(key);
          coords.push({ x: nx, y: ny });
        }
      }
    }

    // Pick a farthest room by actual walking distance. A shortest path
    // to any other room cannot pass through this locked threshold.
    const queue = [coords[0]];
    const reachable = new Set(queue);
    for (const room of queue) {
      for (const next of coords) {
        if (reachable.has(next) || Math.abs(next.x - room.x) + Math.abs(next.y - room.y) !== 1) continue;
        reachable.add(next);
        queue.push(next);
      }
    }
    const bossCoord = queue[queue.length - 1];

    // 3. Pick a sigil room and assign meaningful room types.
    const candidates = coords.filter(c =>
      !(c.x === this.spawnX && c.y === this.spawnY) &&
      !(c.x === bossCoord.x && c.y === bossCoord.y)
    );
    const sigilCoord = candidates.reduce((best, c) => {
      const dist = Math.abs(c.x - this.spawnX) + Math.abs(c.y - this.spawnY);
      return !best || dist > best.dist ? { ...c, dist } : best;
    }, null) || { x: bossCoord.x, y: bossCoord.y };

    this.bossRoomKey = this.getRoomKey(bossCoord.x, bossCoord.y);
    this.sigilRoomKey = this.getRoomKey(sigilCoord.x, sigilCoord.y);

    const shuffledTypes = ['forage', 'mine', 'battle', 'chest', 'campfire', 'fountain', 'mystery', 'trap', 'elite']
      .sort(() => 0.5 - Math.random());
    let typeIdx = 0;
    const assigned = [];

    for (const c of coords) {
      const isSpawn = c.x === this.spawnX && c.y === this.spawnY;
      const isBoss = c.x === bossCoord.x && c.y === bossCoord.y;
      const isSigil = c.x === sigilCoord.x && c.y === sigilCoord.y;

      let roomType = 'spawn';
      if (isBoss) {
        roomType = 'boss';
      } else if (isSigil) {
        roomType = 'shrine';
      } else if (!isSpawn) {
        roomType = shuffledTypes[typeIdx % shuffledTypes.length];
        typeIdx++;
      }

      const roomConfig = ROOM_TYPES[roomType.toUpperCase()] || ROOM_TYPES.SPAWN;
      const room = {
        x: c.x,
        y: c.y,
        type: roomType,
        name: roomConfig.name,
        icon: roomConfig.icon,
        color: roomConfig.color,
        isExplored: isSpawn,
        isCleared: isSpawn,
        isSigil,
        isBoss,
        doors: { N: false, S: false, E: false, W: false },
        entity: null
      };

      if (roomType === 'forage') {
        room.entity = { id: 'ent_forage', type: 'forage', name: 'Lush Berry Bush', icon: '🌿' };
      } else if (roomType === 'mine') {
        room.entity = { id: 'ent_mine', type: 'mine', name: 'Prismatic Geode', icon: '💎' };
      } else if (roomType === 'shrine') {
        room.entity = isSigil
          ? { id: 'ent_sigil', type: 'shrine', name: 'Warden Sigil Vault', icon: '🏛️', isSigil: true }
          : { id: 'ent_shrine', type: 'shrine', name: 'Ancient Monolith', icon: '🏛️' };
        if (isSigil) room.name = 'Warden Sigil Vault';
      } else if (roomType === 'chest') {
        room.entity = { id: 'ent_chest', type: 'chest', name: 'Gilded Lockbox', icon: '🎁' };
      } else if (roomType === 'campfire') {
        room.entity = { id: 'ent_camp', type: 'campfire', name: 'Roaring Hearth', icon: '⛺' };
      } else if (roomType === 'fountain') {
        room.entity = { id: 'ent_fount', type: 'fountain', name: 'Celestial Spring', icon: '⛲' };
      } else if (roomType === 'mystery') {
        room.entity = { id: 'ent_rift', type: 'mystery', name: 'Spacetime Rift', icon: '🌀' };
      } else if (roomType === 'trap') {
        room.entity = { id: 'ent_trap', type: 'trap', name: 'Rune Pressure Plate', icon: '⚠️' };
        room.name = 'Trapped Hall';
      } else if (roomType === 'elite') {
        const pool = this.zone.wildEncounters || ['pyrodrake'];
        const rivalSpecies = pool[Math.floor(Math.random() * pool.length)];
        room.entity = {
          id: 'ent_elite',
          type: 'battle',
          speciesKey: rivalSpecies,
          isElite: true,
          isBoss: false,
          name: 'Elite Beast',
          icon: '💀'
        };
        room.name = 'Elite Arena';
      } else if (roomType === 'battle') {
        const pool = this.zone.wildEncounters || ['pyrodrake'];
        const rivalSpecies = pool[Math.floor(Math.random() * pool.length)];
        room.entity = {
          id: 'ent_monster',
          type: 'battle',
          speciesKey: rivalSpecies,
          isBoss: false,
          name: 'Territorial Beast',
          icon: '⚔️'
        };
      } else if (roomType === 'boss') {
        room.entity = {
          id: 'ent_boss',
          type: 'boss',
          speciesKey: this.zone.bossId || 'ignisrex',
          isBoss: true,
          isFloorWarden: !this.isFinalFloor,
          name: this.isFinalFloor ? `${this.zone.name} Guardian` : 'Floor Warden',
          icon: '👑'
        };
        room.locked = true;
        room.name = this.isFinalFloor ? 'Guardian Lair' : 'Warden Gate';
      }

      assigned.push({ room, isSigil, isBoss, isSpawn });
      this.rooms.set(this.getRoomKey(c.x, c.y), room);
    }

    // Guarantee a campfire and a battle room so a floor always has recovery
    // and risk, even if the shuffle skipped them.
    const regular = assigned.filter(a => !a.isSigil && !a.isBoss && !a.isSpawn);
    const hasCamp = regular.some(a => a.room.type === 'campfire');
    const hasBattle = regular.some(a => a.room.type === 'battle');
    if (!hasCamp && regular.length > 0) {
      const target = regular[regular.length - 1].room;
      target.type = 'campfire';
      target.name = 'Warm Campfire';
      target.icon = '⛺';
      target.entity = { id: 'ent_camp', type: 'campfire', name: 'Roaring Hearth', icon: '⛺' };
    }
    if (!hasBattle && regular.length > 1) {
      const target = regular[0].room;
      const pool = this.zone.wildEncounters || ['pyrodrake'];
      target.type = 'battle';
      target.name = 'Combat Arena';
      target.icon = '⚔️';
      target.entity = {
        id: 'ent_monster', type: 'battle',
        speciesKey: pool[Math.floor(Math.random() * pool.length)],
        isBoss: false, name: 'Territorial Beast', icon: '⚔️'
      };
    }

    // 4. Calculate Doors between adjacent rooms
    for (const [key, room] of this.rooms.entries()) {
      room.doors.N = this.rooms.has(this.getRoomKey(room.x, room.y - 1));
      room.doors.S = this.rooms.has(this.getRoomKey(room.x, room.y + 1));
      room.doors.E = this.rooms.has(this.getRoomKey(room.x + 1, room.y));
      room.doors.W = this.rooms.has(this.getRoomKey(room.x - 1, room.y));
    }
  }

  // Move companion in direction 'N', 'S', 'E', 'W'
  move(dir) {
    const current = this.getCurrentRoom();
    if (!current || !current.doors[dir]) {
      this.lastMoveReason = 'wall';
      return false;
    }

    let nx = this.playerX;
    let ny = this.playerY;
    if (dir === 'N') ny -= 1;
    if (dir === 'S') ny += 1;
    if (dir === 'E') nx += 1;
    if (dir === 'W') nx -= 1;

    const nextRoom = this.getRoom(nx, ny);
    if (!nextRoom) {
      this.lastMoveReason = 'wall';
      return false;
    }

    if (nextRoom.isBoss && !this.sigilFound) {
      this.lastMoveReason = 'sealed';
      return false;
    }

    this.playerX = nx;
    this.playerY = ny;
    nextRoom.isExplored = true;
    this.lastMoveReason = nextRoom.isBoss ? 'boss' : 'moved';
    return true;
  }

  getBossRoom() {
    return this.rooms.get(this.bossRoomKey) || null;
  }

  getSigilRoom() {
    return this.rooms.get(this.sigilRoomKey) || null;
  }

  getExploredCount() {
    return [...this.rooms.values()].filter(room => room.isExplored).length;
  }

  getObjective() {
    if (!this.sigilFound) return 'Find the Warden Sigil';
    if (!this.bossDefeated) return 'Defeat the Guardian';
    return 'Descend or Extract';
  }

  // Cardinal direction and Manhattan distance to a target room. Used by the
  // dungeon HUD compass and the warmer/colder movement hint.
  getBearingToRoom(room) {
    if (!room) return null;

    const dx = room.x - this.playerX;
    const dy = room.y - this.playerY;
    const distance = Math.abs(dx) + Math.abs(dy);
    if (distance === 0) {
      return { dx: 0, dy: 0, distance: 0, label: 'HERE', hint: 'The objective is in this room.' };
    }

    const vertical = dy < 0 ? 'N' : dy > 0 ? 'S' : '';
    const horizontal = dx > 0 ? 'E' : dx < 0 ? 'W' : '';
    const label = `${vertical}${horizontal}`;
    return {
      dx,
      dy,
      distance,
      label,
      hint: `${distance} room${distance === 1 ? '' : 's'} ${label}`
    };
  }

  getSigilBearing() {
    return this.getBearingToRoom(this.getSigilRoom());
  }

  getBossBearing() {
    return this.getBearingToRoom(this.getBossRoom());
  }

  // The compass follows the current floor objective: sigil, then guardian,
  // then the descent point when the guardian is defeated.
  getObjectiveBearing() {
    if (!this.sigilFound) return this.getSigilBearing();
    if (!this.bossDefeated) return this.getBossBearing();
    return { dx: 0, dy: 0, distance: 0, label: 'HERE', hint: 'The stairs are in this room.' };
  }

  claimSigil() {
    this.sigilFound = true;
    const boss = this.getBossRoom();
    if (boss) boss.locked = false;
  }

  defeatBoss() {
    this.bossDefeated = true;
    this.stairsOpen = true;
  }
}
