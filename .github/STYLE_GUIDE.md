# 🎨 GachaChat Visual Language — Contributor Style Guide

GachaChat looks the way it does **on purpose**. The obsidian-glass /
neon-terminal aesthetic is the product's identity — a dark glass sanctuary
rendered in one of five preset themes, hand-tuned across releases and
shared byte-for-byte with MIKA's Den. The fastest way to get a PR rejected
here is to ship styling that looks like a generic AI-generated chat app —
no matter how clean the code is. This guide tells you exactly what the
language is, so your UI changes speak it fluently.

**The one-line test:** GachaChat is a *retro-future terminal that happens
to be a chat sanctuary* — not a SaaS messenger. If your change would look
at home in a generic Material chat clone, it is wrong here, no matter how
polished it is.

## The two dialects

GachaChat speaks two visual dialects, deliberately:

| | **Terminal dialect** | **Glass dialect** |
|---|---|---|
| Where | chrome, settings, meters, toasts, readouts | chat surfaces, constellation, ROM rack |
| Type | monospace stack, uppercase, letter-spaced | themed body text, warm headings |
| Radii | **4px** | larger glass radii per surface |
| Borders | 1px hairline at low alpha | themed `--gc-border` hairline |
| Extras | scanlines, CRT glow, inset glows | `backdrop-filter` glass (rationed — see Law 7) |
| Voice | `> SNAKE_CASE` labels | friendly, warm |

**The terminal always wins for chrome.** Settings, buttons that operate
the machine, status readouts, toasts → terminal dialect. Warmth is
reserved for conversation.

## Hard laws (PR-ending violations)

1. **No new styling frameworks or dependencies.** No Tailwind, Bootstrap,
   MUI, CSS modules, styled-components, or CSS-in-JS. Styling lives in
   `src/core/styles/` (the `--gc-*` token system) and inline `style={{ }}`
   objects in components. That is the whole system, chosen deliberately
   for the WebView realities this app lives in — and remember, every style
   change here mirrors into MIKA's Den byte-for-byte via `npm run sync:den`.
2. **Never invent colors.** Use the semantic `--gc-*` tokens (below) and
   their preset values. A brand-new hex in a PR will be asked to justify
   its existence in an issue first. The one sanctioned exception is the
   user-driven Custom Hex preset (`sanitizeHex()` in `themes.js`).
3. **Depth = light, never gray.** Panels are separated by border color,
   inset glow, and shadow — never by lighter-gray-on-darker-gray. No
   gray-on-gray panels.
4. **"Disabled" = opacity, not a new color.** Use `opacity: 0.35–0.5` on
   the existing colors.
5. **No pure `#fff` for chat/message text.** Body text is the themed
   `--gc-text`; roleplay text is `--gc-rp-text`; terminal readouts use the
   preset lanes.
6. **No un-glowed terminal chrome.** Neon elements carry soft glow shadows
   (`--gc-glow`); a flat hairline with no glow reads as unfinished.
7. **Glass is rationed (compositor-pressure law).** `backdrop-filter` on a
   fullscreen animated stage is allowed on **at most 2 instances**
   (dropdown panel + raised window). Per-pill / per-button blurs across a
   50-item roster = dozens of GPU blur surfaces = torn, flashing textures
   in WKWebView. This scar shipped once (v1.5.3); it never ships again.
8. **Roster surfaces: one control + dropdown, never N pills
   (chip-flood law).** The Soul Gem topbar renders exactly ONE character
   pill (the active character) plus a dropdown panel (filter input →
   scroll list → Enter picks first → outside-click/Esc close).
   Single-character rosters degrade to a plain pill. This law applies to
   ANY future roster surface.
9. **Fullscreen-overlay layer law.** Every fullscreen shell sets
   `isolation: isolate` + a solid `background-color` under its gradients,
   and an explicit in-shell ladder: canvas 0 → stage 1 → hint 5 → zoom-HUD
   6 → topbar 20 → dropdown 30 → raised window 40. The shell-root z-index
   is the only number that matters vs the rest of the app.
10. **Don't redesign canonical screens.** The inbox, the chat canvas, the
    constellation stage, the ROM rack, and the settings shell are
    canonical. Fix bugs in them; propose redesigns in an issue first.
11. **Motion is performance law, not decoration** — see the Motion section.
    This one has real crash-class history behind it.
11. **Motion is performance law, not decoration** — see the Motion section.
    This one has real crash-class history behind it.

## The token system (the closed set — `src/core/styles/themes.css`)

| Token | Role |
|---|---|
| `--gc-bg` / `--gc-bg-elev` / `--gc-panel` | void / elevated / panel surfaces |
| `--gc-glass` | glass surface fill (with `backdrop-filter`, rationed per Law 7) |
| `--gc-primary` (+ `--gc-primary-rgb`) | the preset's workhorse lane — borders, glows, interactive chrome |
| `--gc-secondary` (+ `--gc-secondary-rgb`) | the preset's counter-lane |
| `--gc-meow` | M.E.O.W. / loving-world lane |
| `--gc-accent` | sparse accent lane |
| `--gc-danger` | destructive / error lane |
| `--gc-pink` | hot-pink `#FF107A` — the GachaSwipe love lane, present in every preset |
| `--gc-text` / `--gc-text-dim` | primary / secondary body text |
| `--gc-rp-text` | roleplay prose color |
| `--gc-border` | hairline: `rgba(var(--gc-primary-rgb), 0.32)` |
| `--gc-glow` | `0 0 18px rgba(var(--gc-primary-rgb), 0.25)` |
| `--gc-font-mono` | `ui-monospace, 'SF Mono', Menlo, Consolas, monospace` |

