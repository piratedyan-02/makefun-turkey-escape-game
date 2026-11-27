// Screenshot scenes behind ?shot=start|play|end. Each plays the real rules forward
// from a fresh world for a fixed number of steps, steered by a simple autopilot:
// jump when a ground obstacle is close and the turkey is on the ground, sidestep
// falling knives, eat corn when it is in reach. The same seed gives the same frame.
import { STEP } from './config.js';
import { EVENT_OVER, EVENT_WIN, KIND_CORN, KIND_FEATHER, KIND_FENCE, KIND_KNIFE, KIND_OVEN } from './world.js';
import { SCREEN_OVER, SCREEN_PLAY, SCREEN_TITLE, SCREEN_WIN } from './render.js';

const START_SECONDS = 5;
const PLAY_SECONDS = 26;
const END_LIMIT_SECONDS = 600;
const HORIZON_PLAY = 320;
const HORIZON_END = 90;

function autopilot(state, horizon) {
  const p = state.player;
  let jump = false, x = 0;
  // Scroll speed (px/s) at the current level, for time-to-arrival.
  const scroll = 340 + 26 * (state.level - 1);
  for (const item of state.items) {
    if (!item.active) continue;
    const ahead = item.x - (p.x + p.width);
    if (ahead < 0 || ahead > horizon) continue;
    if (item.kind === KIND_KNIFE) {
      // Knife falling onto the turkey's path: project where it will be when
      // it reaches the turkey's height, and sidestep away from that x early.
      const fallTime = Math.max(0, (p.y - item.y) / Math.max(1, item.vy));
      const landX = item.x - scroll * fallTime;
      if (landX > p.x - 70 && landX < p.x + p.width + 70) x = landX < p.x + p.width / 2 ? 1 : -1;
    } else if (item.kind === KIND_FENCE || item.kind === KIND_OVEN) {
      // Jump so the turkey is at jump height when the obstacle arrives:
      // about 0.35 s out for a fence, 0.40 s for a wider oven.
      const tta = ahead / scroll;
      const want = item.kind === KIND_OVEN ? 0.40 : 0.35;
      if (p.onGround && tta < want) jump = true;
    } else if (item.kind === KIND_CORN || item.kind === KIND_FEATHER) {
      if (item.x > p.x) x = 1;
    }
  }
  return { x, jump, duck: false };
}

export function stageShot(name, world) {
  world.reset();
  if (name !== 'play' && name !== 'end') {
    for (let i = 0; i < START_SECONDS / STEP; i += 1) world.step(STEP, { x: 0, jump: false, duck: false }, true);
    return { screen: SCREEN_TITLE, best: 0 };
  }
  const limit = name === 'end' ? END_LIMIT_SECONDS : PLAY_SECONDS;
  const horizon = name === 'end' ? HORIZON_END : HORIZON_PLAY;
  let done = 0;
  for (let i = 0; i < limit / STEP; i += 1) {
    done = world.step(STEP, autopilot(world.state, horizon), false);
    if (done & (EVENT_OVER | EVENT_WIN)) break;
  }
  if (world.state.won) return { screen: SCREEN_WIN, best: world.state.score };
  const over = world.state.lives === 0 || world.state.caught;
  return { screen: over ? SCREEN_OVER : SCREEN_PLAY, best: world.state.score };
}
