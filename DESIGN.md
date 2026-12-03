# Eleehia — DESIGN.md
**Aesthetic Direction:** Editorial Clinical Precision  
**Brand Tagline:** Access and understand your health.

---

## 1. Visual DNA & Principles

1. **Calm Authority Over Decorative Noise:** Healthcare interfaces earn trust through clarity, hierarchy, and restraint — never through loud multi-stop gradients, gratuitous glow effects, or nested card-inside-card boxes.
2. **Editorial Typography:** Pair crisp humanist sans-serif UI text (`Plus Jakarta Sans`) with refined editorial serif display headings (`Newsreader`) for human warmth and authority, and `JetBrains Mono` with `tabular-nums` for Eleehia Health IDs, MDCN/MLSCN/PCN credentials, lab markers, and blood pressure readings.
3. **Warm-Neutral Canvas & Hairline Rhythm:** Use a calm off-white clinical canvas (`#F9FAF8`) with crisp `#FFFFFF` elevated surfaces separated by 1px hairline borders (`#E5E7EB` / `border-slate-200/90`) rather than heavy drop shadows.
4. **Restrained Brand Colour:** Reserve Eleehia's emerald-teal brand palette (`#047857` primary, `#0D9488` clinical accent, `#0F172A` high-contrast ink) for primary actions, verified status indicators, and active navigation states.
5. **Semantic Clinical Signals:**
   - Verified / Normal: Deep Emerald (`#047857` on `#ECFDF5`)
   - Attention / Review: Warm Amber (`#B45309` on `#FFFBEB`)
   - Urgent Escalation / Allergy: Crisp Crimson (`#BE123C` on `#FFF1F2`)
   - AI Extracted (Unverified): Distinct Teal (`#0F766E` on `#F0FDFA`) — always visually separable from verified clinical records.

---

## 2. Anti-Patterns Strictly Eliminated (Impeccable Rules)

- No generic rainbow/purple-blue AI gradients or flashy hero banners.
- No card-inside-card nesting: use hairline dividers (`divide-y divide-slate-200/80`) inside lists and panels.
- No pill-badge overload: limit badges to meaningful status, provenance, or verification states.
- No emojis anywhere in UI chrome — Lucide SVG icons only.
- All interactive elements meet WCAG AA contrast and clear keyboard focus rings (`focus-visible:ring-2`).
- Responsive parity across mobile (`375px`), tablet (`768px`), and desktop (`1280px+`).
