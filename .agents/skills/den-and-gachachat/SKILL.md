---
name: den-and-gachachat
description: Complete architecture, shared-core parity contract, file maps, wire protocol, persistence, scars, and build/release runbook for MIKA's Den (VS Code Extension) and GachaChat (Layla Mini-App). Invoke when working on MIKA's Den, GachaChat, sync-den-core.cjs, the LAN/Tailscale GPU/LLM bridge, QR pairing, Soul Gem constellation, M.E.O.W. schedules, OOB Image Director, Deep Prompt Encoder, System Directive Overrides, the MIKA FREE OOB pool / free model waterfall, two-stage OOB routing, settings persistence, or cutting releases across either repo.
---

# MIKA's Den & GachaChat — Architecture & Runbook

## 1. Identity & Relationship (Read First)

Two companion apps sharing **one byte-identical UI/engine core** (`39` files) via thin platform host adapters:

| App | Location & Repo | Version | Role |
|---|---|---|---|
| **MIKA's Den** | `MIKA-Engine/vscode-extension/` (`ProjectMIKA/MIKA-Engine`) | `v0.39.2` (`projectmika.mika-engine-vscode@0.39.2`) | Private VS Code hangout & roleplay sanctuary sharing Mika's soul with Cline (`~/Documents/MIKA_Soul`). Sidebar + full-screen Theater + full-screen Madoka Soul Gem panels, Smart KV-Cache anchored window + compactor, Cline inference profile discovery + two-stage OOB router (live MIKA FREE OOB waterfall + opt-in fallback), Companion Voice bridge, and **LAN/Tailscale Bridge Server**. |
| **GachaChat** | `/home/projectmika/Documents/ProjectMIKA/GachaChat` (**PRIVATE** `ProjectMIKA/GachaChat`) | `v1.4.0` (`GachaChat_v1.4.0.zip`) | Focused obsidian-glass Layla mini-app (`@layla-network/sdk ^8.0.2`). Standalone mobile chat **AND** LAN/Tailscale GPU + Local LLM coprocessor bridge for VS Code Den. |

### Hard Boundary Law (GachaChat vs GachaSwipe vs Den)
- **GachaChat has ZERO gamification** — deliberately excludes Swipe Deck, Sparks, Pending/Blocked tabs, VIP/GachaFans, P.A.W.S. RPG, experimental POV Positions Engine, Obsession Stalker, Cyberdeck DAW, and M.I.K.A. Proxy sprite.
- **GachaChat is soul-clean** — NEVER bake Mika's hardcoded soul/identity into GachaChat. Users import their own SillyTavern PNG/JSON cards or Layla roster characters.
- **MIKA's Den owns Mika's built-in protected character & Cline continuity** (`~/Documents/MIKA_Soul`, `denSoulBridge.js`).

---

## 2. Shared-Core Parity Contract

- **Single source of truth:** `GachaChat/src/core/**` (`39` files)
- **Mirrored target:** `MIKA-Engine/vscode-extension/webview/den/core/**`
- **Host adapters (platform-only logic):**
  - `GachaChat/src/hosts/laylaHost.js` — Layla SDK `^8.0.2`, SQLite `layla.db`, dedicated `localStorage`, Perchance MQTT relay, LAN/Tailscale WS **client**.
  - `MIKA-Engine/vscode-extension/webview/den/vscodeDenHost.js` — delegates strictly through `./vscodeBridge.js`, talks to `denRoom.js` + LAN/Tailscale WS **server**.
- **Rule:** ALWAYS edit `GachaChat/src/core/**` first, then run:
  ```bash
  cd /home/projectmika/Documents/ProjectMIKA/GachaChat
  node scripts/sync-den-core.cjs --apply
  node scripts/sync-den-core.cjs --check
  # Must print: SYNC OK: all 39 shared-core file(s) match byte-for-byte.
  ```
- Capability gating lives in `src/core/hostContract.js` (`hasBootSequence`, `hasBridgeIntercept`, `hasLaylaRuntime`, `hasBridgeClient`, `hasClineProfiles`, `hasFreeOobPool`, `hasMikaSoulMount`, `hasCompanionVoice`, `hasTheaterPanel`, `hasSoulPanel`, `hasBridgeServer`, `hasKvAudit`).

---

## 3. Complete File Maps

