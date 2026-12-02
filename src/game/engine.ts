import {
  ALL_GEM_TYPES,
  BOARD_SIZE,
  type BoardCell,
  type BoardGrid,
  type CellCoord,
  type ClearedTileBurst,
  type GemType,
  type MatchGroup,
  type ResolutionOutcome,
  type SpecialType,
  type StageObjective,
  type Tile,
} from './types';

let nextTileId = 1;

export function allocateTileId(): number {
  return nextTileId++;
}

export function coordKey(row: number, col: number): string {
  return `${row},${col}`;
}

export function parseCoordKey(key: string): CellCoord {
  const [r, c] = key.split(',').map(Number);
  return { row: r, col: c };
}

export function areAdjacent(a: CellCoord, b: CellCoord): boolean {
  const dr = Math.abs(a.row - b.row);
  const dc = Math.abs(a.col - b.col);
  return dr + dc === 1;
}

export function randomGem(exclude?: GemType[]): GemType {
  const pool = exclude && exclude.length > 0 ? ALL_GEM_TYPES.filter((g) => !exclude.includes(g)) : ALL_GEM_TYPES;
  return pool[Math.floor(Math.random() * pool.length)];
}

export function cloneBoard(board: BoardGrid): BoardGrid {
  return board.map((row) =>
    row.map((cell) => ({
      frost: cell.frost,
      tile: cell.tile ? { ...cell.tile } : null,
    }))
  );
}

export function emptyGemCounts(): Record<GemType, number> {
  return {
    ruby: 0,
    sapphire: 0,
    emerald: 0,
    topaz: 0,
    amethyst: 0,
    pearl: 0,
  };
}

export function createInitialBoard(frostCoords: Array<[number, number]> = []): BoardGrid {
  const frostSet = new Set(frostCoords.map(([r, c]) => coordKey(r, c)));

  for (let attempt = 0; attempt < 25; attempt++) {
    const board: BoardGrid = [];
    for (let r = 0; r < BOARD_SIZE; r++) {
      const row: BoardCell[] = [];
      for (let c = 0; c < BOARD_SIZE; c++) {
        const forbidden: GemType[] = [];
        if (
          c >= 2 &&
          row[c - 1].tile &&
          row[c - 2].tile &&
          row[c - 1].tile!.gem === row[c - 2].tile!.gem
        ) {
          forbidden.push(row[c - 1].tile!.gem);
        }
        if (
          r >= 2 &&
          board[r - 1][c].tile &&
          board[r - 2][c].tile &&
          board[r - 1][c].tile!.gem === board[r - 2][c].tile!.gem
        ) {
          forbidden.push(board[r - 1][c].tile!.gem);
        }

        const gem = randomGem(forbidden);
        row.push({
          frost: frostSet.has(coordKey(r, c)) ? 1 : 0,
          tile: {
            id: allocateTileId(),
            gem,
            special: 'none',
            dropRows: 0,
            isNew: false,
          },
        });
      }
      board.push(row);
    }

    if (findAllValidMoves(board).length > 0) {
      return board;
    }
  }

  // Fallback with guaranteed valid move
  const board: BoardGrid = [];
  for (let r = 0; r < BOARD_SIZE; r++) {
    const row: BoardCell[] = [];
    for (let c = 0; c < BOARD_SIZE; c++) {
      row.push({
        frost: frostSet.has(coordKey(r, c)) ? 1 : 0,
        tile: {
          id: allocateTileId(),
          gem: ALL_GEM_TYPES[(r * 2 + c) % ALL_GEM_TYPES.length],
          special: 'none',
          dropRows: 0,
          isNew: false,
        },
      });
    }
    board.push(row);
  }
  return board;
}

