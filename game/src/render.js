// Drawing only: the world's state and the current screen in, pixels out.
// 1280x720 playfield scaled to fit the window, centred, margin filled with backdrop.
// Farm ground scrolls under a running turkey; the farmer chases from the left,
// fences, ovens and falling carving knives ahead, corn to eat, forest gate at 1200 m.
import { COURSE, FIELD, FONT, LIVES, PALETTE, PLAYER } from './config.js';
import { KIND_CORN, KIND_FEATHER, KIND_FENCE, KIND_KNIFE, KIND_OVEN } from './world.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_PAUSED = 'paused';
export const SCREEN_OVER = 'over';
export const SCREEN_WIN = 'win';

const PANEL = { width: 780, top: 150, line: 34, bottom: 70 };
const LIFE_SIZE = 20;
const LIFE_GAP = 8;

function cachedLabel(prefix) {
  let value = '';
  let text = '';
  return function label(next) {
    if (next !== value) { value = next; text = prefix + next; }
    return text;
  };
}

export function createRenderer(canvas) {
  const context = canvas.getContext('2d');
  const view = { scale: 1, x: 0, y: 0 };
  const scoreLabel = cachedLabel('SCORE ');
  const distLabel = cachedLabel('DIST ');
  const levelLabel = cachedLabel('LEVEL ');
  const finalLabel = cachedLabel('Score ');
  const bestLabel = cachedLabel('Best ');

  const sky = document.createElement('canvas');
  sky.width = FIELD.width; sky.height = FIELD.height;
  {
    const c = sky.getContext('2d');
    const g = c.createLinearGradient(0, 0, 0, FIELD.groundY);
    g.addColorStop(0, PALETTE.skyTop); g.addColorStop(0.6, PALETTE.skyMid); g.addColorStop(1, PALETTE.skyLow);
    c.fillStyle = g; c.fillRect(0, 0, FIELD.width, FIELD.groundY);
    c.fillStyle = PALETTE.field; c.fillRect(0, FIELD.groundY, FIELD.width, FIELD.height - FIELD.groundY);
    c.fillStyle = PALETTE.fieldDark; c.fillRect(0, FIELD.groundY, FIELD.width, 8);
    c.fillStyle = '#fff7d6';
    c.beginPath(); c.arc(1130, 96, 40, 0, Math.PI * 2); c.fill();
  }

  function resize() {
    const ratio = window.devicePixelRatio || 1;
    const width = Math.round(window.innerWidth * ratio);
    const height = Math.round(window.innerHeight * ratio);
    canvas.width = width; canvas.height = height;
    view.scale = Math.min(width / FIELD.width, height / FIELD.height);
    view.x = (width - FIELD.width * view.scale) / 2;
    view.y = (height - FIELD.height * view.scale) / 2;
  }

  const fonts = new Map();
  function text(value, x, y, size, color, align) {
    if (!fonts.has(size)) fonts.set(size, `${size}px ${FONT}`);
    context.font = fonts.get(size);
    context.fillStyle = color;
    context.textAlign = align;
    context.fillText(value, x, y);
  }

  function drawTurkey(player) {
    const cx = player.x + player.width / 2;
    const base = player.y + player.height;
    const bob = player.onGround ? Math.sin(player.runPhase) * 3 : 0;
    for (let i = 0; i < 3; i += 1) {
      context.fillStyle = PALETTE.tail[i];
      context.beginPath();
      context.arc(cx - 14, base - 12 + bob, player.width * (0.62 - i * 0.12), Math.PI, 0);
      context.fill();
    }
    context.fillStyle = PALETTE.turkey;
    context.beginPath();
    context.ellipse(cx + 6, base - 14 + bob, player.width * 0.32, player.height * 0.62, 0, 0, Math.PI * 2);
    context.fill();
    // Head at the front (right), wattle below it.
    context.fillStyle = PALETTE.head;
    context.fillRect(cx + 18, base - 52 + bob, 14, 18);
    context.fillStyle = PALETTE.wattle;
    context.fillRect(cx + 24, base - 38 + bob, 6, 10);
    // Legs when running.
    context.strokeStyle = '#e8a33c'; context.lineWidth = 4;
    const legSwing = player.onGround ? Math.sin(player.runPhase) * 8 : 4;
    context.beginPath();
    context.moveTo(cx - 2, base - 2); context.lineTo(cx - 2 + legSwing, base + 8);
    context.moveTo(cx + 14, base - 2); context.lineTo(cx + 14 - legSwing, base + 8);
    context.stroke();
  }

  function drawFarmer(state) {
    const gap = state.farmerGap;
    const x = state.player.x - gap - 64;
    if (x < -90) return;
    const base = FIELD.groundY;
    const bob = Math.sin(state.player.runPhase * 1.1) * 4;
    // Legs, body, head, straw hat, pitchfork.
    context.strokeStyle = '#2b3a55'; context.lineWidth = 7;
    context.beginPath();
    context.moveTo(x + 22, base - 34 + bob); context.lineTo(x + 14, base);
    context.moveTo(x + 38, base - 34 + bob); context.lineTo(x + 46, base);
    context.stroke();
    context.fillStyle = PALETTE.farmer;
    context.fillRect(x + 14, base - 72 + bob, 40, 42);
    context.fillStyle = '#e8b98a';
    context.beginPath(); context.arc(x + 34, base - 82 + bob, 13, 0, Math.PI * 2); context.fill();
    context.fillStyle = PALETTE.farmerHat;
    context.fillRect(x + 14, base - 96 + bob, 40, 6);
    context.fillRect(x + 24, base - 108 + bob, 20, 14);
    context.strokeStyle = '#8d6e63'; context.lineWidth = 4;
    context.beginPath(); context.moveTo(x + 56, base - 90 + bob); context.lineTo(x + 66, base - 20); context.stroke();
    context.strokeStyle = '#c9ced6'; context.lineWidth = 3;
    for (let i = -1; i <= 1; i += 1) {
      context.beginPath(); context.moveTo(x + 66 + i * 6, base - 20); context.lineTo(x + 66 + i * 6, base - 38); context.stroke();
    }
  }

  function drawField(state) {
    context.drawImage(sky, 0, 0);
    const scroll = state.scroll;
    // Fence posts and barn scrolling with the ground.
    context.fillStyle = PALETTE.fence;
    for (let x = -(scroll % 160); x < FIELD.width; x += 160) {
      context.fillRect(x, FIELD.groundY - 26, 8, 26);
      context.fillRect(x + 8, FIELD.groundY - 22, 152, 5);
      context.fillRect(x + 8, FIELD.groundY - 12, 152, 5);
    }
    // Barn, fixed to the farm at scroll 300.
    const barnX = 900 - scroll * 0.35;
    if (barnX > -260 && barnX < FIELD.width + 260) {
      context.fillStyle = PALETTE.barn;
      context.fillRect(barnX, FIELD.groundY - 130, 200, 130);
      context.fillStyle = PALETTE.barnRoof;
      context.beginPath();
      context.moveTo(barnX - 14, FIELD.groundY - 130); context.lineTo(barnX + 100, FIELD.groundY - 190); context.lineTo(barnX + 214, FIELD.groundY - 130);
      context.closePath(); context.fill();
      context.fillStyle = '#f5f5f5';
      context.fillRect(barnX + 80, FIELD.groundY - 70, 40, 70);
    }
    // Forest gate at the course end (1200 m).
    const gateX = 340 + (COURSE.length * COURSE.pxPerMetre - scroll);
    if (gateX > -300 && gateX < FIELD.width + 300) {
      context.fillStyle = '#2e7d32';
      for (const tx of [-90, 90]) {
        context.fillRect(gateX + tx - 14, FIELD.groundY - 150, 28, 150);
        context.beginPath(); context.arc(gateX + tx, FIELD.groundY - 160, 52, 0, Math.PI * 2); context.fill();
      }
      text('ESCAPE!', gateX, 100, 30, '#2e7d32', 'center');
    }
    // Items.
    for (const item of state.items) {
      if (!item.active) continue;
      if (item.kind === KIND_CORN) {
        context.fillStyle = PALETTE.corn;
        context.beginPath(); context.ellipse(item.x + 15, item.y + 15, 10, 15, 0, 0, Math.PI * 2); context.fill();
        context.fillStyle = '#7cb342';
        context.fillRect(item.x + 12, item.y - 6, 6, 10);
      } else if (item.kind === KIND_FEATHER) {
        context.fillStyle = PALETTE.feather;
        context.beginPath(); context.ellipse(item.x + 13, item.y + 13, 8, 14, 0.5, 0, Math.PI * 2); context.fill();
      } else if (item.kind === KIND_FENCE) {
        context.fillStyle = PALETTE.fence;
        context.fillRect(item.x, item.y, item.width, item.height);
        context.fillRect(item.x - 6, item.y + 8, item.width + 12, 6);
        context.fillRect(item.x - 6, item.y + 28, item.width + 12, 6);
      } else if (item.kind === KIND_OVEN) {
        context.fillStyle = PALETTE.oven;
        context.fillRect(item.x, item.y, item.width, item.height);
        context.fillStyle = PALETTE.ovenHot;
        context.fillRect(item.x + 14, item.y + 18, item.width - 28, item.height - 30);
        context.fillStyle = '#ffcc80';
        context.beginPath(); context.arc(item.x + item.width / 2, item.y + item.height / 2, 10, 0, Math.PI * 2); context.fill();
        text('OVEN', item.x + item.width / 2, item.y - 10, 16, PALETTE.ovenHot, 'center');
      } else if (item.kind === KIND_KNIFE) {
        const handle = item.height * 0.35;
        context.fillStyle = PALETTE.handle;
        context.fillRect(item.x + item.width * 0.4, item.y, item.width * 0.2, handle);
        context.fillStyle = PALETTE.knife;
        context.beginPath();
        context.moveTo(item.x, item.y + handle);
        context.lineTo(item.x + item.width, item.y + handle);
        context.lineTo(item.x + item.width / 2, item.y + item.height);
        context.closePath(); context.fill();
      }
    }
    drawFarmer(state);
    const player = state.player;
    if (player.invulnerable === 0 || Math.floor(player.invulnerable * 10) % 2 === 1) drawTurkey(player);
  }

  function drawHud(state) {
    context.fillStyle = 'rgba(29,43,26,0.88)';
    context.fillRect(0, 0, FIELD.width, 64);
    context.textBaseline = 'top';
    text(scoreLabel(state.score), 24, 18, 26, PALETTE.text, 'left');
    text(distLabel(`${Math.floor(state.distance)} m / 1200 m`), 250, 18, 26, PALETTE.text, 'left');
    text(levelLabel(state.level), 620, 18, 26, PALETTE.text, 'left');
    // Farmer gap bar.
    const barX = 840, barW = 170;
    text('FARMER', barX - 12, 18, 22, PALETTE.bad, 'right');
    context.fillStyle = '#334155';
    context.fillRect(barX, 22, barW, 18);
    context.fillStyle = state.farmerGap > 80 ? PALETTE.good : PALETTE.bad;
    context.fillRect(barX, 22, Math.max(0, Math.min(barW, (state.farmerGap / 260) * barW)), 18);
    // Lives on a dark pill.
    const firstLife = FIELD.width - 24 - LIVES * (LIFE_SIZE + LIFE_GAP) + LIFE_GAP;
    context.fillStyle = 'rgba(29,43,26,0.88)';
    context.fillRect(firstLife - 92, 70, 92 + LIVES * (LIFE_SIZE + LIFE_GAP) + 12, 36);
    for (let life = 0; life < LIVES; life += 1) {
      context.fillStyle = life < state.lives ? PALETTE.turkey : '#334155';
      context.fillRect(firstLife + life * (LIFE_SIZE + LIFE_GAP), 78, LIFE_SIZE, LIFE_SIZE);
    }
    text('LIVES', firstLife - 12, 76, 22, PALETTE.text, 'right');
  }

  function drawPanel(title, lines, prompt) {
    const height = PANEL.top + lines.length * PANEL.line + PANEL.bottom;
    const x = (FIELD.width - PANEL.width) / 2;
    const y = (FIELD.height - height) / 2;
    context.fillStyle = 'rgba(29,43,26,0.93)';
    context.fillRect(x, y, PANEL.width, height);
    context.strokeStyle = PALETTE.panelEdge; context.lineWidth = 2;
    context.strokeRect(x, y, PANEL.width, height);
    context.textBaseline = 'alphabetic';
    text(title, FIELD.width / 2, y + 78, 46, PALETTE.text, 'center');
    for (let i = 0; i < lines.length; i += 1) {
      text(lines[i], FIELD.width / 2, y + PANEL.top + i * PANEL.line, 21, PALETTE.muted, 'center');
    }
    text(prompt, FIELD.width / 2, y + height - 38, 23, PALETTE.corn, 'center');
  }

  const TITLE_LINES = [
    'Thanksgiving is coming. The farmer is right behind you.',
    'Jump fences and ovens with Space / ↑. Duck with ↓, run with ← →.',
    'Eat corn to pull away from the farmer.',
    'Reach the forest gate at 1200 m to escape.',
    '',
  ];
  const PAUSED_LINES = ['The farmer will wait for you.'];
  const OVER_LINES = ['', ''];
  const WIN_LINES = ['', '', ''];

  function draw(state, screen, best) {
    context.setTransform(1, 0, 0, 1, 0, 0);
    context.fillStyle = PALETTE.backdrop;
    context.fillRect(0, 0, canvas.width, canvas.height);
    context.setTransform(view.scale, 0, 0, view.scale, view.x, view.y);
    drawField(state);
    if (screen === SCREEN_TITLE) {
      TITLE_LINES[4] = bestLabel(best);
      drawPanel('Gobble Run', TITLE_LINES, 'Press Space or click to run');
      return;
    }
    drawHud(state);
    if (screen === SCREEN_PAUSED) drawPanel('Paused', PAUSED_LINES, 'Press P to resume');
    else if (screen === SCREEN_OVER) {
      OVER_LINES[0] = state.caught ? 'The farmer caught you.' : finalLabel(state.score);
      OVER_LINES[1] = bestLabel(best);
      drawPanel(state.caught ? 'Caught for dinner' : 'Game over', OVER_LINES, 'Press Space or click to run again');
    } else if (screen === SCREEN_WIN) {
      WIN_LINES[0] = `${Math.floor(state.distance)} m run  ·  farmer left behind`;
      WIN_LINES[1] = finalLabel(state.score);
      WIN_LINES[2] = bestLabel(best);
      drawPanel('Escaped!', WIN_LINES, 'Press Space or click to run again');
    }
  }

  resize();
  window.addEventListener('resize', resize);
  return { draw };
}
