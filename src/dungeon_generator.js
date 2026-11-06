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

    // 2. Find furthest room from spawn for Boss / Exit
    let maxDist = -1;
    let bossCoord = coords[coords.length - 1];
    for (const c of coords) {
      const dist = Math.abs(c.x - this.spawnX) + Math.abs(c.y - this.spawnY);
      if (dist > maxDist) {
        maxDist = dist;
        bossCoord = c;
      }
    }

    // 3. Assign room types
    const availableTypes = ['forage', 'mine', 'shrine', 'chest', 'campfire', 'fountain', 'mystery', 'battle'];
    const shuffledTypes = [...availableTypes].sort(() => 0.5 - Math.random());
    let typeIdx = 0;

    for (const c of coords) {
      const isSpawn = c.x === this.spawnX && c.y === this.spawnY;
      const isBoss = c.x === bossCoord.x && c.y === bossCoord.y;

      let roomType = 'spawn';
      if (isBoss) {
        roomType = this.isFinalFloor ? 'boss' : 'battle';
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
        isCleared: isSpawn, // Spawn starts cleared
        doors: { N: false, S: false, E: false, W: false },
        entity: null
      };

      // Create interactive challenge entity
      if (roomType === 'forage') {
        room.entity = { id: 'ent_forage', type: 'forage', name: 'Lush Berry Bush', icon: '🌿' };
      } else if (roomType === 'mine') {
        room.entity = { id: 'ent_mine', type: 'mine', name: 'Prismatic Geode', icon: '💎' };
      } else if (roomType === 'shrine') {
        room.entity = { id: 'ent_shrine', type: 'shrine', name: 'Ancient Monolith', icon: '🏛️' };
      } else if (roomType === 'chest') {
        room.entity = { id: 'ent_chest', type: 'chest', name: 'Gilded Lockbox', icon: '🎁' };
      } else if (roomType === 'campfire') {
        room.entity = { id: 'ent_camp', type: 'campfire', name: 'Roaring Hearth', icon: '⛺' };
      } else if (roomType === 'fountain') {
        room.entity = { id: 'ent_fount', type: 'fountain', name: 'Celestial Spring', icon: '⛲' };
      } else if (roomType === 'mystery') {
        room.entity = { id: 'ent_rift', type: 'mystery', name: 'Spacetime Rift', icon: '🌀' };
      } else if (roomType === 'battle' || roomType === 'boss') {
        const isBossEncounter = roomType === 'boss';
        const rivalSpecies = isBossEncounter
          ? (this.zone.bossId || 'ignisrex')
          : (this.zone.wildEncounters ? this.zone.wildEncounters[Math.floor(Math.random() * this.zone.wildEncounters.length)] : 'pyrodrake');
        room.entity = {
          id: 'ent_monster',
          type: roomType,
          speciesKey: rivalSpecies,
          isBoss: isBossEncounter,
          name: isBossEncounter ? `${this.zone.name} Guardian` : 'Territorial Beast',
          icon: isBossEncounter ? '👑' : '⚔️'
        };
      }

      this.rooms.set(this.getRoomKey(c.x, c.y), room);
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
    if (!current || !current.doors[dir]) return false;

    let nx = this.playerX;
    let ny = this.playerY;

    if (dir === 'N') ny -= 1;
    if (dir === 'S') ny += 1;
    if (dir === 'E') nx += 1;
    if (dir === 'W') nx -= 1;

    const nextRoom = this.getRoom(nx, ny);
    if (!nextRoom) return false;

    this.playerX = nx;
    this.playerY = ny;
    nextRoom.isExplored = true;
    return true;
  }
}