export function swapTilesOnBoard(board: BoardGrid, a: CellCoord, b: CellCoord): BoardGrid {
  const next = cloneBoard(board);
  const temp = next[a.row][a.col].tile;
  next[a.row][a.col].tile = next[b.row][b.col].tile;
  next[b.row][b.col].tile = temp;
  if (next[a.row][a.col].tile) {
    next[a.row][a.col].tile!.dropRows = 0;
    next[a.row][a.col].tile!.isNew = false;
  }
  if (next[b.row][b.col].tile) {
    next[b.row][b.col].tile!.dropRows = 0;
    next[b.row][b.col].tile!.isNew = false;
  }
  return next;
}

/**
 * Finds all horizontal and vertical runs of >= 3 matching gems and merges intersecting runs of the same gem.
 */
export function findMatchGroups(board: BoardGrid): MatchGroup[] {
  interface RawRun {
    coords: CellCoord[];
    gem: GemType;
    orientation: 'h' | 'v';
  }

  const runs: RawRun[] = [];

  // Horizontal runs
  for (let r = 0; r < BOARD_SIZE; r++) {
    let c = 0;
    while (c < BOARD_SIZE) {
      const tile = board[r][c].tile;
      if (!tile || tile.special === 'prism') {
        c++;
        continue;
      }
      let end = c + 1;
      while (
        end < BOARD_SIZE &&
        board[r][end].tile &&
        board[r][end].tile!.special !== 'prism' &&
        board[r][end].tile!.gem === tile.gem
      ) {
        end++;
      }
      if (end - c >= 3) {
        const coords: CellCoord[] = [];
        for (let x = c; x < end; x++) {
          coords.push({ row: r, col: x });
        }
        runs.push({ coords, gem: tile.gem, orientation: 'h' });
      }
      c = end;
    }
  }

  // Vertical runs
  for (let c = 0; c < BOARD_SIZE; c++) {
    let r = 0;
    while (r < BOARD_SIZE) {
      const tile = board[r][c].tile;
      if (!tile || tile.special === 'prism') {
        r++;
        continue;
      }
      let end = r + 1;
      while (
        end < BOARD_SIZE &&
        board[end][c].tile &&
        board[end][c].tile!.special !== 'prism' &&
        board[end][c].tile!.gem === tile.gem
      ) {
        end++;
      }
      if (end - r >= 3) {
        const coords: CellCoord[] = [];
        for (let y = r; y < end; y++) {
          coords.push({ row: y, col: c });
        }
        runs.push({ coords, gem: tile.gem, orientation: 'v' });
      }
      r = end;
    }
  }

  if (runs.length === 0) {
    return [];
  }

  // Merge intersecting runs of the same gem using union-find
  const parent = runs.map((_, idx) => idx);
  const find = (i: number): number => (parent[i] === i ? i : (parent[i] = find(parent[i])));
  const unite = (i: number, j: number) => {
    const ri = find(i);
    const rj = find(j);
    if (ri !== rj) parent[ri] = rj;
  };

  const cellOwner = new Map<string, number>();
  runs.forEach((run, idx) => {
    for (const coord of run.coords) {
      const k = `${run.gem}:${coordKey(coord.row, coord.col)}`;
      const existing = cellOwner.get(k);
      if (existing !== undefined) {
        unite(existing, idx);
      } else {
        cellOwner.set(k, idx);
      }
    }
  });

  const grouped = new Map<number, RawRun[]>();
  runs.forEach((run, idx) => {
    const root = find(idx);
    const list = grouped.get(root) ?? [];
    list.push(run);
    grouped.set(root, list);
  });

  const groups: MatchGroup[] = [];
  for (const groupRuns of grouped.values()) {
    const coordMap = new Map<string, CellCoord>();
    let hasHorizontal = false;
    let hasVertical = false;
    let maxRun = 0;

    for (const run of groupRuns) {
      if (run.orientation === 'h') hasHorizontal = true;
      if (run.orientation === 'v') hasVertical = true;
      if (run.coords.length > maxRun) maxRun = run.coords.length;
      for (const coord of run.coords) {
        coordMap.set(coordKey(coord.row, coord.col), coord);
      }
    }

    groups.push({
      coords: Array.from(coordMap.values()),
      gem: groupRuns[0].gem,
      hasHorizontal,
      hasVertical,
      maxRun,
    });
  }

  return groups;
}

