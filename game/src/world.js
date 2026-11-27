// Gobble Run — rules and state, no drawing and no browser in it.
// A turkey runs right across Maple Hollow Farm, chased by the farmer: jump fences
// and ovens, dodge falling carving knives, eat corn to pull away from the farmer,
// reach the forest gate at 1200 m to escape. step() advances one fixed step.
import { COURSE, FARMER, FIELD, LEVEL, LIVES, PLAYER, POOL_SIZE, SPAWN } from './config.js';

export const KIND_FENCE = 0;
export const KIND_OVEN = 1;
export const KIND_KNIFE = 2;
export const KIND_CORN = 3;
export const KIND_FEATHER = 4;

export const EVENT_HIT = 1;
export const EVENT_CORN = 2;
export const EVENT_OVER = 4;
export const EVENT_WIN = 8;

function overlaps(a, b) {
  return a.x < b.x + b.width && a.x + a.width > b.x && a.y < b.y + b.height && a.y + a.height > b.y;
}

export function createWorld(random) {
  const player = {
    x: PLAYER.x, y: FIELD.groundY - PLAYER.height, width: PLAYER.width, height: PLAYER.height,
    vy: 0, onGround: true, ducking: false, invulnerable: 0, runPhase: 0,
  };
  const items = [];
  for (let i = 0; i < POOL_SIZE; i += 1) {
    items.push({ active: false, kind: KIND_FENCE, x: 0, y: 0, width: 0, height: 0, vy: 0, scroll: 0 });
  }
  const state = {
    player, items,
    score: 0, lives: LIVES, level: 1, elapsed: 0,
    distance: 0, scroll: 0, farmerGap: FARMER.startGap,
    obstacleTimer: 0.8, cornTimer: 1.0,
    won: false, over: false, caught: false,
  };

  function reset() {
    player.x = PLAYER.x;
    player.y = FIELD.groundY - player.height;
    player.vy = 0; player.onGround = true; player.ducking = false;
    player.invulnerable = 0; player.runPhase = 0;
    for (const item of items) item.active = false;
    state.score = 0; state.lives = LIVES; state.level = 1; state.elapsed = 0;
    state.distance = 0; state.scroll = 0; state.farmerGap = FARMER.startGap;
    state.obstacleTimer = 0.8; state.cornTimer = 1.0;
    state.won = false; state.over = false; state.caught = false;
  }

  function freeItem() {
    for (let i = 0; i < items.length; i += 1) if (!items[i].active) return items[i];
    return null;
  }

  function spawn(kind) {
    const item = freeItem();
    if (item === null) return;
    item.active = true;
    item.kind = kind;
    item.vy = 0;
    if (kind === KIND_FENCE) { item.width = 34; item.height = 52; item.y = FIELD.groundY - item.height; }
    else if (kind === KIND_OVEN) { item.width = 80; item.height = 74; item.y = FIELD.groundY - item.height; }
    else if (kind === KIND_KNIFE) {
      item.width = 30; item.height = 78; item.y = -item.height;
      item.vy = 360 + random() * 120;
    } else if (kind === KIND_CORN) { item.width = 30; item.height = 30; item.y = FIELD.groundY - 130 - random() * 90; }
    else { item.width = 26; item.height = 26; item.y = FIELD.groundY - 190 - random() * 60; }
    // Knives fall onto the turkey's path: spawn a short way ahead, not at the
    // far right edge, or they land on the ground before ever reaching the player.
    item.x = kind === KIND_KNIFE
      ? PLAYER.x + 380 + random() * 160
      : FIELD.width + 40 + random() * 120;
    item.scroll = 1;
  }

  /**
   * One fixed step. `control` is { x: -1..1, jump: bool, duck: bool }.
   * With `harmless` set (title backdrop) the turkey runs but nothing hits/scores.
   */
  function step(dt, control, harmless) {
    let events = 0;
    if (state.won || state.over) return events;
    state.elapsed += dt;
    state.level = Math.min(LEVEL.max, 1 + Math.floor(state.elapsed / LEVEL.seconds));
    const scrollSpeed = COURSE.baseScroll + COURSE.scrollPerLevel * (state.level - 1);
    state.scroll += scrollSpeed * dt;
    state.distance = state.scroll / COURSE.pxPerMetre;
    player.runPhase += dt * (8 + state.level);

    // Lateral movement and jumping.
    player.x = Math.min(PLAYER.maxX, Math.max(PLAYER.minX, player.x + (control ? control.x : 0) * PLAYER.speed * dt));
    player.ducking = !!(control && control.duck && player.onGround);
    if (control && control.jump && player.onGround) {
      player.vy = -PLAYER.jumpVel;
      player.onGround = false;
    }
    if (!player.onGround) {
      player.vy += PLAYER.gravity * dt;
      player.y += player.vy * dt;
      if (player.y >= FIELD.groundY - player.height) {
        player.y = FIELD.groundY - player.height;
        player.vy = 0;
        player.onGround = true;
      }
    }
    if (player.invulnerable > 0) player.invulnerable = Math.max(0, player.invulnerable - dt);

    // Farmer: gap opens while running clean, closes on hits and slowly over time.
    if (!harmless) {
      state.farmerGap += FARMER.gainPerSecond * dt - FARMER.drainPerSecond * dt;
      state.farmerGap = Math.min(260, state.farmerGap);
      if (state.farmerGap <= FARMER.catchGap) {
        state.over = true;
        state.caught = true;
        return EVENT_OVER;
      }
    }

    state.obstacleTimer -= dt;
    if (state.obstacleTimer <= 0) {
      const r = random();
      spawn(r < 0.42 ? KIND_FENCE : r < 0.72 ? KIND_OVEN : KIND_KNIFE);
      state.obstacleTimer += Math.max(SPAWN.minInterval, SPAWN.obstacleInterval * SPAWN.intervalScale ** (state.level - 1));
    }
    state.cornTimer -= dt;
    if (state.cornTimer <= 0) {
      spawn(random() < 0.75 ? KIND_CORN : KIND_FEATHER);
      state.cornTimer += SPAWN.cornInterval + random() * 0.6;
    }

    const playerBox = {
      x: player.x, y: player.y + (player.ducking ? player.height / 2 : 0),
      width: player.width, height: player.ducking ? player.height / 2 : player.height,
    };
    for (const item of items) {
      if (!item.active) continue;
      item.x -= scrollSpeed * dt;
      if (item.kind === KIND_KNIFE) item.y += item.vy * dt;
      if (item.x < -140 || item.y > FIELD.groundY + 40) { item.active = false; continue; }
      if (harmless) continue;
      if (!overlaps(playerBox, item)) continue;
      if (item.kind === KIND_CORN) {
        item.active = false;
        state.score += COURSE.cornPoints;
        state.farmerGap = Math.min(260, state.farmerGap + FARMER.gainPerCorn);
        events |= EVENT_CORN;
      } else if (item.kind === KIND_FEATHER) {
        item.active = false;
        state.score += COURSE.featherPoints;
        state.farmerGap = Math.min(260, state.farmerGap + FARMER.gainPerCorn);
        events |= EVENT_CORN;
      } else if (player.invulnerable === 0) {
        item.active = false;
        state.lives -= 1;
        state.farmerGap = Math.max(10, state.farmerGap - FARMER.drainPerHit);
        player.invulnerable = PLAYER.invulnerable;
        events |= EVENT_HIT;
        if (state.lives === 0) {
          state.over = true;
          events |= EVENT_OVER;
          break;
        }
      }
    }

    if (state.distance >= COURSE.length && !state.over) {
      state.won = true;
      events |= EVENT_WIN;
    }
    return events;
  }

  reset();
  return { state, reset, step };
}
