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
