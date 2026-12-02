export const BOARD_SIZE = 8;

export type GemType = 'ruby' | 'sapphire' | 'emerald' | 'topaz' | 'amethyst' | 'pearl';

export const ALL_GEM_TYPES: readonly GemType[] = [
  'ruby',
  'sapphire',
  'emerald',
  'topaz',
  'amethyst',
  'pearl',
] as const;

export type SpecialType = 'none' | 'line-h' | 'line-v' | 'bomb' | 'prism';

export interface CellCoord {
  row: number;
  col: number;
}

export interface Tile {
  id: number;
  gem: GemType;
  special: SpecialType;
  /** Number of rows this tile dropped in the latest cascade step (for fall animation). */
  dropRows: number;
  /** Whether this tile was freshly spawned from above the board. */
  isNew: boolean;
}

export interface BoardCell {
  tile: Tile | null;
  /** 0 = normal well, 1 = frosted stone well that cracks when matched on. */
  frost: number;
}

export type BoardGrid = BoardCell[][];

export type GameState = 'TITLE_MENU' | 'PLAYING' | 'PAUSED' | 'ROUND_SUMMARY' | 'GAME_OVER';

export type GameMode = 'campaign' | 'blitz' | 'zen';

export type AppView = 'game' | 'stages' | 'studio' | 'rules';

export type ImageSizeOption = '1K' | '2K' | '4K';

export type ImageAspectOption = '16:9' | '1:1' | '4:3';

export type ImageTargetRole = 'backdrop' | 'emblem' | 'print';

export interface StageObjective {
  kind: 'gem' | 'frost';
  gem?: GemType;
  target: number;
}

export interface StageDefinition {
  id: number;
  name: string;
  subtitle: string;
  moves: number;
  targetScore: number;
  objectives: StageObjective[];
  /** List of [row, col] coordinates that start with a frosted inlay. */
  frostCoords: Array<[number, number]>;
}

export interface MatchGroup {
  coords: CellCoord[];
  gem: GemType;
  hasHorizontal: boolean;
  hasVertical: boolean;
  maxRun: number;
}

export interface ClearedTileBurst {
  row: number;
  col: number;
  gem: GemType;
  special: SpecialType;
}

export interface ResolutionOutcome {
  clearedCoords: CellCoord[];
  bursts: ClearedTileBurst[];
  spawnedSpecials: Array<{ coord: CellCoord; gem: GemType; special: SpecialType }>;
  gemCounts: Record<GemType, number>;
  frostCleared: number;
  pointsEarned: number;
  comboLabel?: string;
}

export interface FloatingCallout {
  id: number;
  row: number;
  col: number;
  text: string;
  subtext?: string;
  accent?: boolean;
}

export interface StudioArtwork {
  id: string;
  title: string;
  prompt: string;
  imageUrl: string;
  imageSize: ImageSizeOption | 'Preset';
  aspectRatio: ImageAspectOption;
  role: ImageTargetRole;
  createdAt: number;
  isPreset?: boolean;
}

export interface GemMeta {
  id: GemType;
  name: string;
  shapeLabel: string;
  colorHex: string;
  highlightHex: string;
  deepHex: string;
}

export const GEM_METADATA: Record<GemType, GemMeta> = {
  ruby: {
    id: 'ruby',
    name: 'Ruby',
    shapeLabel: 'Octagon',
    colorHex: '#E11D48',
    highlightHex: '#FDA4AF',
    deepHex: '#881337',
  },
  sapphire: {
    id: 'sapphire',
    name: 'Sapphire',
    shapeLabel: 'Teardrop',
    colorHex: '#2563EB',
    highlightHex: '#93C5FD',
    deepHex: '#1E3A8A',
  },
  emerald: {
    id: 'emerald',
    name: 'Emerald',
    shapeLabel: 'Hexagon',
    colorHex: '#059669',
    highlightHex: '#6EE7B7',
    deepHex: '#064E3B',
  },
  topaz: {
    id: 'topaz',
    name: 'Topaz',
    shapeLabel: 'Diamond',
    colorHex: '#D97706',
    highlightHex: '#FDE68A',
    deepHex: '#78350F',
  },
  amethyst: {
    id: 'amethyst',
    name: 'Amethyst',
    shapeLabel: 'Trillion',
    colorHex: '#7C3AED',
    highlightHex: '#DDD6FE',
    deepHex: '#4C1D95',
  },
  pearl: {
    id: 'pearl',
    name: 'Moonstone',
    shapeLabel: 'Cabochon',
    colorHex: '#CBD5E1',
    highlightHex: '#FFFFFF',
    deepHex: '#64748B',
  },
};