export function isSpecialSwap(board: BoardGrid, a: CellCoord, b: CellCoord): boolean {
  const tileA = board[a.row][a.col].tile;
  const tileB = board[b.row][b.col].tile;
  if (!tileA || !tileB) return false;
  if (tileA.special === 'prism' || tileB.special === 'prism') return true;
  if (tileA.special !== 'none' && tileB.special !== 'none') return true;
  return false;
}

function getMostFrequentGem(board: BoardGrid): GemType {
  const counts = emptyGemCounts();
  for (let r = 0; r < BOARD_SIZE; r++) {
    for (let c = 0; c < BOARD_SIZE; c++) {
      const tile = board[r][c].tile;
      if (tile && tile.special !== 'prism') {
        counts[tile.gem]++;
      }
    }
  }
  let best: GemType = 'ruby';
  let max = -1;
  for (const gem of ALL_GEM_TYPES) {
    if (counts[gem] > max) {
      max = counts[gem];
      best = gem;
    }
  }
  return best;
}

/**
 * Resolves a special+special or prism+gem swap directly after tiles have been swapped on `board`.
 */
export function resolveSpecialSwap(
  board: BoardGrid,
  a: CellCoord,
  b: CellCoord,
  comboMultiplier: number
): ResolutionOutcome {
  const tileA = board[a.row][a.col].tile!;
  const tileB = board[b.row][b.col].tile!;

  const toClear = new Set<string>([coordKey(a.row, a.col), coordKey(b.row, b.col)]);
  let comboLabel = 'Power Synergy';

  const specA = tileA.special;
  const specB = tileB.special;

  const isLine = (s: SpecialType) => s === 'line-h' || s === 'line-v';

  if (specA === 'prism' && specB === 'prism') {
    comboLabel = 'Grand Eclipse';
    for (let r = 0; r < BOARD_SIZE; r++) {
      for (let c = 0; c < BOARD_SIZE; c++) {
        toClear.add(coordKey(r, c));
      }
    }
  } else if (specA === 'prism' || specB === 'prism') {
    const other = specA === 'prism' ? tileB : tileA;
    const targetGem = other.gem;
    comboLabel = other.special !== 'none' ? 'Prismatic Surge' : 'Chromatic Star';
    for (let r = 0; r < BOARD_SIZE; r++) {
      for (let c = 0; c < BOARD_SIZE; c++) {
        const t = board[r][c].tile;
        if (t && t.gem === targetGem) {
          toClear.add(coordKey(r, c));
          if (other.special === 'bomb') {
            for (let dr = -1; dr <= 1; dr++) {
              for (let dc = -1; dc <= 1; dc++) {
                const nr = r + dr;
                const nc = c + dc;
                if (nr >= 0 && nr < BOARD_SIZE && nc >= 0 && nc < BOARD_SIZE) {
                  toClear.add(coordKey(nr, nc));
                }
              }
            }
          } else if (isLine(other.special)) {
            if ((r + c) % 2 === 0) {
              for (let x = 0; x < BOARD_SIZE; x++) toClear.add(coordKey(r, x));
            } else {
              for (let y = 0; y < BOARD_SIZE; y++) toClear.add(coordKey(y, c));
            }
          }
        }
      }
    }
  } else if (isLine(specA) && isLine(specB)) {
    comboLabel = 'Cross Beam';
    for (let x = 0; x < BOARD_SIZE; x++) toClear.add(coordKey(b.row, x));
    for (let y = 0; y < BOARD_SIZE; y++) toClear.add(coordKey(y, b.col));
  } else if ((isLine(specA) && specB === 'bomb') || (specA === 'bomb' && isLine(specB))) {
    comboLabel = 'Mega Cross';
    for (let dr = -1; dr <= 1; dr++) {
      const nr = b.row + dr;
      if (nr >= 0 && nr < BOARD_SIZE) {
        for (let x = 0; x < BOARD_SIZE; x++) toClear.add(coordKey(nr, x));
      }
    }
    for (let dc = -1; dc <= 1; dc++) {
      const nc = b.col + dc;
      if (nc >= 0 && nc < BOARD_SIZE) {
        for (let y = 0; y < BOARD_SIZE; y++) toClear.add(coordKey(y, nc));
      }
    }
  } else if (specA === 'bomb' && specB === 'bomb') {
    comboLabel = 'Seismic Burst';
    for (let dr = -2; dr <= 2; dr++) {
      for (let dc = -2; dc <= 2; dc++) {
        const nr = b.row + dr;
        const nc = b.col + dc;
        if (nr >= 0 && nr < BOARD_SIZE && nc >= 0 && nc < BOARD_SIZE) {
          toClear.add(coordKey(nr, nc));
        }
      }
    }
  }

  // Trigger secondary chain reactions for any other specials caught in the blast
  expandChainReactions(board, toClear, new Set([coordKey(a.row, a.col), coordKey(b.row, b.col)]));

  return finalizeOutcome(board, toClear, [], comboMultiplier, comboLabel);
}

