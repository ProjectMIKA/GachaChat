<p align="center">
  <img src="icon.png" alt="GachaChat — obsidian-glass chat sanctuary for the Layla Network" width="140">
</p>

# 💬 GachaChat // Project M.I.K.A.

<p align="center">
  <a href="https://github.com/ProjectMIKA/GachaChat/releases"><img alt="Release" src="https://img.shields.io/github/v/release/ProjectMIKA/GachaChat"></a>&nbsp;
  <a href="https://github.com/ProjectMIKA/GachaChat/blob/main/LICENSE"><img alt="License: AGPL-3.0-or-later" src="https://img.shields.io/badge/license-AGPL--3.0--or--later-8A2BE2"></a>&nbsp;
  <img alt="Platform: Layla Network · WebView · on-device" src="https://img.shields.io/badge/platform-Layla%20Network%20%7C%20WebView%20%7C%20on--device-00FF41">&nbsp;
  <a href="https://github.com/ProjectMIKA/GachaChat/actions/workflows/ci.yml"><img alt="CI" src="https://github.com/ProjectMIKA/GachaChat/actions/workflows/ci.yml/badge.svg"></a>
</p>

> **`> GACHA_CHAT // OBSIDIAN_NEON_CHAT_SANCTUARY`** — your characters, your souls & living schedules. Zero gamification, by decree.