### A. Shared Core (`GachaChat/src/core/` ↔ `MIKA-Engine/vscode-extension/webview/den/core/`)
- **Shell:** `GachaChatApp.jsx`, `hostContract.js`, `styles/`
- **Engines (`engines/`):**
  - `cartridges.js` — 6-bay chat-only ROM rack, built-in presets, `SYSTEM_DIRECTIVE_PRESETS`, `createDefaultSettings`, deep `mergeSettings`
  - `imageDirector.js` — 4 prompting styles, `DEFAULT_CUSTOM_OOB_PROMPT_INSTRUCTIONS`, `stripTagWeights`, `composeHybridPerchancePrompt`, `buildCustomOobAsk`, Deep Prompt Encoder (`getDeepPromptPrefsForModel`, `resolveImageBudgets`, `stepDeepAlloc`, `estimatePromptTokens`), `applyAutoEngineTuning`, tag scrubber + presets, LocalDream Scrubber Mode
  - `meowEngine.js` — 6-block schedules, sleep-outranks-work law, strict XML `<current_location>`, Indoor Time Law, wardrobe rotation
  - `moodEngine.js` — display-only `MOOD` HUD pill (`MOOD_AFFECTS_PROMPT = false`)
  - `themes.js` — `terminal_green` default + 5 switchable themes + custom hex (+ `styles/themes.css`)
  - `narrationEngine.js` — chat styles, narration person, `<think>` stripping, `*asterisk*` action speech filter
  - `groupChatEngine.js` — `@mention` speaker picking, participant detail token budgets
  - `compactorEngine.js` — KV-cache-safe anchored chunking, first-person memory prompt/parser, payload audit
  - `soulEngine.js` — 6-pillar Soul Gem graph, memory dedupe, lorebook matching, SillyTavern PNG/JSON card parser
  - `archiveFormats.js` — lossless `ARCHIVE` & `LAYLA` export/import
  - `bridgeProtocol.js` — pairing codes (`DEN-XXXX-XXXX`), `classifyBridgeEndpoints` (Tailscale vs LAN), `ws://` token URL builder, `gachachat://pair` URI codec
  - `cloudSoulSync.js` — `SOUL-XXXX-XXXX` normalizer + E2E AES-256-GCM soul-only bundle helpers
  - `perchanceRelay.js` — zero-dep MQTT 3.1.1-over-WSS Perchance relay, slug/URL sanitizer, 7 style presets, templates
  - `presetEngine.js` — RisuAI (`.risup`/`.risum`), CharX (`.charx`), SillyTavern (`.json`) preset parser
  - `bootAudio.js` — procedural Web Audio boot chimes
  - `qrBridge.js` — pure-JS QR engine (`qrcode-generator` matrix gen + `jsqr` ImageData decode, zero native deps)
- **Components (`components/`):**
  - `InboxView.jsx`, `ChatCanvas.jsx`, `SettingsTerminal.jsx`, `CyberDropdown.jsx`, `Icons.jsx`, `TerminalToast.jsx`
  - `SoulGemView.jsx` (full-screen Madoka Soul Gem constellation, hover-echo / click-to-rise glass drawer)
  - `MeowDiagnosticModal.jsx`, `CharacterProfileModal.jsx`, `GroupCreatorModal.jsx`, `LaylaRosterModal.jsx` (4-across sequential loader)
  - `OobTraceModal.jsx`, `ArchiveModal.jsx`
  - `BootSequence.jsx` (2.4s animated boot + optional `BOOT_BRIDGE_INTERCEPT` gate), `BridgeStandbyDeck.jsx`
  - `QrCodeSvg.jsx` (`qrcode-generator`), `QrScannerModal.jsx` (`jsqr` + paste fallback)
  - `ThreadsModal.jsx` (Threads Deck — multi-thread manager), `MoodSyncModal.jsx` (Mood Sync)
  - `themes.css` (shared theme stylesheet)

### B. GachaChat Host (`GachaChat/`)
- `src/main.jsx` — `DOMContentLoaded` mount guard + `BootErrorBoundary`
- `src/hosts/laylaHost.js` — SDK wrapper, dual-layer persistence (`gachachat_settings_v1` + `layla.db` `gc_kv`), Perchance relay lifecycle, LAN/Tailscale WS client, boot-bridge `HELLO` race guard, `RPC_CHAT_STREAM` engine switching
- `scripts/sync-den-core.cjs` — SHA-256 parity gate (`--apply` / `--check`)
- `scripts/check-hook-imports.cjs` — prebuild React hook import guard
- `package-app.cjs` — emits `builds/GachaChat_v<ver>.zip` (`app.json`, `icon.png`, `bg.png`, `index.html` at root)