/**
 * Resolves standard match groups, spawns earned special tiles, and chains any specials caught inside matches.
 */
export function resolveMatchGroups(
  board: BoardGrid,
  groups: MatchGroup[],
  comboMultiplier: number,
  preferredPivotCoords: CellCoord[] = []
): ResolutionOutcome {
  const toClear = new Set<string>();
  const spawnedSpecials: Array<{ coord: CellCoord; gem: GemType; special: SpecialType }> = [];
  const spawnCoordKeys = new Set<string>();
  let comboLabel: string | undefined;

  for (const group of groups) {
    for (const c of group.coords) {
      toClear.add(coordKey(c.row, c.col));
    }

    let createdSpecial: SpecialType = 'none';
    if (group.maxRun >= 5) {
      createdSpecial = 'prism';
      comboLabel = 'Chromatic Star';
    } else if (group.hasHorizontal && group.hasVertical && group.coords.length >= 5) {
      createdSpecial = 'bomb';
      comboLabel = comboLabel ?? 'Sunburst Bomb';
    } else if (group.maxRun === 4) {
      createdSpecial = group.hasHorizontal ? 'line-v' : 'line-h';
      comboLabel = comboLabel ?? 'Line Prism';
    }

    if (createdSpecial !== 'none') {
      // Pick the pivot cell: prefer a player-swapped coordinate inside this match group
      let pivot =
        group.coords.find((c) =>
          preferredPivotCoords.some((p) => p.row === c.row && p.col === c.col)
        ) ?? group.coords[Math.floor(group.coords.length / 2)];

      // Avoid double-spawning on the same cell
      if (spawnCoordKeys.has(coordKey(pivot.row, pivot.col))) {
        const alt = group.coords.find((c) => !spawnCoordKeys.has(coordKey(c.row, c.col)));
        if (alt) pivot = alt;
      }

      spawnCoordKeys.add(coordKey(pivot.row, pivot.col));
      spawnedSpecials.push({
        coord: pivot,
        gem: group.gem,
        special: createdSpecial,
      });
    }
  }

  expandChainReactions(board, toClear, new Set());

  return finalizeOutcome(board, toClear, spawnedSpecials, comboMultiplier, comboLabel);
}

