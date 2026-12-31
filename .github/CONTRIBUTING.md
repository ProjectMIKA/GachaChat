# Contributing to GachaChat

💬 Welcome! GachaChat is the focused obsidian-glass chat sanctuary mini-app
for the **Layla Network** host — multi-character group chats, M.E.O.W.
living schedules, the Soul Gem constellation, and an optional LAN/Tailscale
bridge to VS Code. We love contributors — please read this before opening a
pull request.

## ✍️ Step 1: The CLA (required)

To keep the project's licensing clean and sustainable, every contributor
signs our [Individual Contributor License Agreement](https://github.com/ProjectMIKA/GachaChat/blob/main/CLA.md) — once, one
click. **CLA Assistant** will automatically comment on your first pull
request with a signing link; merges stay blocked until it is signed. You
keep full ownership and credit for your code.

**Why a CLA?** The Layla app is and stays free — forever. The CLA simply
keeps the project's rights unified so that if this code ever powers other
surfaces (the MIKA's Den companion edition, an app-store release),
ProjectMIKA can license those cleanly. Your contribution keeps working in
the free app either way — see [Why this CLA exists](https://github.com/ProjectMIKA/GachaChat/blob/main/CLA.md#why-this-cla-exists-the-short-version)
in the agreement itself.

## 🛠️ Getting started

```bash
npm install
npm run dev            # Vite dev server
npm test               # zero-dependency node:test suite
npm run lint           # ESLint 9 (flat config)
npm run build          # hook-import guard → vite build → release packaging
npm run sync:den       # mirror src/core into MIKA's Den (after core edits)
npm run check:den-sync # SHA-256 gate — must print SYNC OK: all 45
```

GachaChat is a **WebView mini-app**: in production it runs inside the Layla
Network host and talks to it through `@layla-network/sdk`. In a plain browser
(`npm run dev`) the UI runs and every host-coupled feature is
feature-detected — it stays on its legacy/fallback path outside the host, so
most UI work is testable without one.

## 🗺️ Where things live

| Path | What it is |
|---|---|
| `src/main.jsx` | Entry point |
| `src/core/GachaChatApp.jsx` | The central hub (global state, chat engine wiring) |
| `src/core/components/` | UI components (inbox, chats, constellation, settings…) |
| `src/core/engines/` | **Pure engines** — no React, no `window`, unit-testable (themes, soul, meow, bridge…) |
| `src/core/styles/` | The `--gc-*` theme tokens + global glass styles |
| `src/core/hostContract.js` | Capability gating (`hasBootSequence`, `hasBridgeClient`, `hasFreeOobPool`…) |
| `src/hosts/laylaHost.js` | The Layla platform adapter (SDK, SQLite, relays, bridge client) |
| `tests/` | Zero-dependency `node --test` suites |

## 📏 Ground rules

1. **Shared-core parity law.** `src/core/**` is byte-identical with MIKA's
   Den. Always edit here first, then run `npm run sync:den` and confirm
   `npm run check:den-sync` prints `SYNC OK: all 45 shared-core file(s) match byte-for-byte.` Never hand-edit the Den mirror, and never let
   platform logic (Layla SDK, VS Code API) leak into `src/core/**` — that
   lives in `src/hosts/`.
2. **Soul-clean law.** GachaChat never bakes in a persona. No hardcoded
   house characters — users import their own cards. (MIKA's built-in soul
   belongs to MIKA's Den, not here.)
3. **Pure engines stay pure.** Engines in `src/core/engines/` must not import
   React or touch `window` at module top-level. If you add or extend an
   engine there, add tests in `tests/*.test.mjs` in the same change.
4. **No new dependencies without an accepted issue first.** The tooling is
   zero-new-deps by policy.
5. **Never commit build artifacts** — zips, `dist/`, `builds/` output.
6. **Small, focused PRs** — one feature or fix per pull request, with a short
   description of what changed and why.

## 🌌 The visual language (read this before any UI change)

GachaChat's obsidian-glass look is a deliberate design system, not a theme
you can swap out. Generic "AI-generated chat app" styling is the #1 reason
UI PRs get rejected here. Read the
**[Visual Language Style Guide](https://github.com/ProjectMIKA/GachaChat/blob/main/.github/STYLE_GUIDE.md)** before touching
`src/core/styles/` or any component styles — it defines the token system,
the preset themes, the hard laws (including the roster chip-flood scar and
the fullscreen layer ladder), and the motion/performance rules.

## 🎨 Code style

4-space indent · single quotes · semicolons · trailing commas in multiline
literals. New systems get a banner comment explaining the **why** (crash
class, cache behavior), not just the what.

## 📮 Pull request checklist

- [ ] `npm test` green · `npm run lint` green
- [ ] `src/core/**` changes synced: `npm run check:den-sync` → `SYNC OK: all 45`
- [ ] New/changed pure engines have test coverage
- [ ] No new deps (or an accepted issue justifies them)
- [ ] No build artifacts committed
- [ ] CLA signed (first PR only)

## 📜 License

By contributing, you agree that your contributions are distributed under
[AGPL-3.0-or-later](https://github.com/ProjectMIKA/GachaChat/blob/main/LICENSE) and covered by the [CLA](https://github.com/ProjectMIKA/GachaChat/blob/main/CLA.md).