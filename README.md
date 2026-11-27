[![make.fun](https://make.fun/badge/turkey-run-game-01.svg)](https://make.fun/bounty/turkey-run-game-01)
[![Rank](https://make.fun/badge/turkey-run-game-01/piratedyan-02/makefun-turkey-escape-game/rank.svg)](https://make.fun/bounty/turkey-run-game-01)
[![Reward](https://make.fun/badge/turkey-run-game-01/piratedyan-02/makefun-turkey-escape-game/reward.svg)](https://make.fun/bounty/turkey-run-game-01)

# Gobble Run: Escape Maple Hollow Farm

Entry for the make.fun bounty **"Make the best turkey escape game"**
($250, https://make.fun/bounty/turkey-run-game-01),
by @piratedyan-02.

Thanksgiving is coming and the farmer is right behind you. Run 1200 m
across Maple Hollow Farm to the forest gate: jump fences and ovens,
dodge falling carving knives, eat corn to pull away from the farmer.
3 hits, or letting the farmer catch you, and you are dinner.

## Play

```sh
node serve.ts
# open http://localhost:8080
```

Or open `game/index.html` from any static server. No network request,
no build step, keyboard and mouse only.

- **Space / ↑ / W** jump (also starts / restarts)
- **↓ / S** duck
- **← / A** slow down, **→ / D** sprint
- **P** pause, **click** start / restart

HUD shows score, distance (m / 1200 m), level, the farmer gap bar
(green = safe, red = he is close) and lives.

## Screenshots

Real renders of the game's own code (`?shot=start|play|end&seed=1`):

- `screenshots/1-start.jpg` — title screen, turkey and farmer by the barn
- `screenshots/2-play.jpg` — mid-run, turkey jumping an oven, farmer behind
- `screenshots/3-end.jpg` — escaped at the forest gate, 1200 m

## Hand in

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

`main.ts` (Node 22, standard library only) copies `game/` and
`screenshots/` to `/output` and writes `/output/dossier.json` with
`buildDossier` from `vendor/makefun-game.ts` (copied from the kit,
unchanged).

## Files

- `game/index.html`, `game/src/*.js` — the game (fixed 1/60 s step,
  seeded RNG, pooled obstacles, Web Audio synth effects, no assets)
- `main.ts`, `serve.ts`, `vendor/makefun-game.ts`, `shots.json` —
  kit starter files (main.ts / vendor unchanged from the kit)
- `screenshots/` — 3 real renders, each under 256 KiB

Original game: own idea, art, sounds and names. No commercial game
was copied.
