# TempusToi — Brand & Visual Design Guide (Instagram, LinkedIn & Web)

| Document Attribute | Specification |
| :---- | :---- |
| **Product** | TempusToi (`public/app/tempustoi`) |
| **Aesthetic** | Late Victorian Steampunk Chronometer (*The Time Machine*, 1895) — Warm, Tactile, Handcrafted |
| **Date** | December 30, 2026 |

---

## 1. Visual Identity Essence

TempusToi should feel like a **handcrafted Victorian precision instrument from an 1895 Richmond workshop**—rich British racing/machine green enamel, burnished brass bezels, gaslight ember highlights, aged parchment readability, and living mechanical rotary dials. It is the tactile, unmistakable opposite of sterile white corporate calendars and generic neon productivity apps.

---

## 2. Locked Colour Palette

Pulled directly from [index.html](file:///c:/projects/company/public/app/tempustoi/index.html) and [design-brief.md](file:///c:/projects/company/public/app/tempustoi/doc/design-brief.md) so social creatives match the live app seamlessly:

| Role | Name | Hex / Value | Usage |
| :--- | :--- | :--- | :--- |
| **Primary Canvas** | Deep Machine Green | `#0B3F30` (`--green`) | Primary slide/app background, enamel dial backplates, card surfaces |
| **Outer Vignette** | Deep Workshop Green | `#051F18` | Outer radial gradient shadow, high-depth framing |
| **Primary Brass Accent** | Burnished Brass Gold | `#E39828` (`--orange`) | Double-line borders, dial bezels, buttons, clock/sun-moon instruments, section headlines |
| **Brand Ember Accent** | Gaslight Ember Red | `#EA572A` (`--red`) | Arched `TempusToi` wordmark fill, active alarm glow, countdown emphasis |
| **Primary Light Text** | Aged Parchment | `#EBD5B8` (`--white`) | Body copy, dial numerals, light parchment content cards (WCAG AA+ on `#0B3F30`) |
| **Secondary Warm Accent** | Polished Rose Sand | `#EFBC9C` (`--pink`) | Sub-labels, subtle badges, secondary metadata highlights |
| **Overdue Indicator** | Radium / Verdigris Glow | `#00FF0088` (`--overdue`) | Subtle luminescent accent for expired / overdue dial rings |
| **Dark Ink on Parchment** | Deep Forest Ink | `#0B3F30` | Crisp text inside brass pill buttons (`#E39828`) or aged-parchment cards (`#EBD5B8`) |

### Signature Background Gradient (Instagram Slide & Reel Backdrop)
```css
background: radial-gradient(circle farthest-corner at 50% 10%, #0B3F30 10%, #051F18 100%);
border: 6px double #E39828;
```

---

## 3. Typography Rules

| Usage | Font | Weight & Style | Notes |
| :--- | :--- | :--- | :--- |
| **Brand Wordmark & Hero Slide Headlines** | **Rye** | `400` (Display) | Gaslight Ember `#EA572A` fill with crisp brass shadow (`-3px 3px 0 #E39828`) for the arched wordmark, or `#E39828` / `#EBD5B8` for short display headlines (`<= 8 words`). |
| **Slide Subheads & UI Labels** | **Roboto Slab** | `600–700` (SemiBold/Bold) | Primary headline & card copy font on Instagram/LinkedIn slides—warm vintage slab character with excellent mobile legibility. |
| **Editorial Pull Quotes & Taglines** | **Libre Baskerville** | `400` / `Italic` | Use for short 1-line story subtitles or narrative callouts (`#EBD5B8`). |
| **Countdown Dial Numerals** | **Roboto Slab** / **Share Tech Mono** | `700` (Bold) | Large, crisp tabular numerals inside segmented circular dials (`02`, `14`, `30`, `16`). |

> **Mobile Readability Rule:** Reserve **Rye** for the `TempusToi` logo and short 3–7 word hero hooks. Keep bullet points, comparisons, and Story body text in **Roboto Slab** (or clean geometric sans for tiny badges) at high contrast (`#EBD5B8` on `#0B3F30`, or `#0B3F30` on `#EBD5B8`).

---

## 4. Logo, Watermark & Visual Motifs

* **Wordmark:** Arched **`TempusToi`** in **Rye** (`#EA572A` fill with `#E39828` drop-shadow), matching the live SVG header arc.
* **Compact Watermark:** Place a subtle arched `TempusToi` badge at top-center and `dulceeng.com.au/app/tempustoi` near the bottom safe line on Carousels and LinkedIn PDFs.
* **Official Mascot ("Carina — Victorian Steampunk Edition"):** Dulce Engineering's signature slim tabby cat mascot dressed in a deep-green Victorian Timekeeper waistcoat with brass buttons, pocket watch, and forehead clockmaker goggles — tying TempusToi visually to Porottoz while fitting TempusToi's 1895 aesthetic. Full specs in [mascot-guide.md](file:///c:/projects/company/public/app/tempustoi/doc/marketing/mascot-guide.md).
* **Signature Graphic Motifs:**
  * **4-Dial Rotary Complication Cluster** (`Days` · `Hours` · `Minutes` · `Seconds`) with segmented tick marks and red/brass rings.
  * **Analog Chronometer (`<de-clock>`)** & **Diurnal Sun/Moon Gauge (`<de-sun-moon>`)**.
  * **Double-Line Burnished Brass Frames** (`border: 4px double #E39828`) echoing the app's signature outer border.
  * **Dark Enamel Cards (`rgba(11, 63, 48, 0.85)` with `#E39828` border)** or **Aged Parchment Cards (`#EBD5B8` with `#0B3F30` ink)** for high-contrast carousel clarity.

---

## 5. Social Format & Safe-Zone Specs

### Instagram Reels & Stories (`1080 × 1920 px`, 9:16 Vertical)
* **Top safe margin:** Leave top **250 px** clear (profile header / story progress bars / Reels label).
* **Bottom safe margin:** Leave bottom **420 px** clear (caption, audio bar, Story reply box, CTA button).
* **Right safe margin:** Leave right **150 px** clear in the lower half (Like / Comment / Share icons on Reels).
* **Best framing:** Center the live mobile recording or Victorian chronometer card in the middle `1080 × 1250` safe zone, framed by subtle double-line brass trim.

### Instagram Feed Carousels & LinkedIn PDFs (`1080 × 1350 px`, 4:5 Portrait — Preferred)
* Maximizes vertical mobile feed real estate and exports cleanly to LinkedIn native PDF Document Carousels (`3:4` or `4:5` portrait).
* **Outer margin:** Minimum **80 px** padding inside the double brass frame on all four sides.
* **Slide rhythm:**
  * *Slide 1 (Hook):* Bold headline (`<= 9 words`) + Carina in Victorian Timekeeper attire + glowing rotary dial focal point + `"Swipe →"` brass pill.
  * *Slides 2–4 (Value):* 1 single idea per slide, dark enamel or parchment card + visual dial/UI motif (`<= 25 words` per slide).
  * *Final Slide (CTA):* Clear summary + 3 benefit pills + URL + `"Link in bio"` (Instagram) or `"Link in comments"` (LinkedIn).

---

## 6. Design Do's & Don'ts

* **Do** keep the palette warm and luminous (rich `#0B3F30` emerald enamel + gleaming `#E39828` brass + readable `#EBD5B8` parchment)—Victorian workshop warmth, never muddy dark grey.
* **Do** showcase realistic, relatable demo countdowns (*"Focus Sprint — 25m"*, *"Product Launch — 3d 04h"*, *"Friday Review — Weekly"*).
* **Do** keep Carina's slim silhouette, golden-amber eyes, and **bright white tail tip** unmistakable in every illustration.
* **Don't** crowd more than 3 lines of body copy onto a single Reel frame or Carousel slide.
* **Don't** over-clutter slides with tiny photorealistic gears that reduce text legibility on small phone screens—keep brass filigree clean, crisp, and stylized.
* **Don't** use harsh pure white (`#FFFFFF`) cards or cold neon blue gradients that clash with the 1895 palette.
