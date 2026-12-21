# Nauti-Cats: Alternate Puzzle Goals

Because your game uses continuous fluid physics, you can reuse the **exact same level layout** for multiple challenges by swapping the win condition.

## 1. Gather & Funnel

- **Fish / Treats First:** Cats must intercept drifting treats (or funnel them into the tower) before the goal unlocks.
- **Kitten Herd:** Guide multiple smaller kittens into the same calm cove or tower simultaneously.
- **No Cat Left Behind:** Every cat on the board must reach *any* tower (or shelter zone) without being swept off-screen.

## 2. Flow & Manipulation

- **Fill / Activate a Beacon:** Direct enough fluid pressure or floating barrels into a target basin/buoy to trigger it.
- **Clear the Debris:** Push or flush all floating flotsam/barrels out of a harbor area (or off the edge of the map).
- **Keep the Channel Open:** Prevent floating debris from clogging the entrance to the tower.

## 3. Avoidance & Precision

- **Calm Waters / No Hazards:** Reach the tower without entering a whirlpool, hitting sharp rocks, or exceeding a collision-force limit.
- **Stealth / Timing:** Pass through rotating jets, pulsing tides, or sweeping lighthouse cones.

## 4. Optimization & Constraints (Easy Replayability)

- **Time / Par Limit:** Reach the tower within `N` seconds.
- **Minimal Intervention:** Solve the level using only `N` fluid puffs/swipes/inputs.

## Design Tip: Composable Goal Rules

Treat a goal as a simple, decoupled rule object:

```javascript
goal: { type: 'collect_items', count: 3, drifting: true }
goal: { type: 'flush_debris', targetZone: 'edge' }
goal: { type: 'reach_tower', maxInputs: 5 }
```

This lets you run a single existing fluid map through 2–3 different rule sets—instantly multiplying your level count while keeping core mechanics fresh.
