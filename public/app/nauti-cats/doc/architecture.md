# Nauti-Cats Architecture & Design Decisions

This document records the core architectural patterns and technical decisions for **Nauti-Cats** (`public/app/nauti-cats/`) so future features, sprite upgrades, and refactors remain cohesive.

---

## Directory Layout

```text
public/app/nauti-cats/
├── index.html          # Title / landing screen
├── level-play.html     # Gameplay page (<fluid-canvas>, <nc-cutscene>, <nc-btn-bar>)
├── level-edit.html     # Level editor page (<fluid-editor>, <nc-btn-bar>)
├── main.css            # Shared styles across pages & components
├── component/          # Custom Web Components (fluid-canvas, fluid-editor, nc-btn-bar, nc-cutscene)
├── lib/
│   ├── Ctx.js          # Dependency container + sole localStorage["nauti-cats"] gateway
│   ├── Music_Player.js # Looping WebM soundtrack player
│   ├── Sfx_Player.js   # Procedural Web Audio API sound effects engine
│   └── game/           # Zero-import simulation engine, levels, and game objects
├── db/
│   ├── level/          # Declarative JSON level definitions (level-1.json .. level-5.json)
│   └── story/          # Cutscene JSON frame scripts (level-1-intro.json, ...)
├── image/              # Sprites, backgrounds, SVG title logo, character portraits
├── audio/              # Looping WebM/Opus level soundtracks
├── font/               # Locally hosted WOFF2 fonts (Borel, Plus Jakarta Sans)
└── doc/                # Design docs, art-style.md, and this architecture log
```

---

## Architectural Decision Records (ADRs)

### ADR-001: Frameworkless Web Components & Dedicated Pages
- **Decision:** Build Nauti-Cats with native ES Modules, Custom Elements (`HTMLElement`), HTML5 Canvas 2D, and a single shared stylesheet (`main.css`), split into three focused pages (`index.html`, `level-play.html`, `level-edit.html`) with locally hosted WOFF2 fonts.
- **Rationale:** Runs directly in evergreen browsers with zero bundler/transpiler overhead, fast cold loads, clean separation between player and editor concerns, and full offline/local asset reliability.

---

### ADR-002: Central Dependency Container (`Ctx`) & Zero-Import Game Modules
- **Decision:**
  - All modules under `lib/game/**` contain **zero `import` statements**; they receive a shared `ctx` instance (`new Ctx()`) exposing all game object classes, level classes, `Physics`, `Level_Loader`, and `Utils`.
  - `Ctx` is the **sole module** in Nauti-Cats allowed to read or write `localStorage`, storing a single JSON object under key `"nauti-cats"` (`music_volume`, `sfx_volume`, `muted`, `current_level`, `played_cutscenes`).
- **Rationale:** Prevents circular dependencies, simplifies Node.js unit testing (`node --test test/nauti-cats/*.test.js`), keeps persistence schema validation centralized in `Ctx.Sanitize_State()`, and lets all components share consistent state.

---

### ADR-003: Declarative JSON Data (`db/`) & Direct Class Hydration (`Level_Loader`)
- **Decision:** Store level configs in `db/level/` and cutscene scripts in `db/story/`. Each object definition declares its exact JavaScript `class_name` and normalized (`0..1`) coordinates; `Level_Loader` instantiates `ctx[def.class_name]` directly without a separate type-mapping table.
- **Rationale:** Adding a new game object only requires registering it on `Ctx` and implementing `Get_Attrs()`—`Level_Loader` and `fluid-editor` automatically serialize, hydrate, and render attribute editors for it.

---

