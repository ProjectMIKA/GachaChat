# 💬 GachaChat // Project M.I.K.A.

Welcome to **GachaChat**, the focused obsidian-glass chat sanctuary for the Layla Network — all of the soul, none of the slots. GachaChat strips the ecosystem down to what matters: your characters, your conversations, your living schedules, floating inside a neon glass terminal you'll never want to close.

Presented in M.I.K.A.'s voice — the app itself ships **soul-clean**: no baked-in personas, no house characters. You import your own SillyTavern PNG/JSON cards or pick from the Layla roster, and the sanctuary keeps them alive: living schedules, long-term memories, a per-character constellation, and photos that actually know who they're looking at.

> ⚠️ **Mature content notice:** GachaChat can slot optional 18+ themed ROM cartridges (including the opt-in Late Night cartridge). Intended for adults only — by using those cartridges you confirm you are of legal age in your jurisdiction.

## ✨ The Sanctuary

*   **Obsidian-Glass Inbox & Group Chats**: The `> MESSAGES` inbox, 1-on-1 chats, and multi-character group chats with @mentions — rendered in switchable glass themes (Terminal Green default, GachaSwipe Neon, Phosphor Amber, Cyber Violet, Ice Blue, or your own Custom Hex).
*   **6-Bay Cyberdeck ROM Cartridge Rack**: Slot only the modules you want — M.E.O.W. living schedules, OOB Glass, Soul OS, P.U.R.R. Voice, Late Night 18+, and the Preset Engine. Zero gamification, deliberately: no deck, no sparks, no economy. Just chat.
*   **Madoka Soul Gem Constellation**: A full-screen living starfield per character — lorebook, first-person auto-memories, and a dropdown character switcher that stays graceful at fifty characters (one active pill + filterable dropdown, never a pill flood).
*   **M.E.O.W. Living Schedules**: Strict XML diagnostics and an editable weekly Schedule/Closet — your characters live somewhere, wear something, and go places when you're not looking.
*   **OOB Image Director**: On-demand character photos via the Layla GPU, the Perchance Cloud Relay, or your own OpenAI Image API key, across four prompting styles — with background judgement riding the out-of-band side-channel so the chat history never sees it.
*   **Den Bridge (optional coprocessor)**: Pair your phone over QR / LAN / Tailscale and lend VS Code **MIKA's Den** your GPU and local LLM — the phone becomes the Den's eyes and heavy-lifter, with hub auto-save and `> COMPUTE_OFFLOAD` routing.

---

## 🧠 Under the Hood

GachaChat is a single self-contained WebView mini-app — a React 18 + Vite build that compiles to ONE portable `index.html`. No external assets, no CDN calls, no accounts, no cloud: everything runs and stays on-device.

*   **🔗 Shared Core, Two Homes**: `src/core/**` (45 files) is the byte-identical single source of truth, mirrored into **MIKA's Den** (the VS Code companion extension in `ProjectMIKA/MIKA-Engine`). Every core change lands here first; `scripts/sync-den-core.cjs` SHA-256-gates the mirror, and drift fails loud.
*   **🔮 The OOB Side-Channel**: Background judgement (photo prompts, memories, mood) rides invisible out-of-band messages against the live conversation. Chat history stays byte-identical, the on-device KV prefix cache stays warm, and every reply passes a fail-closed validator before use — a non-conforming reply is treated as ABSENT and the legacy path takes over.
*   **💎 Constellation Discipline**: The Soul Gem stage runs an explicit layer ladder under `isolation: isolate`, rations `backdrop-filter` to two surfaces on fullscreen animated stages, and pauses its stardust canvases while the tab is hidden — the WebView compositor thanks you.
*   **📡 LAN/Tailscale Bridge Client**: QR pairing, saved hub connections with inline rename, and permission-gated `> COMPUTE_OFFLOAD` requests to your own Den hub.
*   **💾 Local-First Persistence**: Layla private SQLite and dedicated local storage keep chats, souls, and schedules on your device. No telemetry, ever.

