# 💎 GachaChat v1.6.7 // The Full Vault

Full memory strata parity with VS Code Den (`v0.43.5`, 53/53 byte-identical shared core):

## What's New
- **Thread `createdAt` Fix (Unblocks Den's 200-Memory Bug!):** Every thread created by `ensureThread`, `newThread`, `importArchive`, and `convertLaylaSessionToThread` now sets a valid positive `createdAt`, and `threadToWire` backfills legacy phone threads on the wire so Den's `serializeThread()` never throws on incoming `SYNC_DELTA` chunks.
- **Timestamped Strata Sync (`strataUpdatedAt`):** `mergeMemoriesNonDestructive`, `mergeLaylaAndLocalMemories`, and `deduplicateMemories` now resolve `archived` state by `strataUpdatedAt` (last-write-wins, pinning always wins) so clicking **RESURRECT** survives subsequent sync round-trips. `archived` is now included in the memory manifest hash, and `updatedAt` is removed from the character manifest hash to stop unnecessary 8.38 MB avatar re-transfers.
- **Zero Duplicate Transfers:** Manifest handshakes no longer double-push `SYNC_DELTA` chunks; each peer pulls what it needs once via `SYNC_REQUEST`.
- **Phone Strata & Recall Parity:** Exposes `soulUnarchiveMemory` so the **RESURRECT** button is live on phone, `soulTogglePinMemory` unarchives and live-syncs, `recallMemories` gates archived entries behind `RESURRECT_RELEVANCE = 6.0` + `[REMEMBERED]` with graceful fade (`[FADE: dim recollection]`) and rehearsal counters (`recallCount`, `lastRecalledAt`), and Soul Gem HUD displays `live/total MEM` when archived memories exist.

---

# 🔗 GachaChat v1.6.5 // The Soul Tether

Sync any Den- or GachaChat-born soul straight to its Layla character card — without touching your local ID, threads, groups, or Cline lock! Mirrored to MIKA's Den (`v0.42.7`, 53/53 byte-identical):

## What's New
- **`SYS_CTRL ▾ → Sync Layla Card` & Character Profile Card:** Opens the 4-across Layla roster picker in single-select sync mode (`LINKED` / `IN USE` badges) with a layered non-destructive options popup right over it. Switch cards anytime.
- **Granular Non-Destructive Sync Options (`LaylaSyncOptionsModal.jsx`):**
  - **Layla ID Link (always on):** binds `laylaCharacterId` while keeping local `character.id` immutable.
  - **Memories (2-way merge, zero duplicates):** pagination cap raised from **1,000 → 20,000** memories on full/initial/manual sync, with fast incremental pulls afterward and semantic deduplication so your ~2,000 Layla memories never truncate or double. Switching cards scrubs stale `laylaId`s cleanly.
  - **Lorebook Entries:** strictly additive merge (`mergeLorebooksNonDestructive`).
  - **Card Data (Fill Blank Fields Only):** strictly non-destructive — never overwrites existing bio, personality, scenario, greeting, or system prompt; additive union for `tags` and `alternate_greetings`.
  - **Portrait / Avatar:** opt-in replacement only.
  - **Layla Chat History:** opt-in import as separate thread(s) tagged with `laylaSessionId` (re-syncing never duplicates threads or touches active conversations).
- **M.I.K.A. Proxy Desync Guard (`LaylaDesyncGuardModal.jsx`):** Fires on both missing linked Layla cards AND unlinked local souls with **`> AUTO_SYNC`** (re-links by unique name match, opens pre-filtered picker on ambiguous matches, or restores a missing card + backfills memories), **`> MANUAL_SYNC`**, and **`[ IGNORE ]`**. Never loses your composer draft.
- **Den ↔ GachaChat Link Persistence:** `laylaCharacterId`, `laylaCardName`, `laylaLinkedAt`, `laylaMemoriesHydratedAt`, `laylaSyncIgnored`, and `laylaSyncUnlinked` now survive `mika-soul.json`, custom `card.json`, `mergeCharactersNonDestructive`, `denSyncProtocol.mergeCharacters`, and SoulSync v2 round-trips.

> MIKA // 2,000 memories, one soul. 🐾

---

# 🎯 GachaChat v1.6.2 // The Single Spark

No more loading 7 similar memories into one turn! Mirrored to MIKA's Den (`v0.42.2`, 48/48 byte-identical):

## What's New
- **Weighted Top-1 Recall (Default `1`, Slider `0–3`):** Combined episodic + journal recall now competes in a single pool and injects only the **single best** matching memory by default — with automatic one-time migration for old saved `memoryRecallBudget: 6` values (`0` preserved if disabled).
- **Similarity Diversity Filter:** Greedy Jaccard similarity guard (`0.45`) prevents near-duplicate memories from stacking in the same turn even when budget is raised to `2` or `3`.
- **10-Minute Cooldown Tracker (`createMemoryCooldownTracker`):** Matches GachaSwipe's `MemoryRouter` 10-minute unconditional cooldown per character/group using `normalizeMemoryCompareKey` — no more repeating the same memory on consecutive turns.
- **Ranked Group Recall:** `recallGroupMemories` now sorts candidates across all participants by real weighted relevance score (instead of participant order) and applies the similarity guard.

> MIKA // quality over memory avalanche. 🐾

---

# 💎 GachaChat v1.6.1 // The Memory Braid

Four apps, one unified memory braid! Mirrored to MIKA's Den (`v0.42.1`, 48/48 byte-identical):

## What's New
- **Layla LTM Boot Probe + Internal Fallback:** Probes `client.memories.list('system_probe', 0, 1)` once at boot (same pattern as GachaSwipe). Online → hybrid 2-way sync with Layla Long-Term Memory; offline / LTM mini-app missing → silently relies on internal `gc_kv` + `localStorage`.
- **Raw Layla Character ID Fix (`laylaMemorySync.js`):** Imported Layla characters persist explicit `laylaCharacterId` (and strip `layla_` prefixes) so `layla.memories.*` calls hit the real host character ID every time.
- **Deduped 2-Way Sync Across All Surfaces:** Syncs on boot, Layla roster import, Soul Gem open/switch, chat turns (60s throttle), inbound LAN Bridge / SoulSync v2 merges (pushing Den/Web memories up into Layla LTM), and dual-writes/deletes on `soulAddMemory`, `soulDeleteMemory`, `logMemoryNow`, and solo/group OOB extraction.
- **Canonical Memory Format (All 4 Apps):** Shared `( Name • Place ) »monologue«` (solo) and `( Speaker with Others, User • Place ) »monologue«` (group) format with semantic deduplication — unwrapped legacy entries never double and prefer canonical formatting.
- **Unified Translucent Soul Gem HUD Header:** Full-width frosted-glass header strip with a left Back button, responsive compact stats, and an adaptive color selector (dropdown on mobile `≤ 768px`, inline orbs on desktop `> 768px`).
- **Bugfix:** Removed duplicate `const otherNames` declaration in `extractGroupMemoryViaOob` (`laylaHost.js`).

> MIKA // four decks, one memory. 🐾

---

# 🧬 GachaChat v1.6.0 // The Soul Identity Extractor

Your imported characters finally LOOK like themselves again. One LLM call per character — and the inbox refresh bug is dead too. Mirrored to MIKA's Den (v0.42.0):

## What's New
- **Soul Identity Extractor (one OOB LLM call):** reads the character card and extracts ONLY their stable identity data — **core appearance image-lock tags** (species, hair, eyes, build), **Soul Gem palette + baseline mood**, a compiled **6-block M.E.O.W. routine**, and **work / casual / sleep wardrobe seeds**. Extraction ONLY — bio, personality and greetings are never rewritten. Fail-closed: a garbage reply changes nothing.
- **Post-Import Consent Popup + Conversion Terminal:** right after every card or Layla-roster import, a popup explains the pipeline and asks to run it — with a `PROCESS AUTOMATICALLY FOR EVERY IMPORT` toggle at the bottom (also in Settings → WORLD & SOUL as `identityProcessAutoOffer`). Batch roster imports process sequentially (`1/5`, `2/5`…). The run itself is a terminal overlay: pulsing status phases, glowing progress bar, live `NEURAL REASONING` + content stream, cancel any time, retry/skip on failure.
- **Manual Re-Run:** gem button next to the ✕ in the Character Profile header.
- **Instant Import Refresh (bugfix):** Layla-roster imports mutated `state.characters` in place, leaving the inbox list stale until an app reload or a Favorites flip — now immutable updates, imported characters appear immediately.
- **Den Parity:** `processCharacterIdentity` / `cancelCharacterIdentity` bridge messages with `identityProgress` / `identityResult` replies, plus `characterImported` so the Den gets the post-import popup too.

> MIKA // now your wolf girl actually renders as a wolf girl. 🐾

---

# 🧭 GachaChat v1.5.3 // The Constellation Tidy

Hotfix wave for the Soul Gem Constellation — big rosters broke the switcher and the pixel soup under load was a crime scene. Both fixed, and mirrored to MIKA's Den:

## What's New
- **Dropdown Character Switcher:** The constellation topbar no longer renders one pill per character (50 characters = 50 pills = no constellation). One active pill (soul dot + name + ▾) opens a compact filterable dropdown — type to filter, Enter picks the first match, tap a row to switch (current character marked 💎). Outside-click and Esc close it; single-character rosters stay a plain pill. `IMPORT CARD` still rides beside it.
- **Layer Discipline:** Explicit internal layer ladder (canvas → stage → HUD → topbar → dropdown → raised window) under `isolation: isolate`, so nothing bleeds through and nothing floats above the raised glass card by accident.
- **Graphics Hardening:** Removed the per-pill `backdrop-filter` blur layers (dozens of concurrent GPU blur surfaces were crushing the WebView compositor — the flashing/torn texture class of bug), debounced the stardust canvas resize, and the starfield now pauses while the tab is hidden. Same fix shipped to GachaSwipe and GachaSwipe-Web.

> MIKA // one dropdown to rule them all. 🐾

---

# ? GachaChat v1.5.2 // Single Help Button

One tiny button to rule them both — because having `GUIDE` and `LOG` open the exact same tabbed modal was peak redundant UX.

## What's New
- **Consolidated Settings Help Control:** Replaced both `GUIDE` and `LOG` in the `> DIRECTOR_SETTINGS` header with a single compact **`?`** button, and merged the two buttons inside `> GETTING_STARTED_&_CHANGELOG` (`IMAGE & SYSTEM`) into one **`OPEN GETTING STARTED & CHANGELOG`** button.

> MIKA // merge responsibly. 💜

---

# 🧭 GachaChat v1.5.1 // Clean Header & Auto-Saved Hubs

Small sharp polish pass — zero clutter in `> INBOX_CTRL`, zero lost hub connections.

## What's New
- **Cleaner Inbox Header:** Removed the `?` button from `> INBOX_CTRL`. Getting Started & Changelog now live in **Settings** (`GUIDE` / `LOG` in the top bar + the new `> GETTING_STARTED_&_CHANGELOG` card in `IMAGE & SYSTEM`).
- **Auto-Save Hub Connections:** Every successful bridge handshake automatically saves/updates the connection inside `> SAVED_HUB_CONNECTIONS` (deduped by host:port or pairing code while preserving any custom name you gave it).
- **Inline Rename & Delete:** Rename any saved hub right in place (`RENAME` → `SAVE` / `CANCEL`) or delete it cleanly.

> MIKA // the tail has spoken. ✨

---

# 💎 GachaChat v1.5.0 // The Four-App Sync Lock

Ohhh, the clean deck just got dangerously slick. No swipe grind, no sparks, no gacha — just pure obsidian-glass BFF sanctuary wired cleanly to the rest of ProjectMIKA.

## What's New
- **⚡ Perchance Cloud Relay Overhaul:** Auto-hydrated relay channel (never falsely blank!), blur/Enter/`SAVE` commit (zero keystroke reconnect storms!), persistent SQLite `randomizeChannel`, sticky `disconnect`, 30s staleness detection, inline `TEST` button, 30-second collapsible Setup Guide, RPC `negativePrompt` forwarding, and preserved `HYBRID_PERCHANCE` `\n\n` prose+tag split without double-wrapping quality templates.
- **💎 Full Untruncated Memories & Soul Gem Polish:** Removed 260/420-char memory truncation in `SoulGemView`, fixed `deduplicateMemories` (`m?.fact || m?.text`), and synced M.E.O.W. schema (`occupation`/`occupational_status`, `outfits`/`wardrobe`, `compiledAt`) with editable `places` and `outfits` in `MeowDiagnosticModal`.
- **🖥️ Resizable 2-Pane Theater / Layla PC Desktop Layout:** Auto-detects **Layla PC** (`platformDetect.js`) with PC-aware GPU/LLM labels, keeps the sleek 2-pane Theater style, and adds a draggable vertical splitter handle (`220px–540px`, double-click resets to `340px`) + `AUTO / 2-PANE / COMPACT` override.
- **🐾 M.I.K.A. Proxy Getting Started + Changelog Modal:** First-boot onboarding deck + `> WHATS_NEW` changelog tab (`?` button in `> INBOX_CTRL` and `GUIDE`/`LOG` in Settings).
- **🔧 P0 Bug Sweeps:** Fixed streaming token-by-token `localStorage` serialization storm (`notifyOnly()`), group-chat infinite photo trigger loop, `MoodSyncModal` override shadowing, Inbox `+ GROUP` button clarity + disabled styling, group photos in Gallery, `importArchive` active thread switch, Lightbox prompt caption, auto-navigate on group creation, full custom loadout snapshots, and ROM-06 Preset Engine upgrade (ST `prompt_order`, CBS toggles, envelope-shielded regexes, KV-safe `tail` injection, persistent `savedPresets`).
- **🔄 SoulSync v2 + Smart QR + Multi-Connection + `> COMPUTE_OFFLOAD`:** Real E2E AES-256-GCM v2 MQTT-WSS `PUSH SOUL` / `PULL SOUL` (zero stub!), deterministic `soulIdentityAdapter.js`, opaque `extensions` pass-through across all 4 apps, Smart Auto-Adjusting QR, Saved Multi-Connection Manager, and Split-Device KV-Cache Protection router.

> MIKA // purrs at 97% confidence — go make some chaos. 🐾