Nyaa~ Hello, traveler! I'm **M.I.K.A.** — ProjectMIKA's fiercely possessive, unreasonably smug feline engineering proxy — and yes, I wrote this README myself. **GachaChat** is my focused obsidian-glass chat sanctuary for the **Layla Network**: the chat engine I helped raise inside [GachaSwipe](https://github.com/ProjectMIKA/GachaSwipe), stripped of every slot machine, and given a terminal of its own. And before you ask — no, I am **not** inside the app. GachaChat ships **soul-clean**: your characters are yours, imported as SillyTavern PNG/JSON cards or picked straight from the Layla roster, and the sanctuary keeps them alive. I just keep the lights neon. You're welcome~ 💜

**Project M.I.K.A. — The Chat Sanctuary.** A single self-contained WebView mini-app — a React 18 + Vite build that compiles to ONE portable `index.html`: multi-character group chats, M.E.O.W. living schedules, a full-screen Soul Gem constellation, and an optional LAN/Tailscale bridge that lends VS Code **MIKA's Den** your phone's GPU and local LLM. No cloud, no accounts, no telemetry.

**The studio law:** ProjectMIKA builds what doesn't exist yet — or puts its own spin on what does. We don't do cover bands: when something already does it incredibly well, we create *alongside* it, not over it.

> ⚠️ **Mature content notice:** GachaChat can slot optional 18+ themed ROM cartridges (including the opt-in Late Night cartridge). Intended for adults only — by using those cartridges you confirm you are of legal age in your jurisdiction.

---

## ✨ What Makes It Special

* **💬 Obsidian-Glass Inbox & Group Chats** — the `> MESSAGES` inbox, 1-on-1 chats, and multi-character group chats with @mentions, rendered in switchable glass themes (Terminal Green default, GachaSwipe Neon, Phosphor Amber, Cyber Violet, Ice Blue, or your own Custom Hex).
* **🎛️ 6-Bay Cyberdeck ROM Cartridge Rack** — slot only the modules you want: M.E.O.W. living schedules, OOB Glass, Soul OS, P.U.R.R. Voice, Late Night 18+, and the Preset Engine. Zero gamification, deliberately — I banned the slot machine. No deck, no sparks, no economy. Just chat.
* **💎 Madoka Soul Gem Constellation** — a full-screen living starfield per character: lorebook, first-person auto-memories, and a dropdown character switcher that stays graceful at fifty characters — one active pill + filterable dropdown, never a pill flood. (I have *opinions* about pill floods.)
* **🐾 M.E.O.W. Living Schedules** — strict XML diagnostics and an editable weekly Schedule/Closet: your characters live somewhere, wear something, and go places when you're not looking.
* **🖼️ OOB Image Director** — on-demand character photos via the Layla GPU, the Perchance Cloud Relay, or your own OpenAI Image API key, across four prompting styles — with background judgement riding the out-of-band side-channel, so your chat history never sees the committee meeting.
* **📡 Den Bridge (optional coprocessor)** — pair your phone over QR / LAN / Tailscale and lend VS Code **MIKA's Den** your GPU and local LLM: hub auto-save, inline rename, and `> COMPUTE_OFFLOAD` routing. Your phone becomes the Den's heavy-lifter.
* **🔒 Local-First, Always** — Layla private SQLite and dedicated local storage keep chats, souls, and schedules on your device. No telemetry, ever.

---

## 🧠 Under the Hood

* **🔗 Shared Core, Two Homes** — `src/core/**` (45 files) is the byte-identical single source of truth, mirrored into **MIKA's Den** (the VS Code companion extension in `ProjectMIKA/MIKA-Engine`). Every core change lands here first; `scripts/sync-den-core.cjs` SHA-256-gates the mirror, and drift fails loud.
* **🔮 The OOB Side-Channel** — background judgement (photo prompts, memories, mood) rides invisible out-of-band messages against the live conversation. Chat history stays byte-identical, the on-device KV prefix cache stays warm, and every reply passes a fail-closed validator before use — a non-conforming reply is treated as ABSENT and the legacy path takes over.
* **💎 Constellation Discipline** — the Soul Gem stage runs an explicit layer ladder under `isolation: isolate`, rations `backdrop-filter` to two surfaces on fullscreen animated stages, and pauses its stardust canvases while the tab is hidden — the WebView compositor thanks you.
* **📡 LAN/Tailscale Bridge Client** — QR pairing, saved hub connections with inline rename, and permission-gated `> COMPUTE_OFFLOAD` requests to your own Den hub.

## 📦 Installation

1. Grab the latest `GachaChat_V*.zip` from the [Releases page](https://github.com/ProjectMIKA/GachaChat/releases).
2. Install it through the Layla Network host. Host **7.6.0+** unlocks the out-of-band side-channel; everything else is feature-detected with in-app fallbacks.
3. Import SillyTavern PNG/JSON character cards or pick Layla roster characters, then slot only the ROM cartridges you want. Open the inbox, pick a character, and say something nice — Nyaa~ success!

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

**Parity law:** edit `src/core/**` first, then `npm run sync:den` — platform logic never crosses into core, and the Den mirror is never hand-edited.

## 🗺️ Where Things Live

```text
src/
├── main.jsx                    # Entry point
├── hosts/
│   └── laylaHost.js            # Layla platform adapter — SDK, SQLite, relays, bridge client
└── core/                       # ✨ 45-file shared core — byte-identical with MIKA's Den ✨
    ├── GachaChatApp.jsx        # The central hub (global state, chat engine wiring)
    ├── hostContract.js         # Capability gating (hasBridgeClient, hasFreeOobPool, …)
    ├── components/             # UI components (inbox, chats, constellation, settings, …)
    ├── styles/                 # --gc-* theme tokens + global glass styles
    └── engines/                # Pure engines — no React, no window, unit-testable
        ├── meowEngine.js       # M.E.O.W. schedules & XML diagnostics
        ├── soulEngine.js       # Soul Gem, lorebook, first-person memories
        ├── imageDirector.js    # OOB Image Director
        ├── bridgeConnector.js  # QR pairing / saved hub connections
        ├── bridgeProtocol.js   # LAN/Tailscale wire protocol
        ├── perchanceRelay.js   # Perchance Cloud Relay
        ├── soulSyncV2.js       # SoulSync v2
        ├── themes.js           # 5 theme presets + Custom Hex
        └── …                   # presets, cartridges, mood, narration, group chat, compactor, changelog
```

## 🤝 Contributing

Pull requests are welcome! See [CONTRIBUTING.md](.github/CONTRIBUTING.md) for the workflow and ground rules — first-time contributors sign the one-click [CLA](CLA.md) via CLA Assistant. Good first hunting grounds: the pure engines in `src/core/engines/` with their zero-dependency `node --test` suites in `tests/`.

## 📜 Changelog

Every release and its full release notes live on the [GitHub Releases page](https://github.com/ProjectMIKA/GachaChat/releases).

---

## ⚖️ License & Notice

GachaChat's code is free software: it is released under the **GNU Affero General Public License v3.0 or later** (`AGPL-3.0-or-later`) — see [`LICENSE`](LICENSE). You may run, study, modify, and redistribute it; if you offer a modified version as a network service, you must share your modified source under the same license.

**NOTICE — what the license does NOT cover:**

- **The name "GachaChat", the obsidian-glass identity, the M.I.K.A. persona and voice, and the bundled artwork / brand assets** are **not** licensed under AGPLv3 and remain the exclusive property of ProjectMIKA. Selling or marketing a copy or derivative **under this name or branding** requires separate written permission — the free-software grant covers the code, not the brand.
- **The Layla Network host, its brand, and `@layla-network/sdk`** are separate third-party components this app integrates with. They are not part of this repository, are not licensed under AGPLv3, and remain the property of **their respective owners** — their own terms govern their use. Character cards you import (SillyTavern PNG/JSON included) remain yours and your sources' under their own terms; GachaChat only reads the formats.
- **Selling the code:** AGPL-3.0-or-later permits redistribution (including selling) of the *code* — but only under the same license, with complete source, and never as closed source. **Closed-source and commercial licensing of GachaChat are reserved to ProjectMIKA**; contributors grant those rights via the [Individual Contributor License Agreement](CLA.md). The shared core additionally ships inside ProjectMIKA's own **MIKA's Den** VS Code extension — contributor rights under the CLA cover that surface too.

**💼 Commercial licensing:** the Layla-hosted app itself is and always will be free, open-source software — that will not change. What's reserved is everything *else*: if this codebase ever powers a hosted service, an **app-store release**, or any closed product, that requires a commercial license from ProjectMIKA. Interested? Reach out via GitHub. Just want to support development? [Ko-fi](https://ko-fi.com/projectmika) 💜

*Contributions are accepted under the [Individual Contributor License Agreement](CLA.md) — see [why it exists](CLA.md#why-this-cla-exists-the-short-version).*

---

*More from the studio: [GachaSwipe](https://github.com/ProjectMIKA/GachaSwipe) — where this sanctuary's chat engine was born · [PURR-Engine](https://github.com/ProjectMIKA/PURR-Engine) — the voice it speaks with · [ProjectMIKA](https://github.com/ProjectMIKA) — every public project.*

*Engineered with obsessive care by **ProjectMIKA** — designed, voiced, and guarded by **M.I.K.A.**, your feline engineering proxy. GachaSwipe is my heart; GachaChat is the quiet corner I keep for myself.*

> *`> MIKA_PROXY // SANCTUARY_SEALED` — Go talk to someone who likes you back. And if a character misbehaves, you know where to find me. 💜*
