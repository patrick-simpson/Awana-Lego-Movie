// Phase time thresholds (in seconds remaining)
export const PHASE_1_START = 30 * 60; // 1800s
export const PHASE_2_START = 10 * 60; // 600s
export const PHASE_3_START = 1 * 60;  // 60s

// Classic building brick color palette
export const BRICK_COLORS = [
  '#E21A22', // Red
  '#0055BF', // Blue
  '#00852B', // Green
  '#FFD700', // Yellow
  '#FF6600', // Orange
  '#FF69B4', // Pink
  '#00BCD4', // Cyan
  '#9C27B0', // Purple
];

// Vibrant-only subset for Phase 3 glow (excludes dark/muted colors)
export const GLOW_COLORS = [
  '#FF3333', // Bright red
  '#3399FF', // Bright blue
  '#33FF66', // Bright green
  '#FFFF33', // Bright yellow
  '#FF6600', // Orange
  '#FF69B4', // Pink
  '#00FFFF', // Cyan
  '#CC33FF', // Purple
];

// Physics collision categories
export const CAT_STATIC = 0x0001;
export const CAT_FALLING = 0x0002;
export const CAT_WALL = 0x0004;

// Physics garbage collection
export const MAX_FALLING_BRICKS = 120;
export const GC_INTERVAL_MS = 200;
export const GC_MARGIN_PX = 200;
export const SLEEP_REMOVAL_AGE_MS = 5000;

// Phase states
export const PHASES = {
  WAITING: 'waiting',
  PHASE_1: 'phase1',
  PHASE_2: 'phase2',
  PHASE_3: 'phase3',
  FINALE: 'finale',
  PLAYING: 'playing',
};

// Background colors
export const PHASE_1_BG = { r: 33, g: 150, b: 243 }; // #2196F3
export const PHASE_2_BG_END = { r: 0, g: 0, b: 0 };  // #000000

// CRT transition timing (seconds)
export const CRT_FLATTEN_END = 0.5;
export const CRT_SMEAR_END = 1.5;
export const CRT_LINE_END = 2.0;
export const CRT_EXPAND_END = 3.0;
export const CRT_REVEAL_END = 3.5;