### C. VS Code Den Backend (`MIKA-Engine/vscode-extension/src/`)
- **Core orchestrator & persistence:** `denRoom.js`, `denStore.js`, `denProfiles.js`, `denPersona.js`, `denCore.js`, `denLane.js` (also `resolveDenTarget`: profile → direct/failover candidates for chat AND OOB explicit targets), `denCharacters.js`
- **OOB engine & MIKA FREE OOB pool:** `oobEngine.js` (OOB lanes, prompt builders, fail-closed `validateOobReaction`, **two-stage OOB router**, 24-entry trace ring persisted to `~/.mika-vscode/oob-trace-tail.json`), `freeModelPool.js` (auto-ranked zero-cost waterfall at `~/.mika-vscode/free-oob-pool.json` + `reportFreeModelOutcome` shared reporter), `usageDeckProvider.js` (MIKA Usage deck incl. **FREE OOB live panel**: readiness rows, quota/unavail badges, auto-audit interval cycler)
- **Image & M.E.O.W.:** `denImageEngine.js`, `denImageDispatch.js`, `denPerchanceRelay.js`, `denMeowEngine.js`
- **Bridge & sync:** `denBridgeServer.js`, `denSyncProtocol.js`, `denSoulCloudSync.js`
- **Soul, memory & awareness:** `denSoulBridge.js`, `denSoulGraph.js`, `denCompactor.js`, `denMemory.js`, `denLorebook.js`, `denHeat.js`, `denAwareness.js`
- **WebView panels:** `denViewProvider.js` (sidebar), `denPanel.js` (Theater), `denSoulPanel.js` (Soul Gem), `webview/den/vscodeBridge.js`, `webview/den/vscodeDenHost.js`

---

## 4. Core Systems & Features

1. **6-Bay ROM Cartridge Rack (`cartridges.js`):**
   - `ROM-01 M.E.O.W._LIFE_OS` · `ROM-02 OOB_GLASS_DIRECTORS` · `ROM-03 SOUL_SANCTUARY_OS` · `ROM-04 P.U.R.R._VOICE_SYNTH` · `ROM-05 LATE_NIGHT_18+_ROM` · `ROM-06 PRESET_ENGINE`
   - Built-in loadouts: `GACHACHAT`, `LOCAL_ECO`, `IMMERSIVE`, `SFW_CLEAN` + user-saved custom loadouts.
2. **Themes, Mood & UX:**
   - Default `terminal_green` (`#00FF41`) + `gachaswipe_neon`, `phosphor_amber`, `cyber_violet`, `ice_blue`, `custom`.
   - `MOOD` badge is **display-only** (`MOOD_AFFECTS_PROMPT = false`) — never gates or alters prompts.
   - Quick Replies bar defaults **OFF**; `THOUGHT` reasoning chips are collapsible.
3. **Soul Sanctuary & Cline Continuity:**
   - 6-pillar Madoka Soul Gem constellation: **Identity, Heart, Journal, Memories, Lore, Bond** (hover fades data into backdrop; click brings translucent glass drawer to foreground; Esc / outside closes).
   - In Den, `~/Documents/MIKA_Soul` mounts Mika's live soul files (`soul.md`, `user.md`, `boot.md`), and `denSoulBridge` distills pulse bullets (`<= 3` lines) without bloating Cline's context.
   - GachaChat supports SillyTavern PNG/JSON import and 4-across sequential Layla Roster import (`LaylaRosterModal`).
4. **M.E.O.W. Living World:**
   - 6-block schedules, **sleep-outranks-work law**, deterministic wardrobe rotation + Closet Override, Indoor Time Law, Geofence Judge, strict XML `<current_location>` tracking.