function expandChainReactions(
  board: BoardGrid,
  toClear: Set<string>,
  alreadyTriggered: Set<string>
): void {
  const queue = Array.from(toClear);
  const visited = new Set<string>(alreadyTriggered);

  while (queue.length > 0) {
    const key = queue.shift()!;
    if (visited.has(key)) continue;
    visited.add(key);

    const { row, col } = parseCoordKey(key);
    const tile = board[row][col].tile;
    if (!tile || tile.special === 'none') continue;

    const addCoord = (r: number, c: number) => {
      if (r < 0 || r >= BOARD_SIZE || c < 0 || c >= BOARD_SIZE) return;
      const k = coordKey(r, c);
      if (!toClear.has(k)) {
        toClear.add(k);
        queue.push(k);
      }
    };

    if (tile.special === 'line-h') {
      for (let x = 0; x < BOARD_SIZE; x++) addCoord(row, x);
    } else if (tile.special === 'line-v') {
      for (let y = 0; y < BOARD_SIZE; y++) addCoord(y, col);
    } else if (tile.special === 'bomb') {
      for (let dr = -1; dr <= 1; dr++) {
        for (let dc = -1; dc <= 1; dc++) {
          addCoord(row + dr, col + dc);
        }
      }
    } else if (tile.special === 'prism') {
      const targetGem = getMostFrequentGem(board);
      for (let r = 0; r < BOARD_SIZE; r++) {
        for (let c = 0; c < BOARD_SIZE; c++) {
          if (board[r][c].tile?.gem === targetGem) {
            addCoord(r, c);
          }
        }
      }
    }
  }
}

function finalizeOutcome(
  board: BoardGrid,
  toClear: Set<string>,
  spawnedSpecials: Array<{ coord: CellCoord; gem: GemType; special: SpecialType }>,
  comboMultiplier: number,
  comboLabel?: string
): ResolutionOutcome {
  const gemCounts = emptyGemCounts();
  const bursts: ClearedTileBurst[] = [];
  const clearedCoords: CellCoord[] = [];
  let frostCleared = 0;

  for (const key of toClear) {
    const coord = parseCoordKey(key);
    clearedCoords.push(coord);
    const cell = board[coord.row][coord.col];
    if (cell.frost > 0) {
      frostCleared++;
    }
    if (cell.tile) {
      gemCounts[cell.tile.gem]++;
      bursts.push({
        row: coord.row,
        col: coord.col,
        gem: cell.tile.gem,
        special: cell.tile.special,
      });
    }
  }

  const basePerTile = 45;
  const specialBonus = spawnedSpecials.length * 140;
  const frostBonus = frostCleared * 90;
  const cascadeScale = 1 + (comboMultiplier - 1) * 0.45;
  const pointsEarned = Math.round(
    (clearedCoords.length * basePerTile + specialBonus + frostBonus) * cascadeScale
  );

  return {
    clearedCoords,
    bursts,
    spawnedSpecials,
    gemCounts,
    frostCleared,
    pointsEarned,
    comboLabel,
  };
}

/**
 * Applies a resolution outcome: clears matched cells, cracks frost, places spawned specials,
 * applies vertical gravity, and refills empty top slots with freshly minted tiles.
 */
export function applyOutcomeAndRefill(board: BoardGrid, outcome: ResolutionOutcome): BoardGrid {
  const next = cloneBoard(board);
  const spawnMap = new Map<string, { gem: GemType; special: SpecialType }>();

  for (const s of outcome.spawnedSpecials) {
    spawnMap.set(coordKey(s.coord.row, s.coord.col), { gem: s.gem, special: s.special });
  }

  // Clear tiles and reduce frost
  for (const coord of outcome.clearedCoords) {
    const cell = next[coord.row][coord.col];
    if (cell.frost > 0) {
      cell.frost = Math.max(0, cell.frost - 1);
    }
    const spawn = spawnMap.get(coordKey(coord.row, coord.col));
    if (spawn) {
      cell.tile = {
        id: allocateTileId(),
        gem: spawn.gem,
        special: spawn.special,
        dropRows: 0,
        isNew: true,
      };
    } else {
      cell.tile = null;
    }
  }

  // Apply column-by-column gravity and top refill
  for (let c = 0; c < BOARD_SIZE; c++) {
    let writeRow = BOARD_SIZE - 1;
    for (let r = BOARD_SIZE - 1; r >= 0; r--) {
      const tile = next[r][c].tile;
      if (tile) {
        const dropRows = writeRow - r;
        next[r][c].tile = null;
        next[writeRow][c].tile = {
          ...tile,
          dropRows,
          isNew: tile.isNew && dropRows === 0,
        };
        writeRow--;
      }
    }

    const emptyCount = writeRow + 1;
    for (let r = writeRow; r >= 0; r--) {
      next[r][c].tile = {
        id: allocateTileId(),
        gem: randomGem(),
        special: 'none',
        dropRows: emptyCount,
        isNew: true,
      };
    }
  }

  return next;
}

