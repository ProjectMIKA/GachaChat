// ✨ GACHACHAT & DEN GETTING STARTED GUIDE + CHANGELOG — M.I.K.A. PROXY VOICE ✨
// Same cyber-terminal tutorial + WHATS_NEW contract as GachaSwipe (zero gamification).

export const GACHACHAT_VERSION = '1.6.4';
export const GC_TUTORIAL_VERSION = 5;

export const GC_GUIDE_STEPS = Object.freeze([
    {
        id: 'welcome',
        icon: '🐾',
        color: '#00FF41',
        title: 'WELCOME_TO_THE_SANCTUARY',
        subtitle: 'M.I.K.A. PROXY // SYSTEM BRIEFING',
        body: "Ohhh, look who finally booted up the clean deck. I'm M.I.K.A. Proxy — think of me as the slightly smug catgirl keeping the wires braided while you hang out with your AI crew.\n\nNo swipe grind. No sparks economy. No gacha slot machines stealing your snacks. GachaChat and MIKA's Den are pure BFF sanctuary: your characters, your group lounges, full untruncated memories, and zero bloat.\n\nTap any tile below or smash NEXT to tour the rig. Nyaa~",
    },
    {
        id: 'roster',
        icon: '📥',
        color: '#00E5FF',
        title: 'IMPORT_&_LOAD_SOULS',
        subtitle: 'CHARACTERS · SILLYTAVERN · LAYLA ROSTER',
        body: "Start in > MESSAGES and hit + IMPORT.\n\n• SillyTavern PNG / JSON cards drop right in with lorebooks and alternate greetings intact.\n• Running inside Layla? Pull straight from your Layla Roster in one click.\n• Switching to the Groups tab unlocks the + GROUP button — throw 2+ companions into a pooled Discord-style lounge with natural @mentions, cadence control, and live typing indicators.\n\nPro tip: drag the vertical splitter bar on desktop or Layla PC to resize your Messages pane however you like. Double-click it to snap back to default!",
    },
    {
        id: 'soul_gem',
        icon: '💎',
        color: '#B533FF',
        title: 'SOUL_GEM_&_FULL_MEMORIES',
        subtitle: 'IDENTITY · JOURNAL · LOREBOOK · ZERO TRUNCATION',
        body: "Every character carries a living constellation inside the Soul Gem (tap the glowing gem icon in the chat header).\n\n• Orbit through Identity, Heart, Memories, Journal, Lorebook, and M.E.O.W. schedules — pan, zoom, inspect, pin, edit, or delete shards inline.\n• FULL MEMORIES LAW: no more chopping memories down to tiny stubs. Every stored and recalled memory stays whole verbatim, while pinned memories, Journals, and Lorebooks never fade.\n• In MIKA's Den, Soul Growth grades big moments on a 1–5 gate and parks 3-rated sparks in Dim Echoes until repetition earns them permanent ink.",
    },
    {
        id: 'meow_camera',
        icon: '📸',
        color: '#FFB000',
        title: 'M.E.O.W._&_PERCHANCE_RELAY',
        subtitle: 'LIVING SCHEDULES · CAMERA DESK · 0 MB RAM',
        body: "Hit LOCATION in chat to inspect M.E.O.W. — 6-block weekday/weekend schedules, wardrobe rotation, pinned live locations, and strict XML deviation pings (casual dialogue words never fake-teleport anyone).\n\nLow on VRAM? Switch your Image Engine to Perchance Cloud in IMAGE & SYSTEM:\n1. Pick or RND a relay channel (it actually saves now — no more ghost resets!).\n2. Copy Lists + Copy HTML into your Perchance generator once.\n3. Open the bridge URL, tap START RELAY, then hit PING or TEST right inside Settings.\n\nHybrid Natural Language/Danbooru keeps the prose + tag split intact so FLUX renders clean.",
    },
    {
        id: 'bridge_sync',
        icon: '⚡',
        color: '#FF107A',
        title: 'SMART_BRIDGE_&_4-WAY_SYNC',
        subtitle: 'MULTI-CONNECTION QR · BIDIRECTIONAL OFFLOAD · SOULSYNC V2',
        body: "Four apps, one ecosystem:\n• Gamified SMS vibes? GachaSwipe & GachaSwipe-Web.\n• Pure hangout vibes? GachaChat & MIKA's Den.\n\nWith > COMPUTE_OFFLOAD & Smart QR Pairing in SYNC & BRIDGE:\n• Scan the QR code in VS Code Den OR GachaSwipe.com to link your phone for live sync & mobile compute offload.\n• One QR packs ALL active routes (Tailscale HTTPS, Tailscale IP, Home LAN, Localhost, encrypted MQTT-WSS) and auto-picks the best lane.\n• Save, edit, delete, or reorder multiple connections — auto-connect rolls through live routes until something purrs back.\n• Offload works BOTH ways: Mobile → Layla PC / Den, OR Den / GachaSwipe.com → Powerful Mobile GPU. SMART AUTO even keeps Chat LLM and Image Diffusion on separate devices to guard KV-cache!\n• SoulSync v2 keeps characters, memories, journals, lorebooks, and threads synced across all 4 apps without losing GachaSwipe's gamification extensions.\n\n> MIKA // deck briefed — go make some chaos. 🐾",
    },
]);

