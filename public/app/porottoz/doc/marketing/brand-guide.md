# Porottoz — Brand & Visual Design Guide (Instagram & Web)

| Document Attribute | Specification |
| :---- | :---- |
| **Product** | Porottoz (`public/app/porottoz`) |
| **Aesthetic** | Playful, Tactile, Whimsical Pastel Utility |
| **Date** | December 29, 2026 |

---

## 1. Visual Identity Essence

Porottoz should feel **approachable, bright, and stress-free**—the visual opposite of intimidating dark spreadsheets or sterile banking dashboards. Its signature look combines soft pastel gradients, bold bubbly display lettering, circular mechanical dials/gauges, and friendly coin accents.

---

## 2. Locked Colour Palette

Pulled directly from [style/index.css](file:///c:/projects/company/public/app/porottoz/style/index.css) so Instagram creatives match the live app seamlessly:

| Role | Name | Hex / Value | Usage |
| :--- | :--- | :--- | :--- |
| **Primary Brand Accent** | Mint Green | `#90EE90` | Headline fill (`P🪙r🪙tt🪙z`), positive highlights, PWA theme colour |
| **Primary Gauge Stroke** | Leaf Green | `#44AA44` (`#4a4`) | Daily allowance arc, positive ticks, success callouts |
| **Secondary Background** | Soft Sky Blue | `#B0C4DE` | Upper radial gradient backdrop, calm carousel backgrounds |
| **Warm Base Glow** | Warm Sand / Tan | `#F3C07B` | Lower radial gradient backdrop, warm contrast highlights |
| **Timer Accent** | Brick Red | `#AA4444` (`#a44`) | Countdown timer arcs, urgency cues |
| **Spin Ring Accent** | Olive Gold | `#AAAA44` (`#aa4`) | Animated dial rings, badges |
| **Playful Accents** | Blush Pink / Lemon | `#FFB6C1` / `#FFFFB0` | Secondary sticker badges, callout pills, carousel variety |
| **Primary Text / Ink** | Deep Charcoal Green | `#1A221A` | Body copy, subtitles, high-contrast captions (WCAG AA+) |
| **Button & Pill Fill** | Translucent Charcoal | `#000000CC` (`#000c`) | Pill callouts, dark CTA badges, white-on-dark labels |
| **Card Surface** | Frosted White | `rgba(255,255,255,0.85)` | Slide cards, phone caption boxes (increase opacity on IG for legibility) |

### Signature Background Gradient (Instagram Slide & Reel Backdrop)
```css
background: radial-gradient(circle at bottom, #F3C07B 20%, #90EE90 50%, #DDDDDD 62%, #B0C4DE 75%);
```

---

## 3. Typography Rules

| Usage | Font | Weight & Style | Notes |
| :--- | :--- | :--- | :--- |
| **Brand Wordmark & Slide Headlines** | **Sniglet** | `800` (ExtraBold) or `600` | Mint `#90EE90` fill with crisp dark shadow (`0 3px 10px rgba(0,0,0,0.65)`) or `#1A221A` on frosted white cards. |
| **Playful Subheadings & App Accents** | **Playwrite NG Modern** | `400` (Regular) | Use sparingly for short handwritten-style subheads (2–6 words max). |
| **Instagram Body Copy & Video Captions** | **System Sans / Plus Jakarta Sans / Inter** | `600–700` (SemiBold/Bold) | **Important:** Keep long Instagram slide bullets and Reel subtitles in a clean geometric sans-serif—cursive scripts get hard to read at small mobile sizes. |
| **Countdown & Dollar Numbers** | **Sniglet** (hero `$`) / **Monospace** (timers) | Bold | Make the daily dollar amount the largest focal point on every graphic. |

---

## 4. Logo, Watermark & Visual Motifs

* **Wordmark:** `P🪙r🪙tt🪙z` rendered in `Sniglet` (`#90EE90` with dark outline/shadow), using crisp coin glyphs (`🪙` or vector coin icons) for the three `o`s.
* **Compact Watermark:** Place a subtle `Porottoz` badge + `dulceeng.com.au/app/porottoz` in the bottom-center (above Instagram's safe-zone line) or top-center on Carousels.
* **Official Mascot ("Carina"):** A cute, slim, clever & quirky Japanese pastel cartoon tabby cat wearing a mint-green coin collar — see the full character bible and master reference sheet in [mascot-guide.md](file:///c:/projects/company/public/app/porottoz/doc/marketing/mascot-guide.md).
* **Signature Graphic Motifs:**
  * Circular **Daily Allowance Gauge** (green arc + big dollar value inside).
  * Concentric **Countdown Timer Dials** (red/gold rings).
  * Frosted white rounded cards (`border-radius: 24px`, soft drop shadow `0 12px 28px rgba(0,0,0,0.18)`).
  * Dark pill icon chips matching the app's inline guide buttons (`➕`, `💰`, `💸`, `✏️`, `💬`).

---

## 5. Instagram Format & Safe-Zone Specs

### Reels & Stories (`1080 × 1920 px`, 9:16 Vertical)
* **Top safe margin:** Leave top **250 px** clear (profile header / Reels label).
* **Bottom safe margin:** Leave bottom **420 px** clear (caption, audio bar, CTA button).
* **Right safe margin:** Leave right **150 px** clear in the lower half (Like / Comment / Share icons).
* **Best framing:** Place the mobile app screen recording centered inside a clean slim phone frame in the middle `1080 × 1250` safe zone, with bold `Sniglet` hook text above the phone.

### Feed Carousels & Single Posts (`1080 × 1350 px`, 4:5 Portrait — Preferred)
* Uses maximum vertical feed real estate compared to `1:1` square.
* **Outer margin:** Minimum **80 px** padding on all four sides.
* **Slide rhythm:**
  * *Slide 1 (Hook):* Big bold headline (`<= 8 words`) + visual dial/dollar focal point + `"Swipe →"` pill.
  * *Slides 2–4 (Value):* 1 single idea per slide, frosted white card + zoomed UI crop or illustration (`<= 25 words` per slide).
  * *Final Slide (CTA):* Clear summary + URL + *"Link in bio — 100% free, no login"*.

---

## 6. Design Do's & Don'ts

* **Do** keep contrast high (`#1A221A` text on frosted white `#FFFFFFE0` cards, or white text on `#1A221A` pill badges).
* **Do** use real, relatable demo numbers in screenshots (e.g., *"Next Payday"*, `$600` balance, `$150` reserve, `$45.00/day`).
* **Don't** crowd more than 3 lines of text onto a single Reel frame or Carousel slide.
* **Don't** use `Playwrite NG Modern` for tiny captions or dense paragraphs on Instagram.
* **Don't** show red-alert / stressful financial stock imagery—keep the tone light, playful, and empowering.
