// Pure gating logic for the dungeon touch controls.
// Kept separate from the DOM module so it can be unit-tested in Node.
// Pure state gate, exported for tests.
export function computeTouchState(expedition, screenMode, modalOpen = false) {
  const map = expedition?.dungeonMap;
  const inDungeon = Boolean(screenMode === 'expedition' && expedition?.inDungeonRun && map);
  const busy = Boolean(
    expedition?.activeEncounter ||
    expedition?.activePuzzle ||
    expedition?.timingMinigame ||
    expedition?.nodeResult
  );
  const room = inDungeon ? map.getCurrentRoom() : null;
  return {
    visible: Boolean(inDungeon && !busy && !modalOpen),
    canInteract: Boolean(room && !room.isCleared && room.entity),
    canDescend: Boolean(room?.isBoss && map?.bossDefeated),
    canExtract: Boolean(map?.bossDefeated)
  };
}
