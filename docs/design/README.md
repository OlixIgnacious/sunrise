# kukuruku — Phase 2 design reference

Stitch mockups for the sunrise-gradient aesthetic, plus the tokens to implement in `src/ui/`.
PNGs are the visual reference; the `.html` files carry the exact CSS values worth porting.

- **Stitch project:** `Sunrise Sync Alarm` — `projects/14016482649928931401`
- **Design system:** `Kukuruku Sunrise` — `assets/1835898800121032623`

## Screens

| File | Screen | Status |
|---|---|---|
| `01-home` | Home / Next Alarm | done |
| `02-alarm-ringing` | Alarm Ringing (wake-up light) | done |
| `03-morning-briefing` | Morning Briefing | done |
| `04-sunrise-forecast` | Sunrise Forecast | done — featured "best this week" card + 6-day list with quality pills |
| `05-alarm-settings` | Alarm Settings | done |
| `06-location` | Location | done |
| `07-onboarding` | Onboarding / Permissions | done |

## Tokens

**Sky, layer 1 — linear (dark):**
`#12101f 0%, #221b3a 22%, #46375f 45%, #8a5470 62%, #d9705c 72%, #7e4050 84%, #331f33 93%, #17111f 100%`
The warm band at 72% is the horizon. The bottom ~12% must fall to near-black so the tab bar
stays legible.

**Sky, layer 2 — hero glow:** a separate radial behind the big time, high in the frame:
`radial-gradient(circle at 50% 28%, rgba(255,164,92,0.45) 0%, rgba(255,164,92,0.14) 45%, transparent 72%)`

**Sky (light theme):** `#e8e6f5 → #f3e4ec → #ffd9c2 72% → #f0bda6 100%`

**Accents:** amber `#ffa45c` (active alarm only) · coral `#ff7e5f` · indigo `#5b4bc4` (night/inactive)
**On-amber label:** `#3d1c00`

**Text (dark):** `#ffffff` / `rgba(255,255,255,0.68)` / `rgba(255,255,255,0.45)`
**Glass:** fill `rgba(255,255,255,0.10)`, 1px stroke `rgba(255,255,255,0.16)`, 24px backdrop blur

**Sunrise quality:** vivid `#ff7e5f` · good `#ffa45c` · fair `#c9a227` · flat `#7a8699`.
Never red/green — it is a forecast, not an error state.

**Type:** Inter throughout. Display time 88px/200 weight/-0.03em, tabular figures.
Headline-lg 34/700 · headline-md 22/600 · body 17/400 · label-caps 12/600/0.08em uppercase.

**Shape:** cards 24px, buttons 16px or pill, controls 12–16px. Depth is glass over sky — no drop shadows.

## Stitch timeouts are false negatives

`generate_screen_from_text` reported `The operation timed out.` five times on the
Forecast screen. **Every one of those generations actually succeeded server-side** — the
timeout is the MCP transport giving up, not the job failing. `list_screens` lagged for
hours and showed nothing, which made the loss look real; it later converged and listed
all of them.

So on a timeout: **do not regenerate.** Wait, re-list, or check stitch.withgoogle.com.
Retrying blindly is why this project now holds 5 near-duplicate "Sunrise Forecast"
screens and 2 "Onboarding - Permissions" — worth a tidy-up in the web UI.

`04-sunrise-forecast` here is the richest of the five (screen `1d1d09d9…`). A simpler
list-only variant, `Sunrise Forecast List` (`56f49fba…`), is also in the project.

## Known issues to fix in code

These are mockup artifacts, not decisions — correct them when implementing:

- **Location** (`06`): the lower half stays warm, so the RECENT list, the region labels and the
  footnote lose contrast. Apply the real gradient (dark at the bottom) as specced above.
- **Alarm Settings** (`05`): toggles rendered as blue checkboxes. They must be iOS switches, amber when on.
- **Morning Briefing** (`03`): "WHAT TO WEAR" / "COMMUTE" kickers are amber on a warm background —
  use white or near-white there.
- **Alarm Ringing** (`02`): the "Bengaluru · 14° and clear" line is too dim against the glow;
  lift it to at least 68% white.
