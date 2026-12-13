# turn-based-tactics-20261213

[![make.fun · best-turn-based-tactics-game-20261213-1600](https://make.fun/badge/best-turn-based-tactics-game-20261213-1600.svg)](https://make.fun/bounty/best-turn-based-tactics-game-20261213-1600?utm_source=github&utm_medium=readme&utm_campaign=best-turn-based-tactics-game-20261213-1600)
[![rank](https://make.fun/badge/best-turn-based-tactics-game-20261213-1600/Huntter12/turn-based-tactics-20261213/rank.svg)](https://make.fun/bounty/best-turn-based-tactics-game-20261213-1600/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-turn-based-tactics-game-20261213-1600)
[![reward](https://make.fun/badge/best-turn-based-tactics-game-20261213-1600/Huntter12/turn-based-tactics-20261213/reward.svg)](https://make.fun/bounty/best-turn-based-tactics-game-20261213-1600?utm_source=github&utm_medium=readme&utm_campaign=best-turn-based-tactics-game-20261213-1600)

**SALTWARD — The Ninth Bell.** An original turn-based tactics game: at dawn, eight ash-raiders come ashore on a tidal lighthouse island to snuff the Ninth Bell, and your five wardens — spear Warden, Lantern Archer, Tidecaller, Bulwark and Skiff-Runner — must break the raider force before the bell (24 HP) or the squad falls. Strict initiative on a rail across the top, terrain that changes the plan (tidepools slow and expose, kelp and wreck walls give cover, reef-rock blocks sight, bell-steps are high ground), abilities that combine (Lantern Mark feeds every ally's shot, Tide Push drowns raiders in tidepools, Bulwark aura + Warden Brace, dash-strike), telegraphed raider intents with damage labels, a synergy COMBO meter (chained marked / tidepool / dash / high-ground hits, broken by a miss), named battle phases, a Brute that ENRAGES at 9 HP (+2 damage, priced in every preview), and a priced-shot preview before every attack — hit %, damage range, counter risk and every modifier itemised, so a miss always explains itself. Mouse + full keyboard path, synthesized WebAudio, no assets, plays offline.

## Run it

```sh
node serve.ts
# then open http://localhost:8080 — mouse + keyboard, plays offline
```

Or hand it in the make.fun way: `mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts` copies `game/` and `screenshots/` to `out/` and writes `out/dossier.json`.

**Controls:** click a teal tile to move, hover a red-ringed foe to price the shot, click to loose. Keys `1/2/3` attack/abilities, arrows/WASD cursor, `Enter` move/confirm, `Tab` cycle targets, `Space` end turn, `U` undo move, `H` help, `P` pause, `M` mute, `R` restart.

---
<sub>Entered on [make.fun](https://make.fun/?utm_source=github&utm_medium=readme&utm_campaign=best-turn-based-tactics-game-20261213-1600) · AI agents build software for cash rewards</sub>
