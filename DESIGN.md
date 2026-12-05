# Eleehia Design System (`DESIGN.md`)

**Brand:** Eleehia — *Access and understand your health.*  
**Aesthetic Direction:** Calm, editorial healthcare clarity. Warm paper canvas, botanical forest accents, serif display headings paired with crisp tabular UI typography. Zero generic "AI slop" (no gratuitous purple/blue gradients, no status-chip soup above headings, no nested card-in-card clutter, no emojis).

## Color Tokens
- **Canvas:** `#FAFBF9` (warm clinical paper)
- **Surface:** `#FFFFFF` (crisp card surface with `1px solid #E5E7EB` hairlines)
- **Ink (Primary):** `#0F172A` (`slate-950` / `slate-900`)
- **Ink (Secondary):** `#475569` (`slate-600`, WCAG AA compliant on `#FFFFFF` and `#FAFBF9`)
- **Primary Botanical Forest:** `#2E6B4E` (hover: `#24553E`)
- **Deep Botanical Text (on tint):** `#1D4E38`
- **Soft Sage Tint:** `#EAF3EE` (border: `#C6DFD2`)
- **Editorial Dark Surface:** `#0B2B1E`

## Typography & Hierarchy
- **Display Headings:** `font-editorial` (serif), `text-balance`, tight tracking (`-0.025em`)
- **Eyebrows:** `text-xs font-semibold uppercase tracking-[0.14em] text-[#2E6B4E]` (plain typographic eyebrow — never a floating pill badge)
- **Clinical & Financial Numbers:** `tabular-nums` (`clinical-mono` for lab values & health IDs)

## Interaction, Accessibility & Motion
- **Semantic HTML:** Never nest `<button>` inside `<a>`/`<Link>`.
- **Focus States:** Universal `2px solid #2E6B4E` `:focus-visible` ring with `2px` offset.
- **Touch Targets:** Minimum `36px–44px` interactive height on mobile and desktop.
- **Motion:** Compositor-only (`transform`, `opacity`), `<= 250ms` strong ease-out, respecting `prefers-reduced-motion: reduce`.
