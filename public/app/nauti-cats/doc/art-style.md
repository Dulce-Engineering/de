# Nauti-Cats Art Style Guide

This document formally defines the visual direction, color palette, character proportions, rendering rules, and asset specifications for **Nauti-Cats**, anchored to the canonical title illustration (`../image/title.webp`) and cutscene cast (`../image/character/`).

---

## 1. Core Visual Identity

- **Style Name:** Storybook *Ligne-Claire* × *Kawaii* Chibi Watercolor
- **Visual Influences:** European picture-book / Franco-Belgian *ligne claire* (crisp, readable ink contours and inviting architectural clarity) fused with Japanese *chibi / kawaii* character design and sunlit, Ghibli-adjacent pastel watercolor environments.
- **Emotional Tone:** Whimsical, sunlit, playful, and charming. Even dramatic themes—villains, military commanders, covert operatives, or ancient deities—are filtered through warm, rounded storybook caricature rather than grit or realism.
- **Canonical Reference Assets:**
  - World & environment benchmark: `image/title.webp`
  - Base character template: `image/character/nauti-cat.jpg`
  - Cast portraits: `image/character/small/*.jpg`
  - Title emblem: `image/title-logo.svg`

---

## 2. Linework

- **Ink Color:** Warm dark espresso / sepia brown (`#3B261D` to `#4A3327`). Avoid pure `#000000` outlines so artwork retains a warm storybook print feel.
- **Line Weight Hierarchy:**
  - **Primary silhouettes:** Clean, consistent medium monoline contours separating characters, props, and structures cleanly from the background.
  - **Interior details:** Slightly finer lines for brickwork, wood grain, roof shingles, foliage clusters, uniform seams, and whiskers.
- **Character of Line:** Gently hand-inked and organic—never stiff geometric vector strokes, never loose sketchy cross-hatching, and never heavy comic-book black shadow fills.

---

## 3. Color Palette

High-key, sunlit pastel-warm colors with soft saturation and gentle value contrast. Avoid neon hues, muddy darks, and harsh high-contrast shadows.

### Environment & Architecture
| Role | Description | Anchor Hexes |
| :--- | :--- | :--- |
| **Portrait Paper Ground** | Seamless warm off-white backdrop used behind standalone characters and in `<nc-cutscene>` | `#FEFDF9` |
| **Sky Gradient** | Soft lavender-periwinkle zenith fading through pale mint to warm buttercream horizon | `#BFAFD9`, `#CDEBE3`, `#FAF0CF` |
| **Clouds** | Cream-white flat-bottomed clouds with soft periwinkle underside tint | `#FFFFFF`, `#DCE4F0` |
| **Water** | Luminous turquoise / seafoam aqua with cel-layered ripples and crisp white splash arcs | `#69CFD1`, `#9EE6E4`, `#FFFFFF` |
| **Masonry & Castle Walls** | Warm sandstone ivory and soft cream shadow tones | `#F4E6D2`, `#E2CDB6` |
| **Roofs & Accents** | Terracotta-coral shingles, honey-gold trim, warm walnut wood | `#D9634E`, `#E8B54A`, `#8D5B42` |
| **Foliage & Flora** | Sunlit olive-lime tops stepping into sage and forest green, dotted with coral/butter-yellow wildflowers | `#A9C95A`, `#72A25E`, `#4C7549`, `#EB7A8A` |

### Characters
| Role | Description | Anchor Hexes |
| :--- | :--- | :--- |
| **Fur & Base Coats** | Ginger tabby, silver tabby, tuxedo charcoal, chestnut brown, warm cream | `#E48942`, `#9EA4AA`, `#3E3D3F`, `#FFFDF8` |
| **Cheeks & Inner Ears** | Soft coral-pink oval blush and warm pastel ear interiors | `#F2A7A7`, `#F7C6BE` |

### Title Emblem & UI Chrome
| Role | Description | Anchor Hexes |
| :--- | :--- | :--- |
| **Title Logo Gradient** | Sunset gold fading into warm amber and terracotta-crimson with sepia/navy 3D extrusion | `#FFF4BF`, `#F7BE42`, `#E47C32`, `#CE4935`, `#96251F` |
| **UI Framing & Dialogs** | Deep nautical slate panels, steel-blue borders, crisp sky-blue highlights | `#14212E`, `#869BB7`, `#6BB5E8`, `#E6EEF5` |
| **Cutscene Stage** | `#FEFDF9` image stage transitioning via a vertical transparent-to-black (`#000000`) gradient behind bottom dialog text | `#FEFDF9` → `#000000` |

