// Fighters: state, moves and per-fighter identity for DUEL SENJA.
// Pure data + tiny helpers. No DOM, no canvas, no sound here.
import { FIGHTER_DEFS, MOVE_TABLE, ROUND_TIME } from './config.js';

export function makeFighter(defId, side, x) {
  const def = FIGHTER_DEFS[defId];
  return {
    defId,
    def,
    side, // 1 = left fighter, -1 = right fighter
    x,
    y: 0, // height above the floor; 0 = standing on it
    vx: 0,
    vy: 0,
    facing: side === 1 ? 1 : -1,
    hp: 100,
    meter: 0,
    state: 'idle', // idle | walk | jump | crouch | jab | kick | special | block | hit | ko
    stateFrame: 0,
    attackHasHit: false,
    blocking: false,
    crouching: false,
    onGround: true,
    roundsWon: 0,
    combo: 0,
    comboTimer: 0,
    flash: 0,
  };
}

export function fighterWidth(f) { return f.def.width; }
export function fighterHeight(f) { return f.crouching ? f.def.height * 0.72 : f.def.height; }

export function startMove(f, moveName) {
  if (!canAct(f)) return false;
  f.state = moveName;
  f.stateFrame = 0;
  f.attackHasHit = false;
  f.vx = 0;
  return true;
}

export function canAct(f) {
  return f.state === 'idle' || f.state === 'walk' || f.state === 'crouch' || f.state === 'jump' || f.state === 'block';
}

export function isAttacking(f) {
  return f.state === 'jab' || f.state === 'kick' || f.state === 'special';
}

export function moveTiming(moveName) {
  return MOVE_TABLE[moveName];
}

export function moveDamage(f, moveName) {
  if (moveName === 'jab') return f.def.jabDamage;
  if (moveName === 'kick') return f.def.kickDamage;
  return f.def.specialDamage;
}

export function moveRange(f, moveName) {
  if (moveName === 'jab') return f.def.jabRange;
  if (moveName === 'kick') return f.def.kickRange;
  return 0; // special is a projectile, its range is the whole arena
}

export function applyDamage(target, raw, attacker, meterGain = 9) {
  let dealt = raw;
  if (target.blocking && target.onGround) dealt = Math.max(1, Math.round(raw * 0.2));
  target.hp = Math.max(0, target.hp - dealt);
  target.meter = Math.min(100, target.meter + 8);
  if (attacker) {
    attacker.meter = Math.min(100, attacker.meter + (target.blocking ? 3 : meterGain));
    if (!target.blocking) {
      attacker.combo += 1;
      attacker.comboTimer = 90;
    }
  }
  if (target.hp > 0 && !target.blocking) {
    target.state = 'hit';
    target.stateFrame = 0;
    target.flash = 6;
  }
  return dealt;
}

export function resetFighterForRound(f, x) {
  f.x = x;
  f.y = 0;
  f.vx = 0;
  f.vy = 0;
  f.hp = 100;
  f.meter = f.meter >= 100 ? 50 : f.meter; // keep half a full meter into the next round
  f.state = 'idle';
  f.stateFrame = 0;
  f.blocking = false;
  f.crouching = false;
  f.onGround = true;
  f.combo = 0;
  f.comboTimer = 0;
  f.flash = 0;
}

export function newMatchTimer() { return ROUND_TIME; }
