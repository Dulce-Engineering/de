# Nauti-Cats: Reducing Manual Level Creation

In a fluid-dynamics engine, you can shift from *hand-crafting every flow* to *placing simple boundary shapes and emitters* that let the simulation generate emergent complexity for you.

## 1. Parametric / Rule-Based Generation + Headless Simulation

Instead of a grid-based BFS solver, generate candidate obstacle/emitter layouts constrained by simple rules (e.g., minimum channel width, no completely sealed towers) and validate them by running a fast, headless simulation check.

- **How it works:** Generate a layout (rocks, gates, emitters) → simulate `N` steps or apply simple test flows → verify that cats/particles can physically reach the destination region without getting permanently trapped in a dead corner.
- **Why it's great:** You can batch-generate verified starting layouts into a static JSON pack offline with zero runtime overhead.

## 2. Seeded Procedural Levels (Deterministic & Zero-Storage)

Instead of storing full level files, store a tiny deterministic seed (like a 32-bit integer or short string) alongside a lightweight PRNG (such as Mulberry32).

- **How it works:** Every player who loads "Level 14" runs the generator with seed `14` to place obstacles, emitters, and collectibles identically.
- **Why it's great:** Fits neatly into a local-first, zero-backend setup. Curate fun fluid setups simply by jotting down good seed numbers in an array.

## 3. Combinatorial "Channels" / Templates

Break a level down into smaller, pre-tested fluid modules (e.g., a funnel, a split river, a calm eddy behind a breakwater) and stitch them together.

- **How it works:** Manually design 10–15 interesting boundary shapes. Your level loader picks 2 to 4 modules, rotates or mirrors them, and connects them into a full stage.
- **Why it's great:** Retains the deliberate feel of a well-crafted flow puzzle while multiplying your level count dramatically.

## 4. Tiny In-Browser Level Editor

Even with procedural generation, you'll likely want a few hand-tuned "onboarding" levels to teach how currents, walls, and gates interact.

- **How it works:** Add a debug toggle that lets you paint static boundary cells (rocks/walls) or drop emitters/gates directly onto the fluid canvas, then export the layout as a JSON string or URL hash parameter (`?level=...`).
- **Bonus:** Players can use the same export link to share custom fluid contraptions with no server or login required.