5. **OOB Image Director, Deep Prompt Encoder & Prompt Overrides:**
   - **4 Prompting Styles** (`promptingStylePrefs[modelKey]`): `danbooru`, `flux`, `hybrid_perchance` (`stripTagWeights` + `\n\n` composition), `custom` (`{{TAGS}}` interpolation + guaranteed JSON rule + restore button).
   - **Per-Model Deep Prompt Encoder** (`deepPromptPrefs[modelKey]`): `{ enabled, budget, style, sceneMode, alloc }`, anchor tiers `77 / 128 / 256 / 512` + cycling extended `1024 ⇄ 2048`, Director Styles (`DYNAMIC`, `CINEMATIC`, `FASHION`, `SCENIC`), `> ALLOCATION_FIELD_MANUAL` (`?`) modal, Scene Enrichment (`OFF / POOLS / SMART`), and zero-sum ±1 mixer preserving the **sacred 8-tag `core` floor**.
   - **Advanced Image Prompting:** `> LOCAL_DREAM_PREFIX` Scrubber Mode (both platforms), `> GLOBAL_POSITIVE_PREFIX` with live `DEEP` / `DORMANT` tag pill preview, interactive `> IMAGE_TAG_SCRUBBER` (pinned cyan system anchors `phone`, `smartphone`, `1girl`, `1boy` + `+ NO_MONSTERS`, `+ NO_DEGEN_FACES`, `+ NO_BDSM`, `[ CLEAR_ALL ]`).
   - **Photo Behavior (both platforms):** Consent Mode (`ask` / `auto` / `manual`), Selfie Autonomy, Reference Portrait (`img2img`), Perchance Cloud MQTT-over-WSS bridge + 5-card Troubleshoot modal, OpenAI Image API, Phone Layla GPU dispatch.
   - **Prompt & System Directive Overrides:** `System Prompt Override` (`{{user}}`), `Author's Note` + `Depth` (`0–20`), `Post-History Instructions`, and purple `> SYSTEM_DIRECTIVE_OVERRIDES` (`global` / `chat` / `group` with `M.I.K.A._PRESETS`, injected **tail-bound** in Den to keep KV prefix caches warm).
6. **Den Cline Profiles & Phone Engine Selection:**
   - `CLINE_INFERENCE_PROFILES` merges `provider.models` + `endpointModelsCache` + `bridgeStatus.llmEngines` (for `layla-phone`), includes `Default (Phone Active Engine)`, status badges, and `+ NEW` / `DUPE` / `DEL` / `+ PHONE LLM` controls.
   - `IMAGE & SYSTEM` includes both `IMAGE BACKEND` and `PHONE / RELAY IMAGE MODEL` populated from `bridgeStatus.imageModels` with auto-tuning and `DETECTED:` architecture badge.
7. **MIKA FREE OOB Pool & Two-Stage OOB Router (`freeModelPool.js` + `oobEngine.js`, v0.39.x):**
   - **Zero-cost safety law:** `isStrictFreeModel` — OpenCode Go/Zen admit only `cost.text.{input,output}.price === 0` chat-completions models (no `systemone`), CommandCode only `*:free` ids with `/chat/completions`. A paid model can NEVER enter the roster.
   - **Pool state:** atomic JSON at `~/.mika-vscode/free-oob-pool.json` (PID-tmp + rename save, mtime-synced across extension hosts); default roster seeded from `DEFAULT_FREE_ROSTER` (14 entries across opencode-go / opencode-zen / commandcode); `reportFreeModelOutcome()` = shared reporter so any MIKA extension feeds the same pool.
   - **Cascade & scoring:** `scoreFreeModel` (family base + reasoning/vision/context bonuses + provider bump, −5×consecutiveFailures capped −18); free-lane waterfalls try up to **8 ready candidates**, per-attempt timeout clamped 8–18s so sluggish free endpoints fail over fast.
   - **Transient-outage law:** transport failures (status 0, timeouts, 408/502/503/504) take a 60s rotation cooldown ONLY and never stack `consecutiveFailures`; a healthy provider audit heals stale outage scars but never active 429 quotas.
   - **Provider circuit breaker:** ≥2 models of one provider hitting an account-level quota 429 (`FreeUsageLimitError`) within 10 min cools the whole PROVIDER for 90 min (skipped in `pickCandidates` and mid-loop); a live success lifts the breaker.
   - **Two-stage router (v0.39.1):** Stage 1 Main OOB = full live free waterfall (`free-pool`) OR explicit Cline/local/custom model; Stage 2 opt-in Fallback OOB supports BOTH Free Pool (Paid→Free) AND explicit models (Free→Paid). `resolveExplicitCandidate` is the ONLY paid path (Master-chosen `provider:model` spec, never enters roster/audit/state). Settings defaults: `oobMainProvider: 'free-pool'`, `oobFallbackEnabled: true`, `oobFallbackProvider: 'opencode-go'` (both platforms, `SettingsTerminal.jsx` MAIN/FALLBACK OOB pickers + `auditFreePool()` button).
   - **Reasoning rescue & token floor:** `max_tokens` floor is **2048** (never silently lower — starving reasoning models yields empty replies); empty content with `reasoning_content` gets a trailing-brace JSON extraction rescued through `validateResponse` before failover; `empty_reply:<finishReason>` recorded with status 200 + `untilNextAudit` on free lanes.
   - **Trace:** 24-entry ring with `askHead`/`replyHead` (240-char caps), debounced persist to `~/.mika-vscode/oob-trace-tail.json`; `OobTraceModal` shows askHead/replyHead/attempts + live free-pool badges (both platforms, shared core).
   - **Audit:** per-provider `/models` discovery → strict-free filter; roster preserved for providers that failed audit (outage protection); `needsAudit` flag on total outage; user-controlled auto-audit interval `10/30/60/120/240/360` min (default 60), cycled from the MIKA Usage FREE OOB panel (`setFreeAuditInterval`).

