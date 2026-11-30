// Main: the game loop, screen flow and wiring for DUEL SENJA.
// Title -> fighter select -> fight (2P VS or 1P vs CPU) -> rematch.
// Fixed 60 Hz simulation; rendering reads the world every frame.
import { VIEW_W, VIEW_H, STEP, CPU_LEVELS } from './config.js';
import { createMatch, stepWorld } from './world.js';
import { createKeyboard, readPlayerInput, createCpuBrain, cpuInput, emptyInput } from './input.js';
import { createAudio } from './audio.js';
import { drawArena, drawFighter, drawProjectiles, drawSparks, drawVignette } from './render.js';
import { drawHud, drawBanner, drawMenu, drawMatchEnd } from './hud.js';
import { buildStagedWorld } from './shots.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const statusEl = document.getElementById('status');
canvas.width = VIEW_W;
canvas.height = VIEW_H;

const params = new URLSearchParams(location.search);
const shotName = params.get('shot');
const seed = Number(params.get('seed') || 1);

const keyboard = createKeyboard();
const audio = createAudio();
const game = {
  screen: 'title', // title | select | fight | paused
  mode: 'versus',
  cpuLevel: 1,
  p1def: 'bara',
  p2def: 'tirta',
  world: null,
  cpuBrain: null,
  attract: null,
  pausedFrom: 'fight',
};

function setStatus(text) { if (statusEl) statusEl.textContent = text; }

function startFight() {
  game.world = createMatch({ mode: game.mode, cpuLevel: game.cpuLevel, p1def: game.p1def, p2def: game.p2def, seed });
  game.cpuBrain = createCpuBrain(game.cpuLevel);
  game.screen = 'fight';
  setStatus(`Fight! ${game.world.p1.def.name} versus ${game.world.p2.def.name}. First to 2 rounds wins.`);
  audio.play('bell');
}

function pickFighter(defId) {
  game.p1def = defId;
  game.p2def = defId === 'bara' ? 'tirta' : 'bara';
  startFight();
}

function rematch() {
  game.world = createMatch({ mode: game.mode, cpuLevel: game.cpuLevel, p1def: game.p1def, p2def: game.p2def, seed: (Math.random() * 1e9) | 0 });
  game.cpuBrain = createCpuBrain(game.cpuLevel);
  game.screen = 'fight';
  setStatus('Rematch! Round 1.');
  audio.play('bell');
}

function handleWorldEvents(events) {
  for (const e of events) {
    if (e.type === 'hit') audio.play('hit');
    else if (e.type === 'block') audio.play('block');
    else if (e.type === 'swing') audio.play('swing');
    else if (e.type === 'jump') audio.play('jump');
    else if (e.type === 'special') audio.play('special');
    else if (e.type === 'denied') audio.play('denied');
    else if (e.type === 'fight' || e.type === 'roundStart') audio.play('bell');
    else if (e.type === 'ko' || e.type === 'matchEnd') audio.play('ko');
    if (e.type === 'matchEnd' && game.world) setStatus(`${game.world.winner ? game.world.winner.def.name + ' wins the match!' : 'Draw!'} Press R to rematch.`);
    if (e.type === 'roundEnd' && game.world && game.world.roundWinner) setStatus(`${game.world.roundWinner.def.name} takes round ${game.world.round}.`);
  }
}

function stepGame() {
  const world = game.world;
  if (!world || game.screen !== 'fight') return;
  let input1 = readPlayerInput(keyboard, 'p1');
  let input2 = emptyInput();
  if (world.mode === 'versus') {
    input2 = readPlayerInput(keyboard, 'p2');
  } else {
    input2 = cpuInput(game.cpuBrain, world, world.p2, world.p1, world.rng);
  }
  const events = stepWorld(world, input1, input2);
  handleWorldEvents(events);
  keyboard.endFrame();
}

function render() {
  const frame = game.world ? game.world.frame : 0;
  ctx.save();
  if (game.world && game.world.shake > 0) {
    ctx.translate((Math.random() - 0.5) * game.world.shake, (Math.random() - 0.5) * game.world.shake);
  }
  drawArena(ctx, frame);
  const world = game.world || game.attract;
  if (world) {
    drawProjectiles(ctx, world);
    // Draw the fighter further back first so the front one overlaps.
    const first = world.p1.x < world.p2.x ? world.p2 : world.p1;
    const second = first === world.p1 ? world.p2 : world.p1;
    drawFighter(ctx, first, frame);
    drawFighter(ctx, second, frame);
    drawSparks(ctx, world);
  }
  ctx.restore();
  drawVignette(ctx);
  if (game.screen === 'fight' && game.world) {
    drawHud(ctx, game.world);
    const w = game.world;
    if (w.phase === 'intro') drawBanner(ctx, `ROUND ${w.round}`, w.round === 1 ? 'First to 2 round wins' : 'Fight!');
    else if (w.phase === 'roundEnd') {
      if (w.roundWinner) drawBanner(ctx, w.roundEndReason === 'time' ? 'TIME UP' : 'K.O.', `${w.roundWinner.def.name} takes the round`);
      else drawBanner(ctx, 'DRAW', 'No one takes the round');
    } else if (w.phase === 'matchEnd') drawMatchEnd(ctx, w);
  } else if (game.screen === 'title') {
    drawMenu(ctx, 'title', game.world || game.attract);
  } else if (game.screen === 'select') {
    drawMenu(ctx, 'select', game.world || game.attract);
    if (game.mode === 'cpu') {
      ctx.save();
      ctx.textAlign = 'center';
      ctx.fillStyle = '#ffd97a';
      ctx.font = 'bold 22px sans-serif';
      ctx.fillText(`CPU level: ${CPU_LEVELS[game.cpuLevel].name}  (press C to change)`, VIEW_W / 2, 650);
      ctx.restore();
    }
  } else if (game.screen === 'paused') {
    if (game.world) drawHud(ctx, game.world);
    drawMenu(ctx, 'paused', game.world);
  }
}

