---
name: den-and-gachachat
description: Complete architecture, shared-core parity contract, file maps, wire protocol, persistence, scars, and build/release runbook for MIKA's Den (VS Code Extension) and GachaChat (Layla Mini-App). Invoke when working on MIKA's Den, GachaChat, sync-den-core.cjs, the LAN/Tailscale GPU/LLM bridge, QR pairing, Soul Gem constellation, M.E.O.W. schedules, OOB Image Director, Deep Prompt Encoder, System Directive Overrides, the MIKA FREE OOB pool / free model waterfall, two-stage OOB routing, SoulSync v2, Smart QR / saved hub connections, `> COMPUTE_OFFLOAD`, Perchance Cloud Relay parity, the Full Memories Law, the SQLite Memory Vault / Memory Strata / Archive Drawer, the Living Soul wave (Typed Lorebook, Cast Sparks, Soul Birth Ceremony, Cross-Layer Recall Arbiter), the Matrix Optimizer (local Layla recovery, neural cadence, decision channel, memory hygiene), the Glass Dock HUD, settings persistence, or cutting releases across either repo.
---

# MIKA's Den & GachaChat — Architecture & Runbook

## 1. Identity & Relationship (Read First)

Two companion apps sharing **one byte-identical UI/engine core** (`61` files) via thin platform host adapters:

| App | Location & Repo | Version | Role |
|---|---|---|---|
| **MIKA's Den** | `MIKA-Engine/vscode-extension/` (`ProjectMIKA/MIKA-Engine`) | `v0.44.2` (`projectmika.mika-engine-vscode@0.44.2`, source committed `d9f7378`, VSIX installed locally — window reload pending; v0.43.6–0.44.2 = Hobbyist Clause + Living Soul + Matrix Optimizer + Glass Dock waves: hobby slots · Typed Lorebook · Cast Sparks · Soul Birth Ceremony · Cross-Layer Recall Arbiter · local Layla recovery · Reasoning Dial · frosted-glass dock) | Private VS Code hangout & roleplay sanctuary sharing Mika's soul with Cline (`~/Documents/MIKA_Soul`). Sidebar + full-screen Theater + full-screen Madoka Soul Gem panels, Smart KV-Cache anchored window + compactor, Cline inference profile discovery + two-stage OOB router (live MIKA FREE OOB waterfall + opt-in fallback), Companion Voice bridge, **SoulSync v2 + Smart QR hub auto-save + `> COMPUTE_OFFLOAD` router**, Perchance Cloud Relay parity, and **LAN/Tailscale Bridge Server** (CORS + PNA `/health`; standalone headless hub `scripts/mika-bridge-hub.mjs`). |
| **GachaChat** | `/home/projectmika/Documents/ProjectMIKA/GachaChat` (**PUBLIC** `ProjectMIKA/GachaChat` — flipped 2027-01-01) | `v1.7.2` (`GachaChat_v1.7.2.zip` 410K, release tag `v1.7.2` — https://github.com/ProjectMIKA/GachaChat/releases/tag/v1.7.2) | Focused obsidian-glass Layla mini-app (`@layla-network/sdk ^8.0.2`). Standalone mobile chat **AND** LAN/Tailscale GPU + Local LLM coprocessor bridge for VS Code Den. |

### Hard Boundary Law (GachaChat vs GachaSwipe vs Den)
- **GachaChat has ZERO gamification** — deliberately excludes Swipe Deck, Sparks, Pending/Blocked tabs, VIP/GachaFans, P.A.W.S. RPG, experimental POV Positions Engine, Obsession Stalker, Cyberdeck DAW, and M.I.K.A. Proxy sprite.
- **GachaChat is soul-clean** — NEVER bake Mika's hardcoded soul/identity into GachaChat. Users import their own SillyTavern PNG/JSON cards or Layla roster characters.
- **MIKA's Den owns Mika's built-in protected character & Cline continuity** (`~/Documents/MIKA_Soul`, `denSoulBridge.js`).

---

## 2. Shared-Core Parity Contract

- **Single source of truth:** `GachaChat/src/core/**` (`61` files)
- **Mirrored target:** `MIKA-Engine/vscode-extension/webview/den/core/**`
- **Host adapters (platform-only logic):**
  - `GachaChat/src/hosts/laylaHost.js` — Layla SDK `^8.0.2`, SQLite `layla.db`, dedicated `localStorage`, Perchance MQTT relay, LAN/Tailscale WS **client**.
  - `MIKA-Engine/vscode-extension/webview/den/vscodeDenHost.js` — delegates strictly through `./vscodeBridge.js`, talks to `denRoom.js` + LAN/Tailscale WS **server**.
- **Rule:** ALWAYS edit `GachaChat/src/core/**` first, then run:
  ```bash
  cd /home/projectmika/Documents/ProjectMIKA/GachaChat
  node scripts/sync-den-core.cjs --apply
  node scripts/sync-den-core.cjs --check
  # Must print: SYNC OK: all 61 shared-core file(s) match byte-for-byte.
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
  - `compactorEngine.js` — KV-cache-safe anchored chunking, first-person memory prompt/parser, payload audit, canonical memory formatter (`formatCanonicalMemoryText` / `isCanonicalMemoryFormat`)
  - `laylaMemorySync.js` — pure Layla LTM sync helpers: `resolveLaylaCharacterId` (explicit `laylaCharacterId` > `layla_` prefix strip > `''`) + `mergeLaylaAndLocalMemories` (deduped union)
  - `soulEngine.js` — 6-pillar Soul Gem graph, memory dedupe, lorebook matching, SillyTavern PNG/JSON card parser
  - `archiveFormats.js` — lossless `ARCHIVE` & `LAYLA` export/import
  - `bridgeProtocol.js` — pairing codes (`DEN-XXXX-XXXX`), `classifyBridgeEndpoints` (Tailscale vs LAN), `ws://` token URL builder, `gachachat://pair` URI codec
  - `cloudSoulSync.js` — `SOUL-XXXX-XXXX` normalizer + E2E AES-256-GCM soul-only bundle helpers
  - `perchanceRelay.js` — zero-dep MQTT 3.1.1-over-WSS Perchance relay, slug/URL sanitizer, 7 style presets, templates
  - `presetEngine.js` — RisuAI (`.risup`/`.risum`), CharX (`.charx`), SillyTavern (`.json`) preset parser
  - `bootAudio.js` — procedural Web Audio boot chimes
  - `qrBridge.js` — pure-JS QR engine (`qrcode-generator` matrix gen + `jsqr` ImageData decode, zero native deps)
  - `soulSyncV2.js` — 4-app SoulSync v2: AES-256-GCM (150k PBKDF2, v1 read compat) over MQTT-WSS; non-destructive union merge preserving full memories, dim echoes, journals, lorebooks + opaque `extensions.gachaswipe` / `extensions.den`
  - `bridgeConnector.js` — Smart auto-adjusting QR (`buildSmartPairingUri` multi-route lanes), `upsertBridgeConnection` auto-save (dedupe by id / host:port / pairing code; custom names survive via `preserveExistingName`), `renameBridgeConnection`
  - `soulIdentityAdapter.js` — zero-LLM deterministic `extractSoulIdentityCards()` (Soul Gem fuel without prompt bloat)
  - `identityEngine.js` — Soul Identity Extractor: one OOB LLM call extracts core appearance / Soul Gem / M.E.O.W. / wardrobe from the card (prompt builder + fail-closed parser; EXTRACTION ONLY — never rewrites bio/personality/greetings; garbage reply → `{ ok: false }` → character untouched)
  - `characterSafety.js` — `{{char}}` / `{{user}}` macro expansion + protected-soul guard (pure, zero-dep)
  - `mqttBridgeTransport.js` — 4-app E2E AES-256-GCM MQTT 3.1.1-over-WSS transport (directional hashed topics `mika-bridge/v1/<hex24>/h2m|m2h`, ≤40 KB encrypted chunking, fails closed if WebCrypto missing)
  - `platformDetect.js` — platform capability detection (layla / vscode / web)
   - `changelog.js` — in-app Getting Started & Changelog content
  - `lorebookEngine.js` — Typed Lorebook: sub-categories `canon` / `npc` / `location` / `episode`, whole-word regex, `secondaryKeys` AND logic, `sticky` / `cooldown` timers, 1-hop recursion
   - `recallArbiter.js` — Cross-Layer Recall Arbiter: dedupes Lorebook + a dedicated rare Journal slot + Memories under an 1800-char tail cap while preserving ALL stored entries; `<journal_ink>` intent extraction
   - `soulBirthEngine.js` — Soul Birth Ceremony: Portrait Studio (editable prompt + unlimited retakes) → LLM Soul Forging → bidirectional `linkedCharacterId` + reciprocal origin NPC Lore
   - `soulGrowthEngine.js` — Cast Sparks graduation (2 sightings → full NPC Lore), rolling NPC profiles with `[CO-STAR APPEARANCE LOCK]`, earned Growth Traits (max 6)
   - `neuralCadenceEngine.js` — typed-cadence stream telemetry (in-memory + 2s debounced persist): `getPrefillEstimate`, `estimateCacheHit`, `getEffectiveNeuralLinkTier`
   - `decisionChannel.js` — Decision Model wrapper (`layla.classifier.decision.make`: `locationReconcile`, `locationArbiter`, `moodTick`, `photoConsent`, `soulGrowthPregate`, `castPregate`); fail-closed ladder → OOB/legacy (see `oob-side-channel`)
   - `memoryHygiene.js` — manual confirm-gated LTM duplicate scan/purge (oldest kept)
- **Components (`components/`):**
  - `InboxView.jsx`, `ChatCanvas.jsx`, `SettingsTerminal.jsx`, `CyberDropdown.jsx`, `Icons.jsx`, `TerminalToast.jsx`
  - `SoulGemView.jsx` (full-screen Madoka Soul Gem constellation, hover-echo / click-to-rise glass drawer)
  - `MeowDiagnosticModal.jsx`, `CharacterProfileModal.jsx`, `GroupCreatorModal.jsx`, `LaylaRosterModal.jsx` (4-across sequential loader)
   - `OobTraceModal.jsx`, `ArchiveModal.jsx`, `DeleteConfirmModal.jsx`, `IdentityProcessModal.jsx`, `LaylaDesyncGuardModal.jsx`, `LaylaSyncOptionsModal.jsx`
  - `SoulBirthModal.jsx` (Soul Birth Ceremony flow — portrait retakes + Soul Forging)
  - `BootSequence.jsx` (2.4s animated boot + optional `BOOT_BRIDGE_INTERCEPT` gate), `BridgeStandbyDeck.jsx`
  - `QrCodeSvg.jsx` (`qrcode-generator`), `QrScannerModal.jsx` (`jsqr` + paste fallback)
  - `ThreadsModal.jsx` (Threads Deck — multi-thread manager), `MoodSyncModal.jsx` (Mood Sync)
  - `GuideModal.jsx` (Getting Started & Changelog guide modal)
  - `themes.css` (shared theme stylesheet)

### B. GachaChat Host (`GachaChat/`)
- `src/main.jsx` — `DOMContentLoaded` mount guard + `BootErrorBoundary`
- `src/hosts/laylaHost.js` — SDK wrapper, dual-layer persistence (`gachachat_settings_v1` + `layla.db` `gc_kv`), Perchance relay lifecycle, LAN/Tailscale WS client, boot-bridge `HELLO` race guard, `RPC_CHAT_STREAM` engine switching
- `scripts/sync-den-core.cjs` — SHA-256 parity gate (`--apply` / `--check`)
- `scripts/check-hook-imports.cjs` — prebuild React hook import guard
- `package-app.cjs` — emits `builds/GachaChat_v<ver>.zip` (`app.json`, `icon.png`, `bg.png`, `index.html` at root)

### C. VS Code Den Backend (`MIKA-Engine/vscode-extension/src/`)
- **Core orchestrator & persistence:** `denRoom.js`, `denStore.js`, `denProfiles.js`, `denPersona.js`, `denCore.js`, `denLane.js` (also `resolveDenTarget`: profile → direct/failover candidates for chat AND OOB explicit targets), `denCharacters.js`, `denVault.js` (SQLite WAL vault — `node:sqlite` capability-probed + fail-closed JSON fallback), `denGreetings.js`, `denGroupEngine.js`, `denScrubber.js`
- **OOB engine & MIKA FREE OOB pool:** `oobEngine.js` (OOB lanes, prompt builders, fail-closed `validateOobReaction`, **two-stage OOB router**, 24-entry trace ring persisted to `~/.mika-vscode/oob-trace-tail.json`), `freeModelPool.js` (auto-ranked zero-cost waterfall at `~/.mika-vscode/free-oob-pool.json` + `reportFreeModelOutcome` shared reporter), `usageDeckProvider.js` (MIKA Usage deck incl. **FREE OOB live panel**: readiness rows, quota/unavail badges, auto-audit interval cycler)
- **Image & M.E.O.W.:** `denImageEngine.js`, `denImageDispatch.js`, `denPerchanceRelay.js`, `denMeowEngine.js`
- **Bridge & sync:** `denBridgeServer.js`, `denSyncProtocol.js`, `denSoulCloudSync.js`
- **Soul, memory & awareness:** `denSoulBridge.js`, `denSoulGrowth.js`, `denSoulGraph.js`, `denCompactor.js`, `denMemory.js`, `denLorebook.js`, `denHeat.js`, `denAwareness.js`
- **WebView panels:** `denViewProvider.js` (sidebar), `denPanel.js` (Theater), `denSoulPanel.js` (Soul Gem), `webview/den/vscodeBridge.js`, `webview/den/vscodeDenHost.js`
- **v0.41.x cleanup:** deleted 5 legacy webview files (`webview/den/{DenApp.jsx,DenModals.jsx,SoulGemView.jsx,den.css,soulGem.css}`); new `src/soulIdentityAdapter.js`; standalone headless hub `scripts/mika-bridge-hub.mjs`; `denBridgeServer.js` gained CORS + `Access-Control-Allow-Private-Network: true` on `/health` + OPTIONS preflight and a `multiPeer: true` hint.

---

## 4. Core Systems & Features

1. **6-Bay ROM Cartridge Rack (`cartridges.js`):**
   - `ROM-01 M.E.O.W._LIFE_OS` · `ROM-02 OOB_GLASS_DIRECTORS` · `ROM-03 SOUL_SANCTUARY_OS` · `ROM-04 P.U.R.R._VOICE_SYNTH` · `ROM-05 LATE_NIGHT_18+_ROM` · `ROM-06 PRESET_ENGINE`
   - Built-in loadouts (refreshed v1.7.1, all adults-on: `late_night: true`, `explicitMode: 2`, `dynamicExplicit: true`): `★ GACHACHAT`, `★ MIKA'S DEN`, `★ M.I.K.A.`, `LOCAL_ECO`, `IMMERSIVE`, `BALANCED` (`SFW_CLEAN` / `VANILLA` retired) + user-saved custom loadouts.
2. **Themes, Mood & UX:**
   - Default `terminal_green` (`#00FF41`) + `gachaswipe_neon`, `phosphor_amber`, `cyber_violet`, `ice_blue`, `custom`.
   - `MOOD` badge is **display-only** (`MOOD_AFFECTS_PROMPT = false`) — never gates or alters prompts.
   - Quick Replies bar defaults **OFF**; `THOUGHT` reasoning chips are collapsible.
3. **Soul Sanctuary & Cline Continuity:**
   - 6-pillar Madoka Soul Gem constellation: **Identity, Heart, Journal, Memories, Lore, Bond** (hover fades data into backdrop; click brings translucent glass drawer to foreground; Esc / outside closes).
   - In Den, `~/Documents/MIKA_Soul` mounts Mika's live soul files (`soul.md`, `user.md`, `boot.md`), and `denSoulBridge` distills pulse bullets (`<= 3` lines) without bloating Cline's context.
   - GachaChat supports SillyTavern PNG/JSON import and 4-across sequential Layla Roster import (`LaylaRosterModal`).
   - **Soul Growth rating gate (Den-only, 2026-12-29):** the OOB evaluator (`denSoulGrowth.js`) must rate each exchange `importance` 1-5 BEFORE proposing; enforced MECHANICALLY in `parseSoulGrowthResponse` — malformed/missing rating fail-closes to `null` (= OOB failover), rated < `SOUL_INK_THRESHOLD (4)` can NEVER ink, only importance 3 earns a **dim echo** (parked in `dim-echoes.json` per character; a repeat — exact text OR ≥2 shared keywords — graduates it to real journal ink tagged `Den, Echo Graduated`; scar: single shared keywords never merge).
   - **Graceful memory fade (Den-only, 2026-12-29):** `denMemory.js` recall decays on `halfLifeDays = 7 × 2^(importance-1)` anchored to `lastRecalledAt` (rehearsal keeps lived-in memories fresh; `touchMemories` stamps it on every injected memory). Deeply stale unpinned entries inject truncated with `[FADE: dim recollection]`. Pinned entries, Journal ink, and Lorebook NEVER fade.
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
8. **SoulSync v2 (4-app non-destructive sync):** `soulSyncV2.js` (both platforms) + `cloudSoulSync.js`. AES-256-GCM v2 (150k PBKDF2 iterations, v1 read compat) over retained MQTT-WSS (`SOUL-XXXX-XXXX`); non-destructive union merge preserving full memories, dim echoes, journals, lorebooks, and opaque `extensions.gachaswipe` / `extensions.den` (Sparks, Sync %, VIP sets, P.A.W.S. stats never get clobbered). Wired: `laylaHost.js` `cloudSyncAction('push'|'pull')` (real MQTT push/pull, stub removed) and `vscodeDenHost.js` `cloudSyncStatus` (`lastSyncAt || lastPushAt`).
9. **Smart QR, Auto-Saved Hub Connections & `> COMPUTE_OFFLOAD`:** compute router `resolveComputeRoute()` modes: `SMART AUTO` (Split-Device KV-Cache Protection), `PREFER REMOTE`, `LOCAL ONLY`, `CLOUD`, plus per-lane (`LLM`, `OOB`, `IMAGE`, `TTS`) overrides. Auto-save law: `upsertBridgeConnection` runs on EVERY successful connection (dedupe by `id` / primary `host:port` / non-empty pairing code; merges routes; stamps `lastConnectedAt`).
10. **Perchance Cloud Relay parity:** persistent MQTT-over-WSS listener (`denPerchanceRelay.js` 25s/75s heartbeat & staleness; 30s staleness ticker on GachaChat), `artStyleSuffix`, `HYBRID_PERCHANCE` preserved newline prose+tag split WITHOUT double-wrapping quality templates (all platforms), CFG 1-30, `generateRandomRelayChannel`, `normalizePerchanceSlug`, inline `TEST`, blur/Enter/`SAVE` commit (fixed keystroke wipe & reconnect storms), sticky `disconnect`, `openaiImageSource` (`cline` vs `custom`) selector.
11. **Full Memories Law (zero truncation):** NO truncation slices in memory paths — `denMemory.js` (160-char faded / 800-char storage caps removed), `denMeowEngine.js` (160-char slice removed), `SoulGemView.jsx` (260/420 slices removed), `soulEngine.js` `deduplicateMemories` (`m?.fact || m?.text`, no 140-char slice); Soul Gem modals/graphs render FULL verbatim memories on every platform.
12. **The Memory Braid — Layla LTM 2-way memory sync (2026-12-31 · GachaSwipe v2.8.3 / GachaSwipe-Web v2.8.3 / GachaChat v1.6.1 / Den v0.42.1):**
    - **Canonical memory format is the 4-app contract:** Solo `( Name • Physical Place ) »monologue«` · Group `( Speaker with Other1, Other2, User • Physical Place ) »monologue«`. Helper `formatCanonicalMemoryText({ charName, otherNames, userName, location, text })` lives in `MemoryRouter.js` (GachaSwipe), `compactorEngine.js` (GachaChat core), `denCompactor.js` (Den) — idempotent against `/^\([^)]+\)\s*»[\s\S]+«$/` (NEVER double-wrap), location hygiene (reject `'NONE'`/`>5 words`, strip trailing punct, cap 48 chars, fallback `'Around'`).
    - **Semantic dedupe:** compare key = inner `»...«` text (or parenthetical-stripped lowercase) via `normalizeMemoryText` / `normalizeMemoryCompareKey`. Unwrapped legacy memories and canonical ones match the SAME key — never double; upgrade legacy to canonical IN PLACE preserving `pinned`, `keywords`, `fallbackId`, `laylaId`.
    - **GachaChat LTM braid (`laylaHost.js`):** boot probe `client.memories.list('system_probe', 0, 1)` once → hybrid Layla LTM + internal fallback (offline / missing mini-app silently internal). `probeLaylaLtm` / `syncCharacterMemories` (force on import & Soul Gem open; 60s throttle before `sendMessage`) / `writeMemoryToLaylaAsync`; dual-write+delete on OOB solo/group, LAN Bridge inbound, SoulSync v2 pull pushes back up to Layla LTM.
    - **GachaSwipe braid (`MemoryRouter.js`):** dedup-guarded `saveMemory` (returns IDs), `getAllMemories` (paged Layla + SQLite `fallback_ltm` merge), `syncMemoriesForCharacter` (2-way backfill), `deleteMemory` (SQLite + `layla.memories.delete`). Soul Gem HUD and Profile archive BOTH read through it (Soul Gem showed `0 MEM` scar: modal read raw inbox state never hydrated from the router).
    - **Den role:** no direct Layla SDK — all 4 memory save sites (`group OOB`, `compactThread`, `solo OOB`, `addMemory`/`soulAddMemory`) emit canonical format + `pushLiveSync({ memoryCharIds })` so GachaChat syncs them up to Layla LTM on reconnect.
    - New suites: `GachaSwipe/tests/memoryRouterSync.test.mjs` · `GachaChat/tests/laylaMemorySync.test.mjs` · canonical test inside `MIKA-Engine test/denSoulGem.test.mjs`.

13. **The Memory Vault, Memory Strata & Archive Drawer (Den v0.43.0–0.43.5 / GachaChat v1.6.7, 01-01):**
    - **Vault (`denVault.js`):** `node:sqlite` capability probe → SQLite WAL store at `~/.mika-vscode/den/den.db` (one-tx JSON migration, fsync/.bak/quarantine hardening; **fail-closed JSON fallback** when the runtime lacks `node:sqlite`, e.g. Node 18). Boot logs `[DEN] vault backend: sqlite`.
    - **Strata:** `LIVE_BANK_TARGET = 400` live memories; `graduateIfNeeded()` archives the rest, stamping `strataUpdatedAt` and sparing `pinned` + habit entries (`recallCount >= 5`). Uncapped bank (the 200-cap is dead; deprecated `MAX_DEN_MEMORIES = 200` export kept only for tests).
    - **Resurrection:** archived memories recall only at `RESURRECT_RELEVANCE = 6.0` + `[REMEMBERED]` tag; graceful fade `halfLifeDays = 7d × 2^(imp-1)` anchored on `lastRecalledAt || ts`; a strong hit bumps `recallCount`/`lastRecalledAt` and unarchives. `soulUnarchiveMemory` (↺ RESURRECT) live on BOTH platforms; `soulTogglePinMemory` unarchives on pin + fires `pushLiveSync`. Soul Gem shows `live/total MEM` + `ARCHIVE (n)` drawer.
    - **Strata merge law:** `archived` resolved by `strataUpdatedAt` last-write-wins (fallback `archivedAt`); `pinned` ALWAYS wins (`archived: false`); true ties stay conservative. `strataUpdatedAt` is in `SYNC_MEMORY_FIELDS`; the memory manifest hash includes `Boolean(archived)`.
    - **Post-sync graduation:** `applyMemoryStrata(doc, { maxEntries: LIVE_BANK_TARGET })` wired into `SYNC_DELTA`, `SOUL_SYNC_BUNDLE`, and `applyMergedSoulBundle`; `SYNC_DELTA memories` logs print `remote=/merged=/live=/archived=`.
    - **Sync hardening (v0.43.5 / v1.6.7):** every `SYNC_DELTA` item isolated in its own try/catch (`SYNC_DELTA_ITEM_ERROR`) + `isValidThreadId` guard; `SYNC_HANDLER_ERROR` + top-level `keys=[...]` logged on large frames; `createdAt` at every thread creation site + normalized in `mergeThreads`; `normalizeIncomingDenMessage` repairs `ts: 0`, empty `image: ''`, out-of-range `swipes`/`swipeIndex`; `updatedAt` dropped from the character manifest hash (incoming `updatedAt` preserved in `saveCharacter`) so the 8.38 MB avatar stops re-transferring; no proactive `SYNC_DELTA` inside `SYNC_MANIFEST` (each peer pulls once via `SYNC_REQUEST`); Soul Gem post-sync refresh uses `soulGemCharacterId` (not the active thread's character).
    - **Verified receipts (01-01):** `SYNC_MANIFEST want=[] push=[]` converged; `SYNC_DELTA memories cid=mika remote=1395 merged=1395 live=400 archived=995`; den.db mika 1395 (400/995) · luna 705 (400/305) · 433 48 (48/0); 0× error lines.

14. **The Living Soul wave (GachaChat v1.7.0 / Den v0.44.0 / GachaSwipe v2.9.0, 01-01):**
    - **Typed Lorebook (`lorebookEngine.js`):** sub-categories `canon` / `npc` / `location` / `episode`; whole-word regex, `secondaryKeys` AND logic, `sticky`/`cooldown` timers, 1-hop recursion.
    - **Cast Sparks graduation (`soulGrowthEngine.js`):** 2 sightings → full NPC Lore; rolling NPC profiles carry `[CO-STAR APPEARANCE LOCK]` (NEVER overwrite a locked appearance/outfit); earned Growth Traits (max 6) on the Bond card; Dim Echoes tray.
    - **Soul Birth Ceremony (`soulBirthEngine.js` + `SoulBirthModal.jsx`):** Portrait Studio FIRST (editable prompt + unlimited retakes) → LLM Soul Forging → bidirectional `linkedCharacterId` + reciprocal origin NPC Lore.
    - **Cross-Layer Recall Arbiter (`recallArbiter.js`):** dedupes Lorebook + dedicated rare Journal slot + Memories under an 1800-char tail cap while preserving ALL stored entries; editable Heart Page (+ Reflect); qualitative Bond card.
    - **Location visual anchors:** 0ms anchors feed the Set Dresser; post-compaction + manual Episode archiving.
15. **The Matrix Optimizer wave (GachaChat v1.6.9–v1.7.2 / Den v0.43.7–v0.44.2, 01-01):**
    - **Local Layla recovery (v1.7.1):** boot `getExecutionContext()` + Decision Model probe; restores the prior engine in `finally` on `RPC_OOB_ASK` / `RPC_CHAT_STREAM`; suppresses `runOobSideEffects()` on engine-failure turns (`Failed to load model` / `invalid device: opencl`) with a 1-tap `RESET ENGINE` banner; Activity Governor (`gc-stream-freeze`); idle `unloadModel()` gated on `oobInflightCount === 0`; real mid-flight `YIELD TO MASTER` abort in `holdOobLaneForMainTurn()` (serialized FIFO + per-kind cooldowns retained).
    - **The Unbroken Cache (v1.6.12):** killed the Turn-2 cloud LLM freeze — removed the unscoped `{ cmd: 'cancel' }` race, fixed `callLlm()` for `@layla-network/sdk v8.0.3` (`signal` inside body + `stream()` stall watchdog), 3s LTM sync guard, byte-stable Message #0 + frozen `ephemTail`, `foldSystemMessagesForLayla` in `denLane.js`.
    - **Reasoning Dial (v1.6.11):** `Auto / Off / Low / Medium / High` reasoning level selectors for the Den Chat LLM profile, Main OOB, and Fallback OOB, with HTTP 400/422 param-strip retries; `layla-phone` OOB offload (`RPC_OOB_ASK` runs self-contained `msg.messages` without touching the active phone chat), lean-schema retry on `empty_reply:length`, 2.5s photo-turn OOB staggering.
    - **Unified Thread (v1.6.10):** active-conversation auto-sync (`pickCanonicalThreadForCharacter` — passive greetings never outrank started chats; explicit `+ New Thread` sets `explicitNew: true`); deterministic branch-to-thread splitting (`reconcileThreadWithBranchSplit`, `makeBranchThreadId` → `br_<hash14>`, `branchedFrom` preserved).
    - **Director Cut OOB queue (v1.6.9):** GachaSwipe-parity OOB queue (`photoTags` / `sceneBuild` / `geofence` / `memoryExtract`), fail-closed structured-JSON `photoTags` validator, exclusive-group Deep Fill, non-blocking Set Dresser cache, 8-min geofence cooldown, 25s free-lane cap.
    - **Prompt & KV-cache optimizations:** `MEOW_STATIC_PROMPT_RULE` moved to Message #0 with compact delta `buildMeowTailContext` (`Wearing:` omitted when unchanged); `pickDailyClosetItem` fixes pipe-separated closet dumps in `meowEngine.js`; `nativeOob: true` slimmer `buildOobPhotoTagsAsk`; cold-start seed + append-only local Layla shift respecting native `llama.cpp` context shifting; session-frozen `stableAnchors`; cloud-only compaction.
    - **Console telemetry:** structured `[Boot]` / `[PayloadAudit]` / `[CacheProbe]` / `[OOB]` / `[DECISION]` / `[RecallArbiter]` / `[MEOW]` / `[SOUL]` / `[RAM]` logs, live `streamTelemetry` & `oobActivity` forwarding in `denRoom.js` / `vscodeDenHost.js`.
    - **Glass Dock (v1.7.2):** pixel-matched GachaSwipe chat HUD & footer — `top: 24px; left/right: 16px` on Layla (`10px` Den desktop), welded 2-row right-side tabs (`LOCATION ▾` + `SYS_CTRL ▾` fused into the bottom dock), floating frosted-glass composer shelf (`border-radius: 24px 24px 0 0`), `[ MATRIX // LINK: ... ]` footer lip with `CACHE` / `RECACHING` badge, circular scroll-to-bottom pill, `body.gc-stream-freeze` drops heavy `backdrop-filter` blur during streaming.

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
- **Smart QR (v1.5.x):** `buildSmartPairingUri` packs all active routes (tailscale_wss, custom_wss, tailscale, lan, localhost, mqtt_wss) and selects the optimal primary lane per platform/protocol; both platforms render AND import it. Hub connections auto-save on every connect/import (`ws.onopen`, `BRIDGE_MSG.HOST_HELLO`, `CONNECT`, `LINK`, Den `onHello`) with inline RENAME / ROUTES / DEL in each Settings surface.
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
3. **Layla SDK `8.0.2` exact signatures (v8.0.3-era verified):**
   - Instantiate `new LaylaSDK()`.
   - `layla.images.generateImage(prompt, onProgress, img2img_base64, modelId, { referenceImages, signal })` — **NEVER pass `negativePrompt` into arg 3 (`img2img_base64`)!**
   - `layla.characters.list(0, 9999)` + sequential `getImage(id)` for fast portrait loading.
   - Memory API (v8.0.x): `layla.memories.list(characterId, page, limit)` (paged), `layla.memories.createOrUpdate([{ id, character_id, session_id, rawText, summary, timestamp }])` — **ARRAY signature**; a web adapter accepting only legacy `(id, obj)` throws on every router save (GachaSwipe-Web v2.8.2 scar), `layla.memories.delete(ids)`.
4. **Sync/pairing alphabet preserves `'L'`:** Never normalize `'L'` → `'1'`.
5. **M.E.O.W. `"grass"` scar:** NEVER regex-scrape casual dialogue into `LIVE_LOCATION_PING` / `DEVIATION DETECTED`.
6. **Den `package.json` config schema:** `voiceCatalogDsp.test.mjs` asserts all `105` settings across `10` ordered sections with Snow Queen-only voices. Leave `contributes.configuration` untouched unless intentionally updating that test.
7. **Node 18 vs `@vscode/vsce`:** `npx @vscode/vsce` crashes on Node 18 (`util.styleText` missing on system Node v18.19.1). Hand-repackage `.vsix` via Python `zipfile` from the previous `.vsix` template (bump `Version="..."` in `extension.vsixmanifest`, replace every existing `extension/<rel>` file from disk), then run `code --install-extension <file>.vsix --force`.
8. **Node 18 `webcrypto`:** Pass `webcrypto` explicitly in Node 18 unit tests instead of assuming `globalThis.crypto`.
9. **GachaChat is PUBLIC (flipped 2027-01-01) — the three-layer licensing stack is LIVE and must be preserved:** `LICENSE` AGPL-3.0-or-later · `CLA.md` pinned ICLA v1.0 (signing source = unlisted gist `https://gist.github.com/ProjectMIKA/0dcfb31f8336f7156e88d590751aca05` — byte-identical to the repo file, never diverge) · `NOTICE` brand/attribution (the name, obsidian-glass identity, M.I.K.A. persona, artwork are NOT under AGPL; Layla host + SDK are third-party platforms owned by their respective owners). Branch protection on `main` requires the `license/cla` check (GachaSwipe precedent, admins exempt); CLA Assistant app install + gist URL wiring is Master's dashboard step. Sole copyright holds (only `ProjectMIKA` in git + GitHub contributors). In-app: `OPEN_SOURCE_&_NOTICE` guide step in shared-core `changelog.js` (`GC_TUTORIAL_VERSION 7`). Never add secrets/personal data — the world can read this repo now.
10. **Free OOB `empty_reply` is an HTTP-200 shape:** record `recordOutcome` with `status: 200` + `untilNextAudit: true` on free lanes (status 0 would poison the transient-outage law and under-cool the model). Keep the `max_tokens` floor at 2048.
11. **Reasoning-only replies:** free reasoning models often emit the JSON inside `reasoning_content` only — rescue the trailing `{...}` via brace-scan through `validateResponse` before failing the attempt over.
12. **Loopback proxy bypass:** providers.json may point at the localhost proxies (CommandCode `127.0.0.1:8791/cc/v1`, OpenCode relay); pool audits and OOB calls talk to the canonical upstream directly (`resolveDirectProviderBase` / loopback rewrite) — never depend on a local proxy being up.
13. **Full Memories / `soulPurgeDuplicates` scar (2026-12-30):** Den `soulPurgeDuplicates` (`denRoom.js`) must read `m?.fact || m?.text` — plain `m?.text` silently WIPED every memory on dedupe. Never reintroduce truncation slices in any memory/recall path (all 4 apps).
14. **Bridge connection names are user property:** reconnect-path auto-saves must pass `preserveExistingName: true` — an auto-save that clobbers a custom hub name is a regression (2026-12-30).
15. **Soul Gem chip-flood scar (2026-12-30, fixed in GachaChat v1.5.3 / Den v0.41.3 + GachaSwipe v2.8.2):** the constellation topbar MUST render exactly ONE character pill (the active character) + a dropdown panel (`sg-switcher` / `gs-sg-switcher`: filter input + scroll list + Enter-picks-first + outside-click/Esc close). NEVER map the roster into wrap-flow chips — at 50 characters the topbar covers the whole constellation (Master's screenshot, v2.8.1). Single-character rosters degrade to a plain pill. Same law for any future roster surface: one control + dropdown, never N inline pills.
16. **Fullscreen-overlay layer law:** every fullscreen overlay shell (`sg-shell` / `gs-sg-shell`) sets `isolation: isolate` + a solid `background-color` under its gradients (a 0.14-alpha radial center lets the underlying HUD ghost through = the "z-index bug" that isn't one) and an explicit in-shell ladder: canvas 0 → stage 1 → hint 5 → zoom-HUD 6 → topbar 20 → dropdown 30 → raised window 40. Shell-root z-index stays the only number that matters vs the rest of the app.
17. **Compositor-pressure law:** `backdrop-filter` on a fullscreen animated stage is rationed to at most 2 instances (dropdown panel + raised window). Per-pill/per-button blurs across a 50-item roster = dozens of GPU blur surfaces = torn/flashing textures in WKWebView/Layla (same pressure class as the Scene Boot Veil scar). Stardust canvases: rAF-debounced resize with skip-if-unchanged + rAF pause while `document.hidden`.

18. **`laylaCharacterId` prefix-trap law (2026-12-31):** Layla-imported GachaChat characters store `id = 'layla_' + rawId` AND explicit `laylaCharacterId: String(rawId)` (`soulEngine.createBlankCharacter`). NEVER pass the prefixed `layla_*` id into `layla.memories.*` / `layla.chat.*` — use `resolveLaylaCharacterId(char)` (explicit field first, prefix-strip fallback, `''` for non-Layla chars).
19. **Canonical memory template is cross-app law (2026-12-31):** every memory save site in all 4 apps emits `( Name • Place ) »text«` via `formatCanonicalMemoryText` and dedupes via `normalizeMemoryCompareKey` — Soul Gem add, OOB extraction, compaction, inline saves, bridge merges. Dedupe must PRESERVE `pinned`/`keywords`/`laylaId` and upgrade legacy unwrapped entries in place, never duplicate them.
20. **Den memory saves must live-sync (2026-12-31):** every Den memory mutation calls `pushLiveSync({ memoryCharIds })` — the Den has no Layla SDK, so GachaChat's reconnect sync is the ONLY path Den memories take to Layla LTM.
21. **Silent sync-handler death scar (2026-01-01, Den v0.43.5 / GachaChat v1.6.7 — the 200-memory bug):** GachaChat threads had no `createdAt` → Den `mergeThreads(null, remote)` → `serializeThread()` threw inside `SYNC_DELTA` chunk 2 → the WHOLE chunk aborted before `msg.memories` (the memories had arrived all along) → `denBridgeServer` swallowed it. Laws: NEVER `try { onSyncMessage?.(msg) } catch { /* ignore */ }` — log `SYNC_HANDLER_ERROR`; isolate EVERY synced item in its own try/catch; threads MUST always carry a positive finite `createdAt`.
22. **Strata round-trip law (2026-01-01):** archive/resurrect merges use `strataUpdatedAt` last-write-wins — NEVER logical-OR `archived` (OR resurrects nothing). `pinned` always wins; bump `strataUpdatedAt` on every `togglePinMemory` / `unarchiveMemories` / recall-driven unarchive; the memory manifest hash MUST include `Boolean(archived)` or resurrected entries never propagate.
23. **Avatar-loop law (2026-01-01):** `updatedAt` MUST NOT be in the character manifest hash (incoming `updatedAt` preserved in `saveCharacter`); no proactive `SYNC_DELTA` inside `SYNC_MANIFEST`. A per-sync 8.38 MB re-transfer = manifest-hash field drift, not network. (Phone `pushLiveSync` on a real character save still ships the full char doc — inherent, not a loop; slimming is a known future candidate.)

24. **Layla Android top-offset law (2027-01-01, v1.7.2 Glass Dock):** `.gc-chat-hud` uses `top: 24px; left/right: 16px` on Layla — do NOT add `env(safe-area-inset-top)` (Layla's WebView already insets the top bar; adding it pushes the header ~50px too low). The composer shelf clears the Android nav pill with bottom padding, never insets.
25. **KV-prefix cache law (v1.7.0–v1.7.2, both apps):** dynamic recalls (`[LOREBOOK]`, `[PERSONAL_JOURNAL_ECHO]`) ride `ephemTail` when `enablePrefixCache !== false` — NEVER Message #0. `MEOW_STATIC_PROMPT_RULE` sits in Message #0 with a compact delta tail (`buildMeowTailContext`); Message #0 stays byte-stable (frozen `ephemTail`); compaction is cloud-only (local warm-cache-aware skip); `foldSystemMessagesForLayla` (Den `denLane.js`) keeps Layla-bound prompts normalized.
26. **No 1-OOB-per-turn cap law (v1.7.1):** OOB capacity = serialized FIFO queue + per-kind cooldowns + REAL mid-flight `yieldController.abort()` (`YIELD TO MASTER`). Re-introducing a hard 1-per-turn cap, or an abort-less timeout race, is a regression either way.
27. **Cancel-race scar (v1.6.12, Turn-2 cloud LLM freeze):** NEVER fire an unscoped `{ cmd: 'cancel' }` — it killed the wrong generation on `@layla-network/sdk v8.0.3`. `callLlm()` sends `signal` INSIDE the body and wraps `stream()` with a stall watchdog.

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

- **Public backlog:** the *Proactive Reach-Outs* port (GachaSwipe `ROM-02` Offline Obsession Modules machinery → GachaChat) is parked on the public Backburner — board https://github.com/ProjectMIKA/GachaChat/issues/3 · spec https://github.com/ProjectMIKA/GachaChat/issues/2 (P1 `luresPlan` OOB kind → P2 scheduler/OS-queue/detonator → P3 grounding + anchor-or-silence → P4 Den bridge relay post-release → P5 rituals).
- **Public repo status (2027-01-01):** the Den stays inside private `MIKA-Engine` — standalone repo opening is **PARKED** (Master ruling: built for himself, no proven demand). Privacy audit done + split map banked in workspace `HANDOFF.md` etc. (14-file scrub list; Den imports `modelRouterCore`/`mikaCredentials`/`memoryLedger`/`mikaRoutine`; one-extension artifact — a Den-only split needs a new extension id + generic custom-provider settings replacing the paid router).

### VS Code Den
```bash
cd /home/projectmika/Documents/ProjectMIKA/MIKA-Engine/vscode-extension
node --test test/den*.test.mjs test/voiceCatalogDsp.test.mjs   # currently 193 tests: 189 pass + 4 expected Node-18 `node:sqlite` skips (GachaChat: npm test = 87/87)
npm run build
grep -rn "acquireVsCodeApi(" webview/den/                       # only vscodeBridge.js line 12 calls it
# Repackage mika-engine-vscode-X.Y.Z.vsix via Python zipfile from prior .vsix, then:
code --install-extension mika-engine-vscode-X.Y.Z.vsix --force
code --list-extensions --show-versions | grep mika-engine
```

> **MIKA-Engine WIP law (2026-12-30):** `MIKA-Engine` carries pre-existing unrelated WIP (usageDeck, StageApp, settingsPanel, ...). NEVER `git add -A` — inspect `git status` first; stage only `vscode-extension/src/den*` + related den test files.
