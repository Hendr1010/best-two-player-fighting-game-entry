// Input: keyboard state for both players, mouse clicks for menus,
// and the CPU brain for 1P mode. Edge detection lives here so the
// simulation only ever sees clean per-frame presses.
import { CONTROLS, CPU_LEVELS } from './config.js';

export function emptyInput() {
  return { left: false, right: false, jump: false, crouch: false, jab: false, kick: false, special: false, jumpPressed: false, jabPressed: false, kickPressed: false, specialPressed: false };
}

export function createKeyboard() {
  const held = new Set();
  const pressed = new Set();
  return {
    held,
    pressed,
    onKeyDown(code) {
      if (!held.has(code)) pressed.add(code);
      held.add(code);
    },
    onKeyUp(code) { held.delete(code); },
    endFrame() { pressed.clear(); },
  };
}

export function readPlayerInput(keyboard, which) {
  const map = CONTROLS[which];
  const held = (code) => keyboard.held.has(code);
  const hit = (code) => keyboard.pressed.has(code);
  return {
    left: held(map.left),
    right: held(map.right),
    jump: held(map.jump),
    crouch: held(map.crouch),
    jab: hit(map.jab),
    kick: hit(map.kick),
    special: hit(map.special),
    jumpPressed: hit(map.jump),
    jabPressed: hit(map.jab),
    kickPressed: hit(map.kick),
    specialPressed: hit(map.special),
  };
}

// CPU: reads the world, decides one frame of input. Difficulty sets how
// often it reacts, how aggressive it is and how often it blocks.
export function createCpuBrain(levelIndex) {
  const level = CPU_LEVELS[levelIndex] || CPU_LEVELS[1];
  return { level, thinkTimer: 0, plan: emptyInput(), seedJitter: 0 };
}

export function cpuInput(brain, world, me, foe, rng) {
  brain.thinkTimer -= 1;
  if (brain.thinkTimer > 0) {
    // Held directions persist, but presses are edges: fire them once.
    return { ...brain.plan, jumpPressed: false, jabPressed: false, kickPressed: false, specialPressed: false };
  }
  brain.thinkTimer = brain.level.reaction;
  const plan = emptyInput();
  const gap = Math.abs(me.x - foe.x);
  const foeAttacking = foe.state === 'jab' || foe.state === 'kick' || foe.state === 'special';
  const roll = rng();

  if (foeAttacking && roll < brain.level.blockChance) {
    // Block: hold away from the foe.
    if (me.x < foe.x) plan.left = true; else plan.right = true;
    brain.plan = plan;
    return plan;
  }
  if (me.meter >= 100 && gap > 150 && roll < 0.6) {
    plan.specialPressed = true;
    brain.plan = plan;
    return plan;
  }
  if (gap > 130) {
    if (roll < brain.level.aggression) {
      if (me.x < foe.x) plan.right = true; else plan.left = true;
      if (roll < 0.12) plan.jumpPressed = true;
    } else if (me.meter >= 100 && roll < 0.5) {
      plan.specialPressed = true;
    }
  } else if (gap > 95) {
    if (roll < 0.7) plan.kickPressed = true;
    else if (me.x < foe.x) plan.right = true; else plan.left = true;
  } else {
    if (roll < 0.55) plan.jabPressed = true;
    else if (roll < 0.75) plan.kickPressed = true;
    else if (me.meter >= 100) plan.specialPressed = true;
    else if (roll < 0.85) { if (me.x < foe.x) plan.left = true; else plan.right = true; }
  }
  if (foe.y > 40 && roll < 0.3) plan.jumpPressed = true;
  brain.plan = plan;
  return plan;
}

// Autopilot: both fighters play each other with the CPU brain. Used for
// staged screenshots and for the attract mode behind the title screen.
export function autopilotInput(world, side, rng) {
  const me = side === 1 ? world.p1 : world.p2;
  const foe = side === 1 ? world.p2 : world.p1;
  const brain = world['cpu' + side] || (world['cpu' + side] = createCpuBrain(1));
  return cpuInput(brain, world, me, foe, rng);
}