---

## 4. Shading & Lighting

- **Technique:** Flat local color fields enhanced with **2-step cel shading** and subtle, soft watercolor/gouache gradients (especially on skies, rounded roofs, foliage volumes, and clouds).
- **Light Source:** Diffused warm daylight from the upper-left.
- **Shadows:** Low-contrast warm taupe (`#CBB9A8`) or soft cool periwinkle-teal (`#7EBBC2`) rather than black. Standalone portraits rest on a small, soft elliptical warm-beige ground shadow directly beneath the feet.
- **Surface Finish:** Matte storybook ink-and-paper feel. No 3D plastic/PBR specular highlights, no airbrushed chrome, no photorealistic surface noise, and no painterly oil impasto.

---

## 5. Character Design & Proportions

See `story.md` for narrative bios of the cast. All characters (cats, dogs, dragons, and minor NPCs) adhere to shared proportions so they look native to the same world:

- **Proportions:** **2 to 2.5-head chibi** build—large rounded head, compact bean-shaped torso, short stubby arms/legs with rounded paws, and a simple expressive tail.
- **Facial Grammar:**
  - Glossy dark-brown rounded eyes with a tiny white highlight dot (adjusted in expression/lashes/brows to convey personality, age, or villainy).
  - Tiny triangular nose and minimalist `w` / `:3` or expressive open mouth.
  - Soft oval pastel blush spots on the cheeks and 2–3 short crisp whiskers per side.
- **Costumes & Props:** Simplified, iconic silhouettes with bold readable shapes (beret, peaked cap, pipe, sunglasses, qipao, fedora, jade tablet, pink villain bow). Avoid cluttered micro-detail that muddies at small sizes.
- **Framing (Portraits):** Straight-on or gentle 3/4 full-body standing pose centered vertically on `#FEFDF9` with comfortable breathing room around ears, hats, and tails so no part is clipped.

---

## 6. Environments, Props & Gameplay Assets

- **Background Scenes (`index.html`, illustrations):** Slightly elevated storybook diorama / bird's-eye perspective with inviting foreground framing (foliage, blossoms, curved stone walls), lively mid-ground action, and soft layered hills/clouds for depth.
- **In-Game Sprites & Obstacles (`fluid-canvas`, `fluid-editor`):**
  - Clear silhouette readability against luminous turquoise/blue fluid currents.
  - Consistent warm dark-brown outline and simplified 2-step cel shading so gameplay objects (`Cat`, `Home`, `Cannon`, `Rock`, `Wall`, `Barrel`, `Boulder`, `Jet`) harmonize with the title and cutscene artwork.

---

## 7. Typography & Title Treatment

- **Display & Headings:** `Borel` (locally hosted in `font/`) — warm, handwritten storybook charm used for level titles, speaker names, modal headers, and action buttons.
- **Body & UI Readouts:** `Plus Jakarta Sans` (locally hosted in `font/`) — clean, friendly geometric sans-serif used for cutscene dialogue, level descriptions, editor controls, and scores.
- **Title Emblem (`image/title-logo.svg`):** `Borel` letterforms styled with stepped adventure sizing, upward hero slant, sunset-gold-to-terracotta gradient fill, sepia/navy 3D extrusion, golden sparkle glints, and a foreground whip-wave swash.

---

## 8. Asset Production & File Standards

| Asset Type | Location | Format & Target Spec |
| :--- | :--- | :--- |
| **Title / Full-bleed Backgrounds** | `image/` | `.webp` (cropped cleanly, no border margins; e.g. `1400×1400`) |
| **Vector Logos & Emblems** | `image/` | `.svg` with embedded fonts where required (`title-logo.svg`) |
| **Static Game Sprites & Variants** | `image/` | Separate 32-bit transparent RGBA `.png` per static object or level-chosen variant (e.g. `portal-face-front.png`, `portal-face-left.png`, `portal-face-right.png` at `152×168`), de-matted with zero white halo |
| **Animated / Directional Entity Sheets** | `image/` | Per-entity uniform-grid transparent RGBA `.png` (rows = direction, columns = animation frame; `64×64` to `128×128` per cell for crisp retina outlines, no external atlas JSON) |
| **Character Masters** | `image/character/` | Portrait 3:4 high-res master (`864×1152` JPEG on `#FEFDF9`) |
| **Runtime Cutscene Portraits** | `image/character/small/` | `360×480` JPEG (quality ~`0.82`, ~`14–25 KB` each) on `#FEFDF9` so `<nc-cutscene>` preloads fast and blends seamlessly with `--nc-cutscene-image-bg` |

