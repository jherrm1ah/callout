# callout
In racing it's a challenge, in the game your rival literally calls you, and you can call their bluff.

## Layout

- `game/src/index.html`: Apex Run game source. Asset slots are `@ASSET_n@` placeholders.
- `game/src/additions.js`: B8 cars, 3D cockpit, nitro flames, maps. **Not merged in yet.** The header comment lists the merge steps.
- `game/assets/`: the binary assets (HDR sky, textures, car GLB, engine/SFX WAVs, car thumbnails). `manifest.json` maps each placeholder to its file.
- `tools/`: offline track generator and track layout specs (Alpine, Tokyo, Mesa). Needs `three` from npm.

## Build

```
npm run build   # -> dist/index.html, a single self-contained page
```
