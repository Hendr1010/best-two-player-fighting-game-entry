// Local determinism + sanity test for DUEL SENJA (not part of the game).
// Run: node test-sim.mjs — exits 0 only when both autopilot runs agree
// frame by frame and a full match reaches a winner.
import { createMatch, stepWorld, snapshotHash } from './game/src/world.js';
import { cpuInput, createCpuBrain, emptyInput } from './game/src/input.js';

function runMatch(seed) {
  const world = createMatch({ mode: 'versus', seed });
  const b1 = createCpuBrain(1);
  const b2 = createCpuBrain(1);
  const hashes = [];
  let events = 0;
  let specials = 0;
  for (let frame = 0; frame < 60 * 240; frame++) {
    const i1 = cpuInput(b1, world, world.p1, world.p2, world.rng);
    const i2 = cpuInput(b2, world, world.p2, world.p1, world.rng);
    const evs = stepWorld(world, i1, i2);
    events += evs.length;
    if (evs.some((e) => e.type === 'special')) specials += 1;
    hashes.push(snapshotHash(world));
    if (world.phase === 'matchEnd') break;
  }
  return { world, hashes, events, specials };
}

const a = runMatch(42);
const b = runMatch(42);
let failures = [];
if (a.hashes.length !== b.hashes.length) failures.push(`run lengths differ: ${a.hashes.length} vs ${b.hashes.length}`);
for (let i = 0; i < Math.min(a.hashes.length, b.hashes.length); i++) {
  if (a.hashes[i] !== b.hashes[i]) { failures.push(`hash differs at frame ${i}`); break; }
}
if (a.world.phase !== 'matchEnd') failures.push(`match never ended (phase ${a.world.phase}, frames ${a.hashes.length})`);
if (!a.world.winner) failures.push('match ended with no winner');
if (a.specials === 0) failures.push('no special was ever fired in a full match');
if (a.events === 0) failures.push('no events fired at all');
console.log(`frames: ${a.hashes.length}, events: ${a.events}, specials: ${a.specials}, winner: ${a.world.winner ? a.world.winner.def.name : 'none'} (${a.world.p1.roundsWon}-${a.world.p2.roundsWon})`);
if (failures.length) { console.error('FAILED:'); for (const f of failures) console.error(' - ' + f); process.exit(1); }
console.log('OK: deterministic, match completes, specials fire');
