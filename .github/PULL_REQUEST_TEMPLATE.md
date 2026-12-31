<!-- 💬 GachaChat pull request -->

## What does this PR change?

<!-- One or two sentences: what + why. Reference issues with #n. -->

## How was it tested?

- [ ] `npm test` passes
- [ ] `npm run lint` passes
- [ ] Dist contracts hold after `npm run build` (no `type="module"` in `dist/index.html`)
- [ ] New/changed pure engines in `src/core/engines/` have `tests/*.test.mjs` coverage

## Checklist

- [ ] I signed the CLA (CLA Assistant prompts on your first PR)
- [ ] If `src/core/**` changed: `npm run sync:den` run and `npm run check:den-sync` prints `SYNC OK: all 45`
- [ ] UI changes follow the [Visual Language Style Guide](https://github.com/ProjectMIKA/GachaChat/blob/main/.github/STYLE_GUIDE.md) — semantic `--gc-*` tokens only, no invented colors, no roster chip-flooding
- [ ] No new dependencies (or an accepted issue justifies them)
- [ ] No build artifacts (zips / `dist/` / `builds/`) committed
- [ ] No platform logic added to `src/core/**`, and no soul-clean violation (no baked-in personas — users bring their own cards)
