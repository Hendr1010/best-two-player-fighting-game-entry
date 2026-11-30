// DUEL SENJA — Bara vs Tirta. Shared constants for the whole game.
// One job per file: this file only holds numbers and names, no logic.
export const VIEW_W = 1280;
export const VIEW_H = 720;
export const FLOOR_Y = 612;
export const GRAVITY = 0.85;
export const WALK_SPEED = 4.6;
export const JUMP_VELOCITY = -15.5;
export const ROUND_TIME = 60;
export const ROUNDS_TO_WIN = 2;
export const STEP = 1 / 60;

export const ARENA = {
  left: 90,
  right: 1190,
  sunX: 640,
  sunY: 300,
  sunR: 135,
};

export const FIGHTER_DEFS = {
  bara: {
    id: 'bara',
    name: 'BARA',
    title: 'Ember of the Pier',
    color: '#ff5a1f',
    dark: '#b3270a',
    glow: '#ffb347',
    height: 132,
    width: 52,
    walkSpeed: 3.9,
    jumpVelocity: -14.2,
    jabDamage: 5,
    jabRange: 74,
    kickDamage: 9,
    kickRange: 100,
    specialDamage: 12,
    specialSpeed: 9.5,
    specialColor: '#ff7a2f',
    quip: 'Slow feet. Heavy fire.',
  },
  tirta: {
    id: 'tirta',
    name: 'TIRTA',
    title: 'Tide of the Bay',
    color: '#19b8c9',
    dark: '#0a6d8a',
    glow: '#7fe7f2',
    height: 108,
    width: 46,
    walkSpeed: 5.4,
    jumpVelocity: -17.0,
    jabDamage: 5,
    jabRange: 66,
    kickDamage: 9,
    kickRange: 96,
    specialDamage: 11,
    specialSpeed: 13.5,
    specialColor: '#37d6e8',
    quip: 'Fast hands. Endless tide.',
  },
};

export const MOVE_TABLE = {
  jab:   { startup: 4,  active: 3, recovery: 12, meterGain: 7 },
  kick:  { startup: 8,  active: 4, recovery: 18, meterGain: 10 },
  special: { startup: 12, active: 2, recovery: 20, meterGain: 0 },
};

export const CONTROLS = {
  p1: { left: 'KeyA', right: 'KeyD', jump: 'KeyW', crouch: 'KeyS', jab: 'KeyF', kick: 'KeyG', special: 'KeyH' },
  p2: { left: 'ArrowLeft', right: 'ArrowRight', jump: 'ArrowUp', crouch: 'ArrowDown', jab: 'Comma', kick: 'Period', special: 'Slash' },
};

export const CPU_LEVELS = [
  { name: 'CALM', reaction: 26, aggression: 0.25, blockChance: 0.15 },
  { name: 'BRISK', reaction: 16, aggression: 0.5, blockChance: 0.35 },
  { name: 'STORM', reaction: 9, aggression: 0.75, blockChance: 0.55 },
];