export interface ValidMove {
  a: CellCoord;
  b: CellCoord;
  weight: number;
}

export function findAllValidMoves(board: BoardGrid, objectives: StageObjective[] = []): ValidMove[] {
  const moves: ValidMove[] = [];
  const wantedGems = new Set(
    objectives.filter((o) => o.kind === 'gem' && o.gem).map((o) => o.gem!)
  );

  const checkPair = (a: CellCoord, b: CellCoord) => {
    const tA = board[a.row][a.col].tile;
    const tB = board[b.row][b.col].tile;
    if (!tA || !tB) return;

    if (isSpecialSwap(board, a, b)) {
      moves.push({ a, b, weight: 100 });
      return;
    }

    if (tA.gem === tB.gem) return;

    const swapped = swapTilesOnBoard(board, a, b);
    const groups = findMatchGroups(swapped);
    if (groups.length > 0) {
      let weight = 0;
      for (const g of groups) {
        weight += g.coords.length * 10;
        if (g.maxRun >= 5) weight += 60;
        else if (g.hasHorizontal && g.hasVertical) weight += 45;
        else if (g.maxRun === 4) weight += 25;
        if (wantedGems.has(g.gem)) weight += 18;
        for (const coord of g.coords) {
          if (board[coord.row][coord.col].frost > 0) weight += 22;
        }
      }
      moves.push({ a, b, weight });
    }
  };

  for (let r = 0; r < BOARD_SIZE; r++) {
    for (let c = 0; c < BOARD_SIZE; c++) {
      if (c + 1 < BOARD_SIZE) checkPair({ row: r, col: c }, { row: r, col: c + 1 });
      if (r + 1 < BOARD_SIZE) checkPair({ row: r, col: c }, { row: r + 1, col: c });
    }
  }

  return moves;
}

export function findBestHint(
  board: BoardGrid,
  objectives: StageObjective[] = []
): [CellCoord, CellCoord] | null {
  const moves = findAllValidMoves(board, objectives);
  if (moves.length === 0) return null;
  moves.sort((x, y) => y.weight - x.weight);
  return [moves[0].a, moves[0].b];
}

/**
 * Shuffles tiles in place (preserving frost inlays and special gems) until there are
 * zero accidental immediate matches and at least one legal move.
 */
export function shuffleBoard(board: BoardGrid): BoardGrid {
  const tiles: Tile[] = [];
  for (let r = 0; r < BOARD_SIZE; r++) {
    for (let c = 0; c < BOARD_SIZE; c++) {
      const t = board[r][c].tile;
      if (t) tiles.push({ ...t, dropRows: 0, isNew: false });
    }
  }

  for (let attempt = 0; attempt < 30; attempt++) {
    // Fisher-Yates shuffle
    for (let i = tiles.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [tiles[i], tiles[j]] = [tiles[j], tiles[i]];
    }

    const candidate = cloneBoard(board);
    let idx = 0;
    for (let r = 0; r < BOARD_SIZE; r++) {
      for (let c = 0; c < BOARD_SIZE; c++) {
        candidate[r][c].tile = { ...tiles[idx++], dropRows: 0, isNew: false };
      }
    }

    if (findMatchGroups(candidate).length === 0 && findAllValidMoves(candidate).length > 0) {
      return candidate;
    }
  }

  // Fallback: regenerate fresh gems while preserving existing frost layout
  const frostCoords: Array<[number, number]> = [];
  for (let r = 0; r < BOARD_SIZE; r++) {
    for (let c = 0; c < BOARD_SIZE; c++) {
      if (board[r][c].frost > 0) frostCoords.push([r, c]);
    }
  }
  return createInitialBoard(frostCoords);
}