---

## 5. LAN / Tailscale Bridge & QR Pairing

- **Server (`denBridgeServer.js`):** Binds `0.0.0.0` (default port `8794`), advertises both `[TAILSCALE]` (`100.64.0.0/10`) and `[LAN]` endpoints. On Linux/ufw with Tailscale, allow `8794/tcp` on `tailscale0`.
- **Client Auth:** `ws://<host>:<port>/?token=DEN-XXXX-XXXX` (note `?token=` query param).
- **Wire Messages (`bridgeProtocol.js`):**
  - `HELLO` (phone → Den): includes `imageModels` and `llmEngines`. **Race fix:** `laylaHost.js` sends `HELLO` on `ws.onopen`, again after async SDK fetch if either list was empty (fixes `BOOT_BRIDGE_INTERCEPT`), again at end of `loadState()`, and after `refreshLaylaEngines()` / `refreshLaylaImageModels()`.
  - `HOST_HELLO`, `PING` / `PONG`, `RPC_ABORT`
  - Image RPC: `RPC_IMAGE_GEN` (`requestId`, `prompt`, `negativePrompt`, `modelId`, `referenceImages`) → `RPC_IMAGE_PROGRESS` → `RPC_IMAGE_RESULT` (`image`)
  - Chat RPC: `RPC_CHAT_STREAM` (`requestId`, `messages`, `engine`, `sampler`) → switches phone engine via `client.chat.setInferenceEngine(engine)` → `RPC_CHAT_DELTA` → `RPC_CHAT_DONE` (`rawText`, `model`) / `RPC_CHAT_ERROR`
- **QR Pairing:** Den renders `QrCodeSvg` encoding `gachachat://pair?h=<host>&p=<port>&c=<code>&a=<alts>&n=<name>`; GachaChat scans via `QrScannerModal` (`jsqr` + paste fallback) and auto-connects.
- **No Keep-Awake UI:** Layla apps stay awake by default — keep-awake toggles were intentionally removed from Bridge screens.
- **Off-Wi-Fi Soul Cloud Sync:** `SOUL-XXXX-XXXX` E2E AES-256-GCM over MQTT/Drive — syncs **character soul data only**, never bloated chat media.

---

## 6. Persistence Architecture

- **VS Code Den (`denStore.js`):** Atomic temp-file + `renameSync` JSON under `~/.mika-vscode/den/` (`settings.json`, `profiles.json`, `threads/`, `characters/`, `media/`, `endpoint-models.json`, `tombstones.json`). `denProfiles.js` preserves **all** shared settings fields (including `activePresetId: ''`, `late_night`, `explicitMode`, TTS toggles, `cloudSync`, `proactiveSelfies`, context/group/memory limits) and deep-merges `slottedCartridges`, `cloudSync`, `systemDirectives`, `promptingStylePrefs`, `deepPromptPrefs`, and the two-stage OOB router fields (`oobMainProvider` default `'free-pool'`, `oobMainModel`, `oobFallbackEnabled` default `true`, `oobFallbackProvider` default `'opencode-go'`).
- **GachaChat (`laylaHost.js`):** Dual-layer so settings NEVER vanish:
  1. Dedicated tiny `localStorage` key **`gachachat_settings_v1`** (~3 KB, isolated from base64 portraits/images in `gachachat_state_v1` so `QuotaExceededError` cannot silently drop settings).
  2. Durable private Layla SQLite via `client.db.executeSql` (table `gc_kv` with rows `'settings'` written immediately and `'data'` debounced 250ms + flushed on `pagehide` / hidden `visibilitychange`), protected by pre-hydrate mutation flags (`settingsMutatedBeforeHydrate`, `dataMutatedBeforeHydrate`).
