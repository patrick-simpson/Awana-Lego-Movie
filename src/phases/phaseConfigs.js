// Per-phase configuration objects controlling physics, visuals, and audio behavior.

export const PHASE_1_CONFIG = {
  restitution: 0.3,
  destructionStyle: 'gentle',
  gravity: { x: 0, y: 1.5 },
  glowIntensity: 0,
  wallsActive: false,
  soundOnTick: false,
};

export const PHASE_2_CONFIG = {
  restitution: 0.7,
  destructionStyle: 'bouncy',
  gravity: { x: 0, y: 1.0 },
  glowIntensity: 0,
  wallsActive: false,
  soundOnTick: 'minute',
};

export const PHASE_3_CONFIG = {
  restitution: 0.95,
  destructionStyle: 'explosive',
  gravity: { x: 0, y: 0.5 },
  glowIntensity: 1.0,
  wallsActive: true,
  soundOnTick: 'second',
};
