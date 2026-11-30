// World: the deterministic fight simulation for DUEL SENJA.
// Fixed 60 Hz steps, seeded RNG, no DOM and no canvas. The same inputs
// always produce the same world, so replays and screenshots are stable.
import { ARENA, FLOOR_Y, GRAVITY, ROUND_TIME, ROUNDS_TO_WIN, STEP } from './config.js';
import { makeFighter, startMove, canAct, isAttacking, moveTiming, moveDamage, moveRange, applyDamage, resetFighterForRound } from './fighters.js';

export function mulberry32(seed) {
  let a = seed >>> 0;
  return function () {
    a |= 0; a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function createMatch({ mode = 'versus', cpuLevel = 1, p1def = 'bara', p2def = 'tirta', seed = 1 } = {}) {
  const rng = mulberry32(seed);
  const world = {
    mode,
    cpuLevel,
    seed,
    rng,
    p1: makeFighter(p1def, 1, 380),
    p2: makeFighter(p2def, -1, 900),
    projectiles: [],
    pendingHits: [],
    sparks: [],
    damageNumbers: [],
    phase: 'intro', // intro | fight | roundEnd | matchEnd
    phaseFrame: 0,
    round: 1,
    timer: ROUND_TIME,
    timerAcc: 0,
    hitStop: 0,
    shake: 0,
    winner: null,
    roundWinner: null,
    events: [],
    frame: 0,
  };
  return world;
}

function pushEvent(world, type, data = {}) {
  world.events.push({ type, frame: world.frame, ...data });
}

function fighterPair(world) { return [world.p1, world.p2]; }

function faceEachOther(a, b) {
  a.facing = a.x < b.x ? 1 : -1;
  b.facing = b.x < a.x ? 1 : -1;
}

function attackActiveFrame(f) {
  const t = moveTiming(f.state);
  return f.stateFrame >= t.startup && f.stateFrame < t.startup + t.active;
}

function attackFinished(f) {
  const t = moveTiming(f.state);
  return f.stateFrame >= t.startup + t.active + t.recovery;
}

function registerMeleeHit(world, attacker, defender) {
  if (attacker.attackHasHit) return;
  if (!attackActiveFrame(attacker)) return;
  const range = moveRange(attacker, attacker.state);
  const toward = attacker.facing === 1 ? defender.x - attacker.x : attacker.x - defender.x;
  const centreDist = Math.abs(defender.x - attacker.x);
  const verticalOk = Math.abs(attacker.y - defender.y) < 70;
  if (toward < -10 || centreDist > range + defender.def.width / 2 + 6 || !verticalOk) return;
  attacker.attackHasHit = true;
  world.pendingHits.push({ attacker, defender, move: attacker.state, damage: moveDamage(attacker, attacker.state), meterGain: moveTiming(attacker.state).meterGain });
}

function applyPendingHit(world, hit) {
  const { attacker, defender } = hit;
  const dealt = applyDamage(defender, hit.damage, attacker, hit.meterGain);
  // Knockback breaks jab-locks: the defender is pushed away, more when the hit lands clean.
  defender.x += attacker.facing * (defender.blocking ? 5 : 16);
  defender.x = Math.max(ARENA.left, Math.min(ARENA.right, defender.x));
  const sparkX = defender.x - defender.facing * 20;
  const sparkY = FLOOR_Y - 70 - defender.y;
  world.sparks.push({ x: sparkX, y: sparkY, life: 10, blocked: defender.blocking });
  world.damageNumbers.push({ x: sparkX, y: sparkY - 26, text: String(dealt), life: 34, blocked: defender.blocking });
  world.hitStop = Math.max(world.hitStop, defender.blocking ? 3 : 6);
  world.shake = Math.max(world.shake, defender.blocking ? 4 : 8);
  pushEvent(world, defender.blocking ? 'block' : 'hit', { damage: dealt, side: defender.side });
}

function fireSpecial(world, f) {
  if (f.meter < 100) return false;
  f.meter = 0;
  world.projectiles.push({
    x: f.x + f.facing * (f.def.width / 2 + 14),
    y: FLOOR_Y - 78 - f.y,
    vx: f.facing * f.def.specialSpeed,
    owner: f.side,
    color: f.def.specialColor,
    damage: f.def.specialDamage,
    life: 240,
  });
  pushEvent(world, 'special', { side: f.side });
  return true;
}

function stepFighter(world, f, foe, input) {
  f.stateFrame += 1;
  if (f.flash > 0) f.flash -= 1;
  if (f.comboTimer > 0) { f.comboTimer -= 1; if (f.comboTimer === 0) f.combo = 0; }

  // Attacks run their own clock; nothing else interrupts them, and the
  // walk/idle state below must not overwrite the attack pose.
  if (isAttacking(f)) {
    if (f.state === 'special' && f.stateFrame === moveTiming('special').startup && !f.attackHasHit) {
      f.attackHasHit = true;
      fireSpecial(world, f);
    }
    if (attackFinished(f)) { f.state = 'idle'; f.stateFrame = 0; }
    else {
      if (f.state === 'jab' || f.state === 'kick') registerMeleeHit(world, f, foe);
      applyFighterMotion(world, f, foe, 0);
      return;
    }
  }
  if (f.state === 'hit') {
    if (f.stateFrame >= 12) { f.state = 'idle'; f.stateFrame = 0; }
    applyFighterMotion(world, f, foe, 0);
    return;
  }
  if (f.state === 'ko') return;

  // Blocking: hold away from the foe while standing on the ground.
  const away = f.facing === 1 ? input.left : input.right;
  f.blocking = Boolean(away) && f.onGround && !input.crouch;
  f.crouching = Boolean(input.crouch) && f.onGround;

  if (input.jumpPressed && f.onGround && !f.crouching) {
    f.vy = f.def.jumpVelocity;
    f.onGround = false;
    f.state = 'jump';
    pushEvent(world, 'jump', { side: f.side });
  } else if (input.jabPressed) {
    if (startMove(f, 'jab')) pushEvent(world, 'swing', { side: f.side, move: 'jab' });
  } else if (input.kickPressed) {
    if (startMove(f, 'kick')) pushEvent(world, 'swing', { side: f.side, move: 'kick' });
  } else if (input.specialPressed) {
    if (f.meter >= 100) {
      startMove(f, 'special');
    } else {
      pushEvent(world, 'denied', { side: f.side });
    }
  }

  // Horizontal movement (skipped while attacking: an attack holds its pose).
  let move = 0;
  if (!isAttacking(f)) {
    if (input.left) move -= 1;
    if (input.right) move += 1;
    if (f.blocking || f.crouching) move = 0;
    f.vx = move * f.def.walkSpeed;
    if (move !== 0 && f.onGround && !f.blocking) f.state = 'walk';
    else if (f.onGround && !f.blocking && !f.crouching) f.state = 'idle';
    else if (f.crouching) f.state = 'crouch';
    else if (f.blocking) f.state = 'block';
  } else {
    f.vx = 0;
  }
  applyFighterMotion(world, f, foe, move);
}

function applyFighterMotion(world, f, foe, move) {
  // Gravity and floor.
  if (!f.onGround) {
    f.vy += GRAVITY;
    f.y += -f.vy;
    if (f.y <= 0) { f.y = 0; f.vy = 0; f.onGround = true; if (f.state === 'jump') { f.state = 'idle'; f.stateFrame = 0; } }
  }
  f.x += f.vx;

  // Arena walls and body push-apart.
  f.x = Math.max(ARENA.left, Math.min(ARENA.right, f.x));
  const minGap = (f.def.width + foe.def.width) / 2 + 6;
  if (Math.abs(f.x - foe.x) < minGap && Math.abs(f.y - foe.y) < 80) {
    const push = (minGap - Math.abs(f.x - foe.x)) / 2;
    if (f.x < foe.x) { f.x -= push; foe.x += push; }
    else { f.x += push; foe.x -= push; }
    f.x = Math.max(ARENA.left, Math.min(ARENA.right, f.x));
    foe.x = Math.max(ARENA.left, Math.min(ARENA.right, foe.x));
  }
}

function stepProjectiles(world) {
  for (const p of world.projectiles) {
    p.x += p.vx;
    p.life -= 1;
    const target = p.owner === 1 ? world.p2 : world.p1;
    const hitBox = Math.abs(p.x - target.x) < target.def.width / 2 + 12 && Math.abs(p.y - (FLOOR_Y - 70 - target.y)) < 70;
    if (hitBox) {
      p.life = 0;
      const dealt = applyDamage(target, p.damage, p.owner === 1 ? world.p1 : world.p2);
      target.x += Math.sign(p.vx) * (target.blocking ? 5 : 14);
      target.x = Math.max(ARENA.left, Math.min(ARENA.right, target.x));
      world.sparks.push({ x: p.x, y: p.y, life: 12, blocked: target.blocking });
      world.damageNumbers.push({ x: p.x, y: p.y - 26, text: String(dealt), life: 34, blocked: target.blocking });
      world.hitStop = target.blocking ? 3 : 5;
      world.shake = 7;
      pushEvent(world, target.blocking ? 'block' : 'hit', { damage: dealt, side: target.side });
    }
  }
  world.projectiles = world.projectiles.filter((p) => p.life > 0 && p.x > ARENA.left - 60 && p.x < ARENA.right + 60);
}

function decayFx(world) {
  for (const s of world.sparks) s.life -= 1;
  for (const d of world.damageNumbers) { d.life -= 1; d.y -= 0.8; }
  world.sparks = world.sparks.filter((s) => s.life > 0);
  world.damageNumbers = world.damageNumbers.filter((d) => d.life > 0);
  if (world.shake > 0) world.shake -= 1;
}

function endRound(world, winnerFighter, reason) {
  world.phase = 'roundEnd';
  world.phaseFrame = 0;
  world.roundWinner = winnerFighter;
  world.roundEndReason = reason;
  const loser = winnerFighter === world.p1 ? world.p2 : world.p1;
  if (reason === 'ko') {
    loser.state = 'ko';
    loser.stateFrame = 0;
    winnerFighter.state = 'idle';
    pushEvent(world, 'ko', { side: winnerFighter.side });
    world.shake = 14;
  }
  pushEvent(world, 'roundEnd', { reason, winner: winnerFighter.side });
}

function nextRoundOrMatch(world) {
  if (world.roundWinner) world.roundWinner.roundsWon += 1;
  if (world.roundWinner && world.roundWinner.roundsWon >= ROUNDS_TO_WIN) {
    world.phase = 'matchEnd';
    world.phaseFrame = 0;
    world.winner = world.roundWinner;
    pushEvent(world, 'matchEnd', { winner: world.winner.side });
    return;
  }
  world.round += 1;
  world.timer = ROUND_TIME;
  world.timerAcc = 0;
  world.projectiles = [];
  world.sparks = [];
  world.damageNumbers = [];
  resetFighterForRound(world.p1, 380);
  resetFighterForRound(world.p2, 900);
  world.phase = 'intro';
  world.phaseFrame = 0;
  world.roundWinner = null;
  pushEvent(world, 'roundStart', { round: world.round });
}

export function stepWorld(world, input1, input2) {
  world.frame += 1;
  world.events = [];
  if (world.hitStop > 0) {
    world.hitStop -= 1;
    decayFx(world);
    return world.events;
  }
  world.phaseFrame += 1;

  if (world.phase === 'intro') {
    if (world.phaseFrame >= 75) {
      world.phase = 'fight';
      world.phaseFrame = 0;
      pushEvent(world, 'fight', { round: world.round });
    }
    decayFx(world);
    return world.events;
  }
  if (world.phase === 'roundEnd') {
    decayFx(world);
    if (world.phaseFrame >= 120) nextRoundOrMatch(world);
    return world.events;
  }
  if (world.phase === 'matchEnd') {
    decayFx(world);
    return world.events;
  }

  // Fight phase.
  faceEachOther(world.p1, world.p2);
  world.pendingHits = [];
  stepFighter(world, world.p1, world.p2, input1);
  stepFighter(world, world.p2, world.p1, input2);
  // Simultaneous resolution: both fighters' hits land in the same frame,
  // so a trade hurts both instead of the first stepper cancelling the other.
  for (const hit of world.pendingHits) applyPendingHit(world, hit);
  world.pendingHits = [];
  stepProjectiles(world);
  decayFx(world);

  // Timer ticks once a second.
  world.timerAcc += STEP;
  if (world.timerAcc >= 1) {
    world.timerAcc -= 1;
    world.timer -= 1;
  }

  // Round end checks.
  if (world.p1.hp <= 0 || world.p2.hp <= 0) {
    const winner = world.p1.hp > 0 ? world.p1 : world.p2;
    endRound(world, winner, 'ko');
  } else if (world.timer <= 0) {
    const winner = world.p1.hp === world.p2.hp
      ? (world.p1.meter === world.p2.meter ? null : (world.p1.meter > world.p2.meter ? world.p1 : world.p2))
      : (world.p1.hp > world.p2.hp ? world.p1 : world.p2);
    if (winner) endRound(world, winner, 'time');
    else {
      // Perfect draw on HP and meter: replay the round.
      world.phase = 'roundEnd';
      world.phaseFrame = 0;
      world.roundWinner = null;
      world.roundEndReason = 'draw';
      pushEvent(world, 'roundEnd', { reason: 'draw', winner: 0 });
    }
  }
  return world.events;
}

export function roundLabel(world) {
  if (world.phase === 'matchEnd') return world.winner ? `${world.winner.def.name} WINS` : 'DRAW';
  if (world.phase === 'roundEnd') {
    if (!world.roundWinner) return 'DRAW';
    return world.roundEndReason === 'time' ? 'TIME UP' : 'K.O.';
  }
  return `ROUND ${world.round}`;
}

export function snapshotHash(world) {
  // Small deterministic fingerprint for the local determinism test.
  const parts = [world.frame, world.round, world.phase, world.p1.x.toFixed(2), world.p1.y.toFixed(2), world.p1.hp, world.p1.meter, world.p2.x.toFixed(2), world.p2.y.toFixed(2), world.p2.hp, world.p2.meter, world.projectiles.length];
  let h = 2166136261;
  const s = parts.join('|');
  for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); }
  return (h >>> 0).toString(16);
}