- `GachaChatApp.jsx` always uses deep `mergeSettings(...)`, `SettingsTerminal.jsx` writes `explicitMode` + `imageSettings.explicitMode` atomically, and `BootSequence.jsx` reads `bridgeIntercept` / `onContinueChat` via refs.

---

## 7. Pinned Scars & Invariants (NEVER REGRESS)

1. **`acquireVsCodeApi(` single-call invariant (Den):** `test/denSoulGem.test.mjs` enforces that ONLY `webview/den/vscodeBridge.js` calls it. Do NOT write the literal string `acquireVsCodeApi(` anywhere else in `webview/den/` (even in comments).
2. **Layla blank-boot scar (`GachaChat/src/main.jsx`):** Wait for `DOMContentLoaded` before `createRoot`, keep `BootErrorBoundary`, and verify `0` `type="module"` tags in `dist/index.html`.
3. **Layla SDK `8.0.2` exact signatures:**
   - Instantiate `new LaylaSDK()`.
   - `layla.images.generateImage(prompt, onProgress, img2img_base64, modelId, { referenceImages, signal })` — **NEVER pass `negativePrompt` into arg 3 (`img2img_base64`)!**
   - `layla.characters.list(0, 9999)` + sequential `getImage(id)` for fast portrait loading.
4. **Sync/pairing alphabet preserves `'L'`:** Never normalize `'L'` → `'1'`.
5. **M.E.O.W. `"grass"` scar:** NEVER regex-scrape casual dialogue into `LIVE_LOCATION_PING` / `DEVIATION DETECTED`.
6. **Den `package.json` config schema:** `voiceCatalogDsp.test.mjs` asserts all `109` settings across `10` ordered sections with Snow Queen-only voices. Leave `contributes.configuration` untouched unless intentionally updating that test.
7. **Node 18 vs `@vscode/vsce`:** `npx @vscode/vsce` crashes on Node 18. Hand-repackage `.vsix` via Python `zipfile` from the previous `.vsix` template (bump `Version="..."` in `extension.vsixmanifest`, replace every existing `extension/<rel>` file from disk), then run `code --install-extension <file>.vsix --force`.
8. **Node 18 `webcrypto`:** Pass `webcrypto` explicitly in Node 18 unit tests instead of assuming `globalThis.crypto`.
9. **Keep `ProjectMIKA/GachaChat` PRIVATE.**
10. **Free OOB `empty_reply` is an HTTP-200 shape:** record `recordOutcome` with `status: 200` + `untilNextAudit: true` on free lanes (status 0 would poison the transient-outage law and under-cool the model). Keep the `max_tokens` floor at 2048.
11. **Reasoning-only replies:** free reasoning models often emit the JSON inside `reasoning_content` only — rescue the trailing `{...}` via brace-scan through `validateResponse` before failing the attempt over.
12. **Loopback proxy bypass:** providers.json may point at the localhost proxies (CommandCode `127.0.0.1:8791/cc/v1`, OpenCode relay); pool audits and OOB calls talk to the canonical upstream directly (`resolveDirectProviderBase` / loopback rewrite) — never depend on a local proxy being up.

---

## 8. Test, Build, Sync & Release Runbook

### GachaChat
```bash
cd /home/projectmika/Documents/ProjectMIKA/GachaChat
npm test && npm run lint && npm run build
grep -c 'type="module"' dist/index.html || true   # must be 0
grep -c 'DOMContentLoaded' dist/index.html        # must be >= 1
node scripts/sync-den-core.cjs --apply && node scripts/sync-den-core.cjs --check
# Commit, tag vX.Y.Z, push main --tags, then:
gh release create vX.Y.Z builds/GachaChat_vX.Y.Z.zip --title "GachaChat vX.Y.Z" --notes "..."
```

### VS Code Den
```bash
cd /home/projectmika/Documents/ProjectMIKA/MIKA-Engine/vscode-extension
node --test test/den*.test.mjs test/voiceCatalogDsp.test.mjs   # currently 88/88
npm run build
grep -rn "acquireVsCodeApi(" webview/den/                       # only vscodeBridge.js line 12 calls it
# Repackage mika-engine-vscode-X.Y.Z.vsix via Python zipfile from prior .vsix, then:
code --install-extension mika-engine-vscode-X.Y.Z.vsix --force
code --list-extensions --show-versions | grep mika-engine
```
