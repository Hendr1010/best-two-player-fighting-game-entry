// Shots: deterministic staged states for the four screenshots.
// ?shot=start|play|special|ko with ?seed= — the game renders the staged
// world once and raises window.__shotReady for the screenshot tool.
import { createMatch } from './world.js';

export const SHOT_NAMES = ['start', 'play', 'special', 'ko'];

function stageFight(world) {
  world.phase = 'fight';
  world.phaseFrame = 40;
  return world;
}

export function buildStagedWorld(shot, seed = 1) {
  if (shot === 'start') {
    const world = createMatch({ mode: 'versus', seed });
    world.phase = 'intro';
    world.phaseFrame = 10;
    return { world, screen: 'title' };
  }
  if (shot === 'play') {
    const world = createMatch({ mode: 'versus', seed });
    stageFight(world);
    world.p1.x = 560; world.p2.x = 700;
    world.p1.hp = 68; world.p2.hp = 74;
    world.p1.meter = 62; world.p2.meter = 81;
    world.p1.state = 'kick'; world.p1.stateFrame = 9;
    world.p2.state = 'hit'; world.p2.stateFrame = 4; world.p2.flash = 5;
    world.timer = 41;
    world.sparks.push({ x: 690, y: 520, life: 8, blocked: false });
    world.damageNumbers.push({ x: 690, y: 490, text: '10', life: 30, blocked: false });
    world.shake = 3;
    return { world, screen: 'fight' };
  }
  if (shot === 'special') {
    const world = createMatch({ mode: 'versus', seed });
    stageFight(world);
    world.p1.x = 420; world.p2.x = 880;
    world.p1.hp = 82; world.p2.hp = 90;
    world.p1.meter = 0; world.p2.meter = 45;
    world.p1.state = 'special'; world.p1.stateFrame = 16;
    world.p2.state = 'block'; world.p2.blocking = true;
    world.timer = 52;
    world.projectiles.push({ x: 640, y: 534, vx: 9.5, owner: 1, color: '#ff7a2f', damage: 14, life: 200 });
    world.sparks.push({ x: 640, y: 534, life: 6, blocked: false });
    return { world, screen: 'fight' };
  }
  // ko
  const world = createMatch({ mode: 'versus', seed });
  world.phase = 'roundEnd';
  world.phaseFrame = 30;
  world.round = 2;
  world.p1.x = 560; world.p2.x = 760;
  world.p1.hp = 41; world.p2.hp = 0;
  world.p1.meter = 30; world.p2.meter = 88;
  world.p1.roundsWon = 1; world.p2.roundsWon = 0;
  world.p1.state = 'idle';
  world.p2.state = 'ko';
  world.roundWinner = world.p1;
  world.roundEndReason = 'ko';
  world.timer = 12;
  world.sparks.push({ x: 760, y: 560, life: 8, blocked: false });
  return { world, screen: 'fight' };
}
