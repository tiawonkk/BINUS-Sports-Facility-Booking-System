# BeeSports @Malang — Logo & Brand Usage Guidelines

> Practical brand identity guide for the **BeeSports @Malang** (BINUS @Malang Sports Facility Reservation Platform) logo kits. Covers all three full production kits (**A · Court Crest**, **B · Signature Sweep**, **C · Tip-Off Varsity**) plus the standalone **BEESPORTS @MALANG** geometric wordmark.

---

## 1. Brand Marks & Concept Overview

All three signature marks combine the letter **B** (*BeeSports / BINUS*) decisively overlapping a **tilted basketball** in Z-depth, separated by a **true alpha-transparent knockout** (no fake white strokes) so every asset adapts seamlessly across light, dark, and photographic surfaces.

| Concept | Folder | Character & Best Use |
| :--- | :--- | :--- |
| **A · Court Crest** | `concept-a-court-crest/` | Upright architectural geometric **B** (45° chamfered spine) with the equatorial basketball seam flowing directly from the waist. Closest native match to the current `Outfit` website UI and strongest 16px favicon legibility. |
| **B · Signature Sweep** | `concept-b-signature-sweep/` | Kinetic calligraphic **B** with an aerodynamic tapered underline swoosh slashing across the basketball. Best for an expressive athlete-signature lifestyle & merch identity. |
| **C · Tip-Off Varsity** | `concept-c-tip-off-varsity/` | Forward-slanted 10° championship varsity **B** with slab spurs and exact 45° athletic bevels separated via a sharp mitered knockout. Best for high-impact collegiate sports-league branding. |
| **Wordmark Only** | `wordmark/` | Custom geometric outlined **BEESPORTS @MALANG** logotype (100% vector paths, zero `<text>` dependency). |

### Lockup Formats (included in every kit)
- **Symbol-only** (`*-symbol-*.svg`): App icons, favicons, avatars, QR ticket watermarks, navbar icon paired with HTML text.
- **Horizontal lockup** (`*-horizontal-*.svg`): Website headers, slide decks, email signatures, wide banners, facility signage.
- **Stacked lockup** (`*-stacked-*.svg`): Jerseys, tote bags, posters, social avatars, splash screens, GOR entrance boards.
- **Small-size cut** (`*-symbol-small.svg` & `web-icons/`): Thickened basketball seams and wider knockout gap engineered specifically for `16px–32px` displays.

---

## 2. Clear Space

Maintain an unobstructed clear zone of **`1 × X`** around all four sides of any symbol or lockup, where:
- **For symbols:** `X` = width of the **B's vertical stem** (approx. `15%` of the symbol's height).
- **For horizontal / stacked lockups:** `X` = cap height of **`@MALANG`** (or `50%` of the `BEESPORTS` cap height).

Clear space scales proportionally with the logo — never use a fixed pixel margin across different sizes.

---

## 3. Minimum Sizes

| Format | Minimum Screen Size | Minimum Print Width | Recommended File |
| :--- | :--- | :--- | :--- |
| **Symbol (Standard)** | `32 px × 32 px` | `10 mm` | `*-symbol-color.svg` / `*-symbol-dark.svg` |
| **Symbol (Favicon / Micro)** | `16 px × 16 px` | `6 mm` | `*-symbol-small.svg` / `web-icons/favicon.svg` |
| **Horizontal Lockup** | `140 px wide` | `35 mm wide` | `*-horizontal-color.svg` |
| **Stacked Lockup** | `72 px wide` | `20 mm wide` | `*-stacked-color.svg` |
| **Wordmark Only** | `110 px wide` | `28 mm wide` | `wordmark/svg/beesports-wordmark-color.svg` |

---

## 4. Colour System

Matches the live web application tokens in `Apps/web/src/index.css`:

