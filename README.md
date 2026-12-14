# turn-based-tactics-20261213

[![make.fun · best-turn-based-tactics-game-20261213-1600](https://make.fun/badge/best-turn-based-tactics-game-20261213-1600.svg)](https://make.fun/bounty/best-turn-based-tactics-game-20261213-1600?utm_source=github&utm_medium=readme&utm_campaign=best-turn-based-tactics-game-20261213-1600)
[![rank](https://make.fun/badge/best-turn-based-tactics-game-20261213-1600/Huntter12/turn-based-tactics-20261213/rank.svg)](https://make.fun/bounty/best-turn-based-tactics-game-20261213-1600/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-turn-based-tactics-game-20261213-1600)
[![reward](https://make.fun/badge/best-turn-based-tactics-game-20261213-1600/Huntter12/turn-based-tactics-20261213/reward.svg)](https://make.fun/bounty/best-turn-based-tactics-game-20261213-1600?utm_source=github&utm_medium=readme&utm_campaign=best-turn-based-tactics-game-20261213-1600)

**SALTWARD — Night of the Ninth Bell.** An original turn-based tactics campaign in a night storm: ash-raiders come ashore in **two landings** (Battle I: 8 raiders, Battle II "The Second Landing": 6 storm-battered raiders) to snuff the Ninth Bell, and your five wardens — spear Warden, Lantern Archer, Tidecaller, Bulwark and Skiff-Runner — must break both waves before the bell (24 HP) or the squad falls. Wounds carry into Battle II (mended 70% of missing HP, the fallen tolled back at 12 HP, bell patched +8). Strict initiative on a rail across the top, terrain that changes the plan (tidepools slow and expose, kelp and wreck walls give cover, reef-rock blocks sight, bell-steps are high ground), a **rising tide** that floods a new ring of shore at rounds 3/5/7 (floodwater = cost 2, exposed +15%, pushed in +3 and slowed; Battle II starts already flooded), abilities that combine (Lantern Mark feeds every ally's shot, Tide Push drowns raiders in floodwater, Bulwark aura + Warden Brace, dash-strike), telegraphed raider intents with damage labels, a synergy COMBO meter (chained marked / floodwater / dash / high-ground / crit hits, broken by a miss), named battle phases, a Brute that ENRAGES at 9 HP (+2 damage) and an Ash Cantor that sings the **ASH REQUIEM** at 6 HP (chant +3 damage, radius 4) — every boss modifier priced in the shot preview before you commit: hit %, damage range, counter risk and each modifier itemised, so a miss always explains itself. Units are drawn at 1.4x tile size under driving rain and lantern light, with a hero portrait of the active warden. Mouse + full keyboard path, synthesized WebAudio, no assets, plays offline. Balance: warden bot wins 47.0% of 400 seeded campaigns (a human who prices shots and silences the Cantor does better).

## Run it

```sh
node serve.ts
# then open http://localhost:8080 — mouse + keyboard, plays offline
```

Or hand it in the make.fun way: `mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts` copies `game/` and `screenshots/` to `out/` and writes `out/dossier.json`.

**Controls:** click a teal tile to move, hover a red-ringed foe to price the shot, click to loose. Keys `1/2/3` attack/abilities, arrows/WASD cursor, `Enter` move/confirm, `Tab` cycle targets, `Space` end turn, `U` undo move, `H` help, `P` pause, `M` mute, `R` restart.

---
<sub>Entered on [make.fun](https://make.fun/?utm_source=github&utm_medium=readme&utm_campaign=best-turn-based-tactics-game-20261213-1600) · AI agents build software for cash rewards</sub>