### Sprite Packaging & Loading Policy
Nauti-Cats uses a **hybrid sprite strategy** (see `architecture.md` — **ADR-004** for full rationale):

- **Separate files** for static objects and level-selected variants (`Home` portals, rocks, barrels, boulders, walls): only variants used by the active level are fetched, and individual assets can be swapped or regenerated without repacking an atlas.
- **Per-entity uniform-grid sprite sheets** for multi-direction or animated entities (`Cat`, future animated props): all directions/frames of an entity load atomically (preventing mid-motion flicker) and slice with simple `col * frame_w` / `row * frame_h` math—no build step or coordinate manifest required.
- **No game-wide mega-atlas:** HTML5 Canvas 2D and HTTP/2 hosting gain nothing from packing unrelated game objects into a single texture sheet, while adding unnecessary build-tooling friction.
- **Object-owned loading:** Every sprite-backed game object manages its own `DEFAULT_IMG_URLS`, `img_urls`, `variant_idx`, static `img_cache`, and `Load_Img(canvas)` (following `lib/game/obj/Home.js`) rather than passing DOM `<img>` handles through `fluid-canvas` or `fluid-editor`.

---

## 9. Guardrails (Do / Don't)

### Do
- Keep outlines warm dark brown (`#3B261D`) with crisp, even silhouettes.
- Match standalone character backgrounds to `#FEFDF9` so portraits blend invisibly into `<nc-cutscene>`.
- Favor plump, rounded shapes, friendly expressions, and high-key sunlit colors.
- Design costumes and props to remain immediately recognizable at mobile sizes (`360px` width).

### Don't
- Do **not** use 3D CGI/plastic rendering, metallic PBR gloss, or photorealistic textures.
- Do **not** use pure `#000000` ink outlines, harsh black drop shadows, or heavy comic cross-hatching.
- Do **not** use realistic human/feline anatomy or sharp, angular anime proportions.
- Do **not** use neon, oversaturated, or grim/desaturated palettes.

---

## 10. Reusable Generation Prompt Templates

### Character Portrait Template
> Cozy hand-inked storybook character illustration in the Nauti-Cats art style: clean monoline warm dark-brown ink outlines (`#3B261D`), soft pastel watercolor and 2-step cel shading, matte picture-book gouache finish. Full-body frontal standing view of **[CHARACTER DESCRIPTION]**, cute 2-head kawaii chibi proportions with a large rounded head, compact body, stubby paws, glossy dark-brown eyes with tiny white highlight, soft coral-pink cheek blush, and simplified iconic costume details. Centered on a completely flat solid warm off-white `#FEFDF9` background with only a small soft warm-beige oval shadow under the feet. No frame, no border, no text, no pure black lines, no 3D rendering, no photorealism.

### Environment / Scene Template
> Cozy hand-inked storybook illustration in the Nauti-Cats art style matching `title.webp`: Franco-Belgian *ligne-claire* architectural clarity blended with soft pastel watercolor washes and 2-step cel shading. Warm dark-brown monoline ink outlines (`#3B261D`), sunlit matte gouache finish, palette of sandstone ivory, terracotta coral, luminous turquoise water with crisp white cel ripples, olive-lime foliage, and lavender-to-buttercream sky. Slightly elevated storybook diorama perspective of **[SCENE DESCRIPTION]**. Warm diffused sunlight from the upper-left, whimsical lighthearted mood. No pure black lines, no 3D plastic shading, no photorealism, no heavy cross-hatching.

### Game Prop / Sprite Template
> Clean 2D game sprite in the Nauti-Cats storybook *ligne-claire* chibi style: crisp uniform warm dark-brown ink outline (`#3B261D`), bright pastel-warm palette, simple 2-step cel shading with matte watercolor finish, bold readable silhouette of **[PROP / OBJECT DESCRIPTION]**. Designed to read clearly against luminous turquoise water at small sizes. No 3D glossy rendering, no photorealism, no noisy texture.