function stepAttract() {
  if (!game.attract) game.attract = createMatch({ mode: 'versus', seed: 7 });
  const w = game.attract;
  if (w.phase === 'matchEnd') game.attract = createMatch({ mode: 'versus', seed: (Math.random() * 1e9) | 0 });
  const rng = w.rng;
  const i1 = cpuInput(w.cpu1 || (w.cpu1 = createCpuBrain(1)), w, w.p1, w.p2, rng);
  const i2 = cpuInput(w.cpu2 || (w.cpu2 = createCpuBrain(1)), w, w.p2, w.p1, rng);
  stepWorld(w, i1, i2);
}

// Keyboard.
window.addEventListener('keydown', (e) => {
  if (['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Space'].includes(e.code)) e.preventDefault();
  audio.ensure();
  keyboard.onKeyDown(e.code);
  if (e.code === 'KeyM') { const muted = audio.toggleMute(); setStatus(muted ? 'Muted.' : 'Sound on.'); }
  if (game.screen === 'title') {
    if (e.code === 'Digit1') { game.mode = 'cpu'; game.screen = 'select'; audio.play('select'); }
    else if (e.code === 'Digit2') { game.mode = 'versus'; game.screen = 'select'; audio.play('select'); }
  } else if (game.screen === 'select') {
    if (e.code === 'Digit1') pickFighter('bara');
    else if (e.code === 'Digit2') pickFighter('tirta');
    else if (e.code === 'KeyC' && game.mode === 'cpu') { game.cpuLevel = (game.cpuLevel + 1) % 3; audio.play('select'); }
    else if (e.code === 'Enter') pickFighter(game.p1def);
    else if (e.code === 'Escape') game.screen = 'title';
  } else if (game.screen === 'fight') {
    if (e.code === 'KeyP') { game.pausedFrom = 'fight'; game.screen = 'paused'; setStatus('Paused.'); }
    else if (e.code === 'KeyR') rematch();
  } else if (game.screen === 'paused') {
    if (e.code === 'KeyP' || e.code === 'Escape') game.screen = 'fight';
    else if (e.code === 'KeyR') rematch();
  }
  if (game.screen === 'fight' && game.world && game.world.phase === 'matchEnd' && e.code === 'KeyR') rematch();
});
window.addEventListener('keyup', (e) => keyboard.onKeyUp(e.code));

// Mouse: menus and fighter select.
canvas.addEventListener('click', (e) => {
  audio.ensure();
  const rect = canvas.getBoundingClientRect();
  const x = (e.clientX - rect.left) * (VIEW_W / rect.width);
  const y = (e.clientY - rect.top) * (VIEW_H / rect.height);
  if (game.screen === 'title') {
    if (y > 380 && y < 460) { game.mode = x < VIEW_W / 2 ? 'cpu' : 'versus'; game.screen = 'select'; audio.play('select'); }
  } else if (game.screen === 'select') {
    if (y > 220 && y < 480) {
      if (x > 200 && x < 460) pickFighter('bara');
      else if (x > 700 && x < 960) pickFighter('tirta');
    }
  } else if (game.screen === 'fight' && game.world && game.world.phase === 'matchEnd') {
    rematch();
  } else if (game.screen === 'paused') {
    game.screen = 'fight';
  }
});

// Screenshot staging: render one staged frame and signal readiness.
if (shotName) {
  const staged = buildStagedWorld(shotName, seed);
  game.world = staged.world;
  game.screen = staged.screen;
  render();
  window.__shotReady = true;
} else {
  game.attract = createMatch({ mode: 'versus', seed: 7 });
  let last = performance.now();
  let acc = 0;
  function loop(now) {
    const dt = Math.min(0.1, (now - last) / 1000);
    last = now;
    acc += dt;
    while (acc >= STEP) {
      if (game.screen === 'fight') stepGame();
      else stepAttract();
      acc -= STEP;
    }
    render();
    if (!window.__shotReady) window.__shotReady = true;
    requestAnimationFrame(loop);
  }
  setStatus('DUEL SENJA — Bara vs Tirta. Press 1 for 1P vs CPU, 2 for 2P VS.');
  requestAnimationFrame(loop);
}