### The five presets (+ Custom Hex)

| Preset | `--gc-primary` | `--gc-secondary` | Character |
|---|---|---|---|
| `terminal_green` (default) | `#00FF41` | `#FFB000` | VS Code obsidian emerald |
| `gachaswipe_neon` | `#00E5FF` | `#FF107A` | classic cyan & hot pink holography |
| `phosphor_amber` | `#FFB000` | `#FF6A00` | warm retro CRT phosphor |
| `cyber_violet` | `#B533FF` | `#00E5FF` | synthwave orchid & electric cyan |
| `ice_blue` | `#38BDF8` | `#818CF8` | crisp glacial terminal & indigo |
| `custom` | user hex | user hex | sanitized via `sanitizeHex()` |

Presets live in `src/core/engines/themes.js` (`THEME_PRESETS`) and mirror
into `src/core/styles/themes.css` (`[data-gc-theme="…"]` blocks). Change
one, change both — then `npm run sync:den`.

**Brightness comes from glow, not fill.** Build surfaces from low-alpha
variants of the token rgb triplets; a full-opacity lane fill is almost
always wrong.

## Recipes

### Terminal surface (settings panels, readouts, meters)

```css
background: var(--gc-panel);
border: 1px solid var(--gc-border);
border-radius: 4px;
box-shadow: inset 0 0 8px rgba(var(--gc-primary-rgb), 0.05), var(--gc-glow);
font-family: var(--gc-font-mono);
letter-spacing: 0.03em;
```

### Glow

Neon elements glow softly — `box-shadow` at `0.25` alpha via `--gc-glow`,
inset glows on wells. Radius scale: **4px** for terminal chrome, larger
glass radii for conversation surfaces.

### Microcopy voice

- System / section labels: `> SNAKE_CASE`, optionally with a `// SUBTITLE` — e.g. `> DIRECTOR_SETTINGS`, `> RELAY_UPLINK // CONNECTION_REQUEST`
- Buttons and actions: bracket labels — `[ CONFIRM_UPLINK ]`, `[ SAVE_CUSTOM ]`
- ALL-CAPS, monospace, letter-spaced. Emoji are used as *functional*
  glyphs (📌 ✏️ ↻ ⚙️), not decoration.
- Don't rewrite terminal copy into friendly SaaS sentences — the machine
  speaks like a machine.

### Iconography

Icons are **custom inline SVG**, not a library. Stroke glyphs:
`stroke="currentColor"`, round caps/joins. Icons inherit color from their
parent via `currentColor` — they never hardcode hex; the surrounding
lane/glow recipe owns color. No icon npm packages or icon fonts.

### Motion (a performance scar, not a style choice)

GachaChat runs inside Android/iOS WebViews next to an on-device LLM. The rules:

- Animate **transform / opacity only** — never layout properties, and never
  `filter` / `backdrop-filter` on scroll paths (a measured scroll-jank scar).
- Decorative layers must be `pointerEvents: 'none'`.
- Stardust canvases: rAF-debounced resize with skip-if-unchanged, and rAF
  must **pause while `document.hidden`**.
- No scroll-triggered, parallax, or animation libraries. Ever.
- Respect `prefers-reduced-motion`.

## Example: generic vs. GachaChat

```jsx
// ❌ REJECTED — generic AI-chat button, invented colors
<button style={{
  background: 'linear-gradient(135deg, #6366f1, #8b5cf6)',
  borderRadius: 12,
  color: '#fff',
  fontWeight: 600,
}}>Continue</button>

// ✅ GachaChat — terminal dialect action on theme tokens
<button style={{
  background: 'rgba(var(--gc-primary-rgb), 0.08)',
  border: '1px solid var(--gc-border)',
  borderRadius: 4,
  boxShadow: 'inset 0 0 8px rgba(var(--gc-primary-rgb), 0.06), var(--gc-glow)',
  color: 'var(--gc-primary)',
  fontFamily: 'var(--gc-font-mono)',
  letterSpacing: '0.05em',
  padding: '10px 14px',
}}>[ CONFIRM_UPLINK ]</button>
```

## Pre-PR checklist

- [ ] `npm test` green · `npm run lint` green · `npm run check:den-sync` → `SYNC OK: all 45`
- [ ] No new style dependencies — styling is `src/core/styles/` + inline `style={{ }}`
- [ ] Every color is a `--gc-*` token or an alpha variant of one
- [ ] Terminal chrome: 4px radii · hairline border · glow · monospace uppercase label
- [ ] Depth via border + glow, never gray-on-gray · disabled = opacity
- [ ] No pure `#fff` chat text · no un-glowed neon chrome
- [ ] `backdrop-filter` rationed (≤2 on fullscreen animated stages) · roster surfaces are one control + dropdown
- [ ] Fullscreen shells: `isolation: isolate` + solid base + explicit layer ladder
- [ ] Animations are transform/opacity · canvases pause when hidden
- [ ] Microcopy keeps the terminal voice (`> LABELS`, `[ BRACKETS ]`)
- [ ] Icons are inline SVG (`currentColor`) — no icon libraries
- [ ] Canonical screens untouched — or an issue discussed the redesign first

If a reviewer asks "would this look at home in a generic messenger clone?"
and the honest answer is yes — expect the PR back with comments. This app
looks the way it does because someone loves it; keep it that way. 🐾