| Role | Token Name | HEX | RGB | CMYK (Approx.) | Pantone (Approx.) |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **Primary Ink** | Court Green | `#12302A` | `18, 48, 42` | `85, 45, 62, 68` | `PMS 5535 C` |
| **Primary Accent** | Basketball Orange | `#E8590C` | `232, 89, 12` | `0, 72, 100, 0` | `PMS 1585 C` |
| **Canvas / Reversed B** | Warm Ground | `#F4F4F1` | `244, 244, 241` | `2, 2, 4, 0` | `Warm Gray 1 C` |
| **Pure Surface** | White | `#FFFFFF` | `255, 255, 255` | `0, 0, 0, 0` | — |
| **Maple Accent** | Court Sand | `#E9D2A6` | `233, 210, 166` | `8, 16, 36, 0` | `PMS 7507 C` |

### Approved Logo / Background Pairings
- **On White (`#FFFFFF`) or Warm Ground (`#F4F4F1`):** Use **Full Colour** (`*-color.svg`: Court Green `#12302A` B + Basketball Orange `#E8590C` ball) or **1-Colour Black / Mono Green**.
- **On Court Green (`#12302A`) or Charcoal/Dark Surfaces:** Use **Dark-Background 2-Colour** (`*-dark.svg`: Warm Ground `#F4F4F1` B + Basketball Orange `#E8590C` ball) or **Reversed White** (`*-white.svg`).
- **On Busy Photos (court photography, jerseys):** Place the **App Icon tile** (`*-app-icon.svg`) or use **Reversed White** (`*-white.svg`) over a dark scrim (`rgba(18, 48, 42, 0.72)`).
- **Single-colour print / stamps / engraving / embroidery:** Use `*-black.svg`, `*-white.svg`, or `*-mono-12302a.svg`.

> **Optical Note:** All `*-white.svg` and `*-dark.svg` variants include subtle irradiation compensation (wider seams and knockout gap) so light strokes on dark surfaces match the perceived weight of dark marks on light backgrounds.

---

## 5. Typography & Licensing

- **Logo Wordmark (`BEESPORTS @MALANG`):** Custom-constructed geometric vector paths embedded directly in every lockup SVG. Zero live `<text>` elements — renders identically across all browsers, operating systems, and print vendors without installing fonts.
- **UI & Marketing Headlines / Body:** `Outfit` (Google Fonts — **SIL Open Font License 1.1**, free for commercial web, app, and print use). Weights: `400`, `500`, `600`.
- **Technical / Schedule Data & Booking Codes:** `JetBrains Mono` (**SIL Open Font License 1.1**). Weights: `400`, `500`.

---

## 6. Do's & Don'ts

**Do:**
- Always scale proportionally from the SVG masters or high-resolution PNG exports.
- Use the dedicated `web-icons/` bundle (`favicon.svg`, `favicon.ico`, `apple-touch-icon.png`, `icon-192.png`, `icon-512.png`, `maskable-512.png`) for web and PWA deployment.
- Switch to `*-dark.svg` or `*-white.svg` whenever background lightness falls below 45%.

**Don't:**
- Don't stretch, squash, shear, or rotate the marks.
- Don't recolour the basketball or letter **B** outside the approved brand palette.
- Don't add drop shadows, outer glows, bevels, or gradients on top of the flat logo masters.
- Don't fill the transparent knockout gap with solid white on coloured backgrounds.
- Don't rearrange or resize the symbol relative to the wordmark inside locked horizontal/stacked files.

---

## 7. Production Handover Notes

1. **Web Integration (`Apps/web`):** Copy the contents of your preferred concept's `web-icons/` folder into `Apps/web/public/`, and paste `<head>` tags from `web-icons/head-snippet.html` into `Apps/web/index.html`.
2. **Vinyl Cutting & Embroidery Note:** The SVG masters use a clean `<mask>` for the basketball seams and overlapping knockout so they remain compact (`~1–2 KB`), editable, and alpha-transparent on the web. For physical vinyl plotters or embroidery digitizers that do not evaluate SVG `<mask>`, open the SVG master in Illustrator/Inkscape and run **Object → Expand / Flatten Transparency** (or *Path → Difference*) before exporting `.eps` / `.ai` / `.dst`.
3. **Trademark Clearance:** All concepts are original geometric constructions created specifically for BeeSports @Malang. Before commercial trademark registration or mass merchandise production, run an official trademark database check (DJKI Indonesia / WIPO) and reverse image search.