### ADR-004: Hybrid Sprite Packaging & Object-Owned Asset Loading
- **Decision:**
  1. **Separate files** for static objects and level-selected variants (e.g. `portal-face-front.png`, `portal-face-left.png`, `portal-face-right.png`, rocks, barrels, boulders).
  2. **Per-entity uniform-grid sprite sheets** for multi-direction or animated entities (e.g. `Cat` with rows = direction, columns = animation frame; `64×64`–`128×128` cells), sliced with pure index arithmetic (`col * frame_w`, `row * frame_h`) and no external JSON atlas manifest.
  3. **No game-wide mega-atlas.**
  4. **Self-managed sprite loading inside each game object:** Sprite-backed objects own their image lifecycle—following the canonical pattern in `lib/game/obj/Home.js`—rather than embedding hidden `<img id="*_img">` tags in `fluid-canvas` or `fluid-editor`:
     - `static DEFAULT_IMG_URLS = [...]` — ordered list of variant image URLs (single sprites for static objects, or per-variant sprite sheets for animated objects).
     - `static img_cache = new Map()` — shared decoded `HTMLImageElement` cache keyed by URL so level resets and multiple instances never re-fetch.
     - Instance properties `this.img_urls`, `this.variant_idx` (exposed in `Get_Attrs()` and clamped in `Set_Attr()`), and `this.img`.
     - `Get_Img_Url()` and `Load_Img(canvas)` — lazily loads/caches the active URL and triggers a single paused-canvas redraw (`canvas.Render_Objs(0)`) on async image `load`.
     - Safe Node.js fallback (`typeof Image === "function"`) so unit tests run cleanly without a browser DOM.
- **Rationale:**
  - HTML5 Canvas 2D has negligible overhead switching between cached `HTMLImageElement`s compared to WebGL texture atlases.
  - Under HTTP/2 (Firebase Hosting), separate files multiplex efficiently while avoiding downloading assets unused by the active level.
  - Per-entity uniform sprite sheets guarantee atomic loading across directions/frames (no mid-flight pop-in) without introducing a texture-packer build step.
  - Keeping image loading inside each game object decouples `fluid-canvas`, `fluid-editor`, and level classes from asset details and makes variant selection first-class in the editor and level JSONs.
- **Migration Note:** Both `Home` (3 static portal variants) and `Cat` (9-row WebP directional sheet with 16-direction runtime `ctx.scale(-1, 1)` mirroring) now follow this self-managed pattern with zero hidden `<img>` elements in `fluid-canvas` or `fluid-editor`. Future sprite-backed obstacles (`Rock`, `Barrel`, `Boulder`, `Cannon`) should adopt the same `DEFAULT_IMG_URLS` + `variant_idx` + `img_cache` contract.

---

### ADR-005: Unified Fluid & Rigid-Body Engine (`Physics.js`)
- **Decision:** Consolidate Navier-Stokes fluid grid simulation (`Fluid_MM2`) and rigid-body physics (hydrodynamic drag, two-way wake momentum coupling, circle/box obstacle collision, breakaway thresholds) inside `lib/game/Physics.js`.
- **Rationale:** Keeps physics logic decoupled from DOM/Canvas presentation in `fluid-canvas` and `fluid-editor`, enabling deterministic Node.js unit testing of every solver step.

---

### ADR-006: Zero-Dependency Audio (`Music_Player` + `Sfx_Player`)
- **Decision:** Use looping Opus `.webm` audio files in `audio/` for per-level background music (`Music_Player`) and procedural Web Audio API sound synthesis with per-sound cooldowns for gameplay/UI sound effects (`Sfx_Player`), both syncing mute and volume through `Ctx`.
- **Rationale:** Keeps audio footprint tiny (~360–415 KB per looping soundtrack, 0 KB for SFX), avoids external audio libraries, and shares one unified Settings dialog in `<nc-btn-bar>`.

---

### ADR-007: Full-Stage Cutscene System (`<nc-cutscene>`)
- **Decision:** Render story cutscenes as a full `#center_area` overlay (`<nc-cutscene>`) using `<de-text-typewriter>` from `public/component/DeTextAnims/`, preloading and decoding all frame portraits in parallel before Frame 0, matching the `#FEFDF9` portrait backdrop from `art-style.md` with a vertical transparent-to-black gradient behind the bottom dialog bar while keeping `<nc-btn-bar>` unobstructed below.
- **Rationale:** Eliminates stale-portrait flash on slower networks, ensures consistent storybook presentation across desktop and mobile viewports, and keeps global navigation (`Continue`, `Settings`, `Ko-fi`) reachable at all times.
