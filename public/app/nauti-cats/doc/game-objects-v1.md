# Nauti-Cats: Starter Game Objects for v1 (Fluid-Native)

With a fluid solver already running under the hood, you only need **5 to 6 simple physical objects** to create deep, emergent puzzles.

## 1. Static Obstacles (Rocks / Breakwaters / Buoys)

- **In the fluid engine:** Solid boundary cells (zero-velocity / no-slip conditions) on your fluid grid.
- **Gameplay role:** Deflect currents, create eddies, and form calm "shadow" pockets where cats can shelter from strong flow.
- **Code complexity:** Minimal (mark cells as solid in the existing fluid solver).

## 2. Floating / Pushable Bodies (Barrels / Flotsam / Rafts)

- **In the fluid engine:** Rigid bodies that drift with the fluid velocity field and collide with cats/walls (optionally displacing fluid).
- **Gameplay role:** Jam narrow channels to dam up flow, act as moving bumpers, or be nudged into place to redirect a cat.
- **Code complexity:** Low to medium (sample local fluid velocity at the object's position and apply drag/collision).

## 3. Sluice Gates & Triggers (Valves / Buoyancy Switches)

- **In the fluid engine:** A physical button, collision trigger, or flow/water-height sensor that toggles a solid barrier elsewhere on the map.
- **Gameplay role:** Probably the strongest puzzle mechanic in a fluid game—opening or closing a single gate completely rewrites the velocity field across the entire map.
- **Code complexity:** Low to medium (toggle boundary flags on the linked gate's cells when triggered).

## 4. Force Emitters (Jets / Whirlpools / Sinks / Fans)

- **In the fluid engine:** Point or line sources that continuously inject velocity vectors (push, pull, or swirl) directly into specific cells of your fluid grid.
- **Gameplay role:** Replaces traditional "slippery/conveyor tiles" with zero extra movement logic—creates rapids, cross-currents, and vortex traps.
- **Code complexity:** Minimal (feeds directly into the velocity step of your existing fluid solver).

## 5. Fragile / One-Way Barriers (Weirs / Breakable Timber)

- **In the fluid engine:**
  - *One-way:* A directional nozzle or flap that lets fluid/cats pass downstream while blocking reverse flow.
  - *Fragile:* Barriers that erode or break after absorbing enough impulse from fluid pressure or a cat colliding with them.
- **Gameplay role:** Adds timing, momentum, and commitment—once a timber dam breaks, the flow permanently changes.
- **Code complexity:** Low (health/impulse counter on boundary segments).

## 6. Collectibles (Fish / Yarn / Flotsam)

- **In the fluid engine:** Radius-based pickups that can either stay anchored (buoys/treats) or **bob and drift** in the current.
- **Gameplay role:** Forces players to intercept moving items or funnel both the cat and the treats into the same calm eddy.
- **Code complexity:** Minimal (distance check against cat radius; optional velocity sampling if drifting).

## Recommended v1 Progression

1. **Cats + Towers + Static Rocks** (teach how currents bend around boundaries)
2. **+ Force Emitters / Whirlpools** (teach riding and dodging strong currents)
3. **+ Collectibles (Fish/Treats)** (teach optional/required routing)
4. **+ Sluice Gates & Triggers** (teach reshaping the flow mid-level)
5. **+ Floating Barrels / Flotsam** (combine physical deflection + fluid flow)
6. **+ Fragile Dams / One-Way Weirs** (combine momentum and timing)
