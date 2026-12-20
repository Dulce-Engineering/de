# Games Featuring Fluid Dynamics as a Core Mechanic

While most video games treat water as a cosmetic shader or static hazard, a select group of games and sandboxes build their **core gameplay loop** directly on real-time fluid simulation. Below is a reference list organized by simulation method, followed by mechanics applicable to **Nauti-Cats** (`Fluid_MM2`).

---

## 1. Eulerian / Navier-Stokes Grid (Closest to Nauti-Cats)

| Game | Simulation Type | Core Fluid Gameplay | Links |
|---|---|---|---|
| **Plasma Pong** | 2D Navier-Stokes grid | Pong played over a live fluid field. Players inject plasma streams, create suction vacuums, and trigger shockwaves so currents and vortices curve, stall, or sling the ball. | [Wikipedia](https://en.wikipedia.org/wiki/Plasma_Pong) *(classic 2007 freeware)* |
| **Creeper World** (Series) | Grid-based fluid flow | RTS / tower defense where the enemy is a flowing liquid ("Creeper") obeying pressure and elevation. Players build energy networks, shields, and terrain barriers to hold back or redirect advancing tides. | [Official Site](https://knucklecracker.com/) · [Creeper World 4 (Steam)](https://store.steampowered.com/app/848480/Creeper_World_4/) · [Franchise (Steam)](https://store.steampowered.com/search/?developer=Knuckle%20Cracker) |
| **From Dust** | Shallow-water & erosion grid | God game where water and lava carve soil, extinguish into solid rock, fill basins, and sweep away villages. Players sculpt channels, dams, and levees in real time to protect tribes. | [Steam](https://store.steampowered.com/app/33460/From_Dust/) |
| **Timberborn** | 3D volumetric river flow | Beaver colony builder where water has volume, flow rate, evaporation, and toxic "badtides." Dams, floodgates, aqueducts, and waterwheels rely on actual flow and spillover physics. | [Official Site](https://timberborn.com/) · [Steam](https://store.steampowered.com/app/1062090/Timberborn/) |

---

## 2. Particle Fluid (SPH / Free-Surface Liquids)

| Game | Simulation Type | Core Fluid Gameplay | Links |
|---|---|---|---|
| **PixelJunk Shooter** | Smoothed Particle Hydrodynamics (SPH) | Twin-stick cave explorer with interacting water, magma, ice, and magnetic oil. Flooding lava with water creates solid rock bridges or steam; routing fluids is the main puzzle tool. | [Steam](https://store.steampowered.com/app/255870/PixelJunk_Shooter/) |
| **Vessel** | Custom liquid simulation | Puzzle-platformer built around "Fluros"—creatures made entirely of simulated liquids (water, lava, glowing goo). Viscosity, pressure, pipes, and fluid mixing drive every puzzle. | [Steam](https://store.steampowered.com/app/108500/Vessel/) |
| **Where's My Water?** | 2D particle fluid | Excavation puzzler where swiping tunnels through dirt routes clean water, steam, and toxic ooze past hazards and chemical reactions to reach a goal. | [Google Play](https://play.google.com/store/apps/details?id=com.disney.WMW&hl=en_US) · [Apple App Store](https://apps.apple.com/us/app/wheres-my-water/id447823637) |
| **Puddle** | 2D free-surface fluid | Tilt-based puzzle-platformer guiding sloshing liquids (water, oil, nitroglycerin, lava) with distinct viscosities, momentum, and volatility past hazards. | [Steam](https://store.steampowered.com/app/222140/Puddle/) |
| **Algodoo** | SPH & rigid-body sandbox | Interactive 2D physics sandbox with full SPH liquid buoyancy, pressure, and surface tension for building contraptions and fluid puzzles. | [Official Site](https://www.algodoo.com/) |
| **OE-Cake** | SPH / multi-material sandbox | Classic particle fluid & material sandbox supporting liquids, gases, melting solids, and elastic bodies. | [OE-Cake Wiki](https://oecake.fandom.com/) · [r/oeCake](https://www.reddit.com/r/oeCake/) |

---

## 3. Cellular Automata & Volumetric Hybrid Fluid Games

| Game | Simulation Type | Core Fluid Gameplay | Links |
|---|---|---|---|
| **Noita** | Falling-sand cellular automata | Every pixel is simulated as a material (water, oil, acid, blood, steam, smoke) with buoyancy, flow, and chemical/thermal reactions driving combat and exploration. | [Steam](https://store.steampowered.com/app/881100/Noita/) |
| **Oxygen Not Included** | Tile-based gas/liquid & thermodynamics | Colony sim featuring gas density stratification (hydrogen rises, CO₂ sinks), liquid pressure, plumbing, and phase changes (boiling/freezing). | [Steam](https://store.steampowered.com/app/457140/Oxygen_Not_Included/) |
| **Barotrauma** | Room-based volumetric flooding | Co-op submarine sim where hull breaches flood compartments based on external pressure, shifting buoyancy and center of mass while crew operate pumps and ballast tanks. | [Steam](https://store.steampowered.com/app/602960/Barotrauma/) |
| **Claybook** | GPU volumetric SDF fluid/clay | Physics puzzler where terrain and characters melt, deform, and flow continuously as liquid or solid clay. | [Steam](https://store.steampowered.com/app/661920/Claybook/) |
| **The Powder Toy** | Cellular automata + air velocity/pressure grid | Open-source 2D physics sandbox combining falling-sand elements with a real-time air pressure and velocity field. | [Official Site](https://powdertoy.co.uk/) |

---

## 4. Riding & Steering Currents (Closest to Nauti-Cats' Gameplay)

Most fluid-dynamics games focus on pouring, channeling, or damming liquid as a material. Far fewer let floating entities or players **ride a velocity field**—making Nauti-Cats' core mechanic (stirring a live 2D fluid field to shepherd floating cats) notably rare.

### Directly Stirring Currents to Move Objects
| Game | Fluid Interaction | Links |
|---|---|---|
| **Plasma Pong** | Closest direct match to Nauti-Cats: the ball rides a live 2D Navier-Stokes velocity field that players stir with plasma jets, shockwaves, and suction vacuums. | [Wikipedia](https://en.wikipedia.org/wiki/Plasma_Pong) |
| **Duck Drip** | Casual pond puzzler where tapping spawns ripples/currents to push a floating rubber duck past obstacles and rescue ducklings. | *(Mobile / casual web puzzler)* |
| **Vessel** | Primarily flow-routing, though pressurized jets and currents physically carry floating objects and liquid Fluros across chambers. | [Steam](https://store.steampowered.com/app/108500/Vessel/) |

### Riding & Navigating Existing Water Currents
| Game | Fluid Interaction | Links |
|---|---|---|
| **The Flame in the Flood** | Survival roguelike built around piloting a raft down a rushing, procedurally generated river where rapids, eddies, and forks pull you downstream while you fight the flow to dock or dodge debris. | [Steam](https://store.steampowered.com/app/318600/The_Flame_in_the_Flood/) |
| **Kayak VR: Mirage** | Whitewater and ocean kayaking where simulated river currents accelerate, drag, and spin your kayak around bends and rocks. | [Steam](https://store.steampowered.com/app/1683340/Kayak_VR_Mirage/) |
| **Breakwaters** | Real-time procedural ocean simulation where waves, tides, and player-displaced currents push boats and swimmers. | [Steam](https://store.steampowered.com/app/1203180/Breakwaters_Crystal_Tides/) |
| **ABZÛ** | Underwater exploration where you catch and ride high-speed ocean jet streams alongside schools of fish (scripted flow paths rather than full CFD, but a strong reference for current-riding feel). | [Steam](https://store.steampowered.com/app/384190/ABZU/) |
| **Isles of Sea and Sky** | Top-down nautical Sokoban-style puzzler where ocean currents carry floating blocks and the player across water tiles. | [Steam](https://store.steampowered.com/app/1233070/Isles_of_Sea_and_Sky/) |
| **Determinant** | Indie prototype/devlog featuring a GPU 2D river simulation where floating logs and debris both ride currents and physically obstruct/deflect water flow. | *(Indie devlog prototype)* |

---

## Mechanics Applicable to Nauti-Cats (`Fluid_MM2`)

Because `Fluid_MM2` already provides a continuous MAC-grid velocity field (`u`, `v`) and a per-cell solid obstacle mask (`s`), several mechanics from these titles translate cleanly into new levels:

- **Static & moving obstacles** (*From Dust* / *Timberborn*): Rocks, reefs, narrow straits, or rotating paddle-wheels that split currents and force players to bend eddies around terrain.
- **Persistent emitters & drains** (*Plasma Pong*): River inflow on one edge and outflow on the opposite edge, geysers, or whirlpools that push cats unless countered.
- **Hazards vs. safe zones** (*PixelJunk Shooter* / *Puddle*): Whirlpools or jagged rocks that cats must be steered *around* using counter-currents rather than pushed straight through.
- **Push vs. pull gestures** (*Plasma Pong*): Dragging pushes water forward, while a secondary gesture (e.g., right-click or long-press) creates a gentle suction vortex to gather scattered cats.