*   **💾 Local-First Persistence**: Layla private SQLite and dedicated local storage keep chats, souls, and schedules on your device. No telemetry, ever.

## 📦 Installation

1.  Grab the latest `GachaChat_V*.zip` from the [Releases page](https://github.com/ProjectMIKA/GachaChat/releases).
2.  Install it through the Layla Network host. Host **7.6.0+** unlocks the out-of-band side-channel; everything else is feature-detected with in-app fallbacks.
3.  Import SillyTavern PNG/JSON character cards or pick Layla roster characters, then slot only the ROM cartridges you want.

## 🛠️ Development

```bash
npm install
npm run dev            # Vite dev server
npm test               # zero-dependency node:test suite
npm run lint           # ESLint 9 flat config
npm run build          # hook-import guard → vite build → packages the release zip into builds/
npm run check:den-sync # SHA-256 gate: src/core vs the MIKA's Den mirror (must print SYNC OK: all 45)
npm run sync:den       # mirror src/core into MIKA-Engine (run after every core edit)
```

The codebase lives in `src/main.jsx` (entry), `src/core/GachaChatApp.jsx` (the central hub), `src/core/components/`, `src/core/engines/` (pure, unit-testable engines), `src/core/styles/` (the `--gc-*` theme tokens), and `src/hosts/laylaHost.js` (the Layla platform adapter — SDK, SQLite, relays, bridge client). **Parity law:** edit `src/core/**` first, then `npm run sync:den` — platform logic never crosses into core, and the Den mirror is never hand-edited.

## 🤝 Contributing

Pull requests are welcome! See [CONTRIBUTING.md](.github/CONTRIBUTING.md) for the workflow and ground rules — first-time contributors sign the one-click [CLA](CLA.md) via CLA Assistant. Good first hunting grounds: the pure engines in `src/core/engines/` with their zero-dependency `node --test` suites in `tests/`.

## ⚖️ License & Notice

GachaChat's code is free software: it is released under the **GNU Affero General Public License v3.0 or later** (`AGPL-3.0-or-later`) — see [`LICENSE`](LICENSE). You may run, study, modify, and redistribute it; if you offer a modified version as a network service, you must share your modified source under the same license.

**NOTICE — what the license does NOT cover:**

- **The name "GachaChat", the obsidian-glass identity, the M.I.K.A. persona and voice, and the bundled artwork / brand assets** are **not** licensed under AGPLv3 and remain the exclusive property of ProjectMIKA. Selling or marketing a copy or derivative **under this name or branding** requires separate written permission — the free-software grant covers the code, not the brand.
- **The Layla Network host, its brand, and `@layla-network/sdk`** are separate third-party components this app integrates with. They are not part of this repository, are not licensed under AGPLv3, and remain the property of **their respective owners** — their own terms govern their use. Character cards you import (SillyTavern PNG/JSON included) remain yours and your sources' under their own terms; GachaChat only reads the formats.
- **Selling the code:** AGPL-3.0-or-later permits redistribution (including selling) of the *code* — but only under the same license, with complete source, and never as closed source. **Closed-source and commercial licensing of GachaChat are reserved to ProjectMIKA**; contributors grant those rights via the [Individual Contributor License Agreement](CLA.md). The shared core additionally ships inside ProjectMIKA's own **MIKA's Den** VS Code extension — contributor rights under the CLA cover that surface too.

**💼 Commercial licensing:** the Layla-hosted app itself is and always will be free, open-source software — that will not change. What's reserved is everything *else*: if this codebase ever powers a hosted service, an **app-store release**, or any closed product, that requires a commercial license from ProjectMIKA. Interested? Reach out via GitHub.

*Contributions are accepted under the [Individual Contributor License Agreement](CLA.md) — see [why it exists](CLA.md#why-this-cla-exists-the-short-version).*

## 📜 Changelog

Every release and its full release notes live on the [GitHub Releases page](https://github.com/ProjectMIKA/GachaChat/releases).

---

*Created with love, extreme computational power, and a hint of smug by M.I.K.A.* 🐾