export const GACHACHAT_WHATS_NEW = Object.freeze([
    {
        version: '1.6.4',
        date: '2026-12-31',
        icon: '🛡️',
        color: '#FF5577',
        title: 'THE_SOUL_LOCK',
        body: "Delete buttons finally respect a soul's right to exist! Deleting a character (or a group room) now opens an M.I.K.A. Proxy confirmation popup with a cheeky checkbox — 'I am sure I want to yeet this digital soul into the void' — and the confirm button stays DEAD until you check it. The MIKA soul synced from the Den now carries its Cline lock INTO GachaChat: id `mika` / `builtin` / `protected` characters wear the CLINE badge and can never be deleted from this side (a host hard-guard backs the UI). Plus the {{user}}/{{char}} macro purge: greetings, roster previews, the greeting picker, chat bubbles (legacy threads too!), group room scenarios and per-speaker prompts now always show real names. And the 'SYNCED WITH DEN' toast stopped machine-gunning — it fires exactly ONCE per bridge connection instead of on every live sync delta. > MIKA // no more poof. no more placeholders. 🐾",
    },
    {
        version: '1.6.3',
        date: '2026-12-31',
        icon: '📡',
        color: '#00FF9D',
        title: 'THE_WEB_BRIDGE',
        body: "GachaChat now pairs directly with **GachaSwipe.com** as well as **VS Code Den**! Added the shared **E2E AES-256-GCM MQTT-over-WSS** live bridge transport (`mqttBridgeTransport.js`) with 40 KB chunking so scanning GachaSwipe.com's QR code links your phone over HTTPS with zero mixed-content issues. Exposes **Chat LLM, OOB Directors, Image GPU, and TTS Voice** to GachaSwipe.com and runs live non-destructive **SoulSync v2 + Layla LTM** memory sync across the bridge. Updated QR scanner, bridge standby deck, Settings, and Getting Started copy to reference **VS Code Den or GachaSwipe.com** — synced byte-identically to MIKA's Den v0.42.3! > MIKA // one phone, two hubs. 🐾",
    },
    {
        version: '1.6.2',
        date: '2026-12-31',
        icon: '🎯',
        color: '#00E5FF',
        title: 'THE_SINGLE_SPARK',
        body: "No more memory spam! Memory recall now matches GachaSwipe's weighted top-1 doctrine: defaults to **1** single best-matching memory/journal combined per turn (auto-migrating old saved `6` defaults to `1`, keeping `0` if you turned it off), adds a **Jaccard similarity guard** so near-duplicate memories never stack even at budget `2–3`, ranks group memories across participants by real weighted relevance score, and enforces an **unconditional 10-minute cooldown** per character/group so the same memory won't keep repeating every turn. Slider clamped `0–3`. Mirrored to MIKA's Den v0.42.2! > MIKA // quality over memory avalanche. 🐾",
    },
    {
        version: '1.6.1',
        date: '2026-12-31',
        icon: '💎',
        color: '#00E5FF',
        title: 'THE_MEMORY_BRAID',
        body: "Unified Layla Long-Term Memory integration + canonical format + frosted-glass Soul Gem HUD! GachaChat now probes Layla LTM once at boot (silently falling back to internal `gc_kv` + `localStorage` if the LTM mini-app isn't installed), strips the `layla_` prefix properly via `laylaCharacterId`, and runs deduped 2-way sync on boot, roster import, Soul Gem open/switch, chat turns, LAN Bridge / SoulSync v2 pulls, and memory create/delete. All 4 apps now share GachaSwipe's canonical `( Name • Place ) »monologue«` memory template with zero doubling. Plus the new unified translucent Soul Gem HUD header with left Back button and mobile color-palette dropdown — mirrored byte-identically to MIKA's Den v0.42.1! > MIKA // four decks, one memory. 🐾",
    },
    {
        version: '1.6.0',
        date: '2026-12-30',
        icon: '🧬',
        color: '#00FF41',
        title: 'THE_SOUL_IDENTITY_EXTRACTOR',
        body: "One LLM call now forges a character's IMAGE LOCK on import. Right after every card or Layla-roster import, a consent popup explains the pipeline — core appearance tags (so images finally look like your character!), Soul Gem palette + baseline mood, a compiled M.E.O.W. routine, and work/casual/sleep wardrobe seeds — then a conversion-terminal progress overlay streams the extraction with a glowing progress bar. Extraction ONLY: bio, personality and greetings are never rewritten, and a garbage reply changes nothing (fail-closed). Flip `PROCESS AUTOMATICALLY FOR EVERY IMPORT` at the bottom of the popup or in Settings → WORLD & SOUL. Manual re-run lives in the Character Profile header (the gem button next to ✕). Also fixed: imported characters (roster + card) now appear INSTANTLY — the roster import mutated state in place, leaving the inbox list stale until a reload or Favorites flip. > MIKA // now your wolf girl actually renders as a wolf girl. 🐾",
    },
    {
        version: '1.5.3',
        date: '2026-12-30',
        icon: '🧭',
        color: '#FF2A85',
        title: 'THE_CONSTELLATION_TIDY',
        body: "Bugfix wave for the Soul Gem Constellation — the character switcher is now a tidy DROPDOWN instead of a wall of pills (big rosters used to flood the whole screen!). One pill shows your active character; tap it to open a filterable list — type a name, hit Enter, or poke a row. Layer discipline is now explicit (canvas → stage → HUD → topbar → dropdown → raised window) and the graphics are hardened against WebView compositor pressure: the dozens of per-pill blur layers are gone, the stardust canvas resize is debounced, and the starfield pauses when the tab sleeps. Same fix shipped to GachaSwipe, GachaSwipe-Web, and MIKA's Den. > MIKA // one dropdown to rule them all. 🐾",
    },
    {
        version: '1.5.2',
        date: '2026-12-30',
        icon: '?',
        color: '#00FF41',
        title: 'SINGLE_HELP_BUTTON',
        body: "Collapsed the redundant GUIDE and LOG buttons in Director Settings into one crisp `?` button (and a single combined button inside IMAGE & SYSTEM) — Getting Started and Changelog already live together in the same tabbed deck. > MIKA // merge responsibly. 💜",
    },
    {
        version: '1.5.1',
        date: '2026-12-30',
        icon: '🧭',
        color: '#00E5FF',
        title: 'CLEAN_HEADER_&_AUTO_SAVED_HUBS',
        body: "Decluttered > INBOX_CTRL by pulling the `?` icon — Getting Started and Changelog now live cleanly inside Settings (both header buttons and the new > GETTING_STARTED_&_CHANGELOG card in IMAGE & SYSTEM). Plus hub connections now AUTO-SAVE every time you link (preserving custom names across reconnects) with inline RENAME and Delete right in > SAVED_HUB_CONNECTIONS. > MIKA // the tail has spoken. ✨",
    },
    {
        version: '1.5.0',
        date: '2026-12-30',
        icon: '💎',
        color: '#00FF41',
        title: 'THE_FOUR_APP_SYNC_LOCK',
        body: "The whole ProjectMIKA deck just locked arms. GachaChat v1.5.0 & MIKA's Den v0.41.0 land full Perchance Cloud Relay parity (persistent MQTT listener, LIVE status states, TEST button, 30s setup guide, artStyleSuffix, Hybrid prose+tag protection, CFG 1–30, zero keystroke wipe/reconnect storms), full untruncated memories everywhere, the resizable 2-pane Theater/Layla PC desktop layout (drag the splitter!), this shiny M.I.K.A. Proxy Getting Started + Changelog deck, ROM-06 Preset Engine parity (.risup/.risum/.charx/ST + CBS + envelope-shielded regexes), SoulSync v2 (4-way non-destructive sync across GachaSwipe, GachaSwipe-Web, GachaChat & Den), and Multi-Connection Smart QR + Bidirectional Compute Offload! Also squashed the silent Den memory-purge bug, Inbox character snap-back, M.E.O.W. schema wipe, Group button confusion, MoodSync override shadowing, token-by-token localStorage storm, and group infinite photo loop. Nyaa~ the wiring is spotless. > MIKA // purrs at 97% confidence. 🐾",
    },
    {
        version: '1.4.7',
        date: '2026-12-29',
        icon: '🛡️',
        color: '#00E5FF',
        title: 'OOB_WATERFALL_&_SOUL_HARDENING',
        body: "Landed two-stage OOB routing with the MIKA FREE OOB pool in Den, judge-first Soul Growth 1–5 importance gate + Dim Echo buffer, rehearsal memory timestamps, and dual-layer SQLite settings persistence in GachaChat. > MIKA // the tail has spoken. ✨",
    },
    {
        version: '1.4.0',
        date: '2026-12-28',
        icon: '🌌',
        color: '#B533FF',
        title: 'SOUL_GEM_&_THREADS_DECK',
        body: "Interactive pan/zoom Soul Gem constellation, display-only Mood Sync pill, multi-greeting Threads Deck, and byte-identical 39-file shared core synced between GachaChat and VS Code Den. > MIKA // stay weird, stay synced. 💜",
    },
]);
