# DeAnimFireworks (`<de-anim-fireworks>`)

Transparent, click-through canvas overlay Web Component that renders celebratory multi-style fireworks (`chrysanthemum`, `ring`, `willow`, `starburst`, and `peony`) over a page or positioned container.

## Usage

```html
<link rel="stylesheet" href="/component/de-anim-fireworks/style.css">
<script type="module" src="/component/de-anim-fireworks/index.js"></script>

<de-anim-fireworks id="fireworks_elem" duration="5000" intensity="high"></de-anim-fireworks>

<script type="module">
  // Trigger a celebratory show when a level or task completes
  await fireworks_elem.Start();
</script>
```

## Attributes

| Attribute | Default | Description |
| --- | --- | --- |
| `duration` | `5000` | Launch duration in milliseconds (`0` runs continuously until `Stop()` or `Fade_Out()`). |
| `intensity` | `"medium"` | Launch rate & burst richness preset (`"low"`, `"medium"`, `"high"`, or a positive multiplier in `[0.25, 3]`). |
| `launch-interval` | *(preset)* | Explicit interval in milliseconds between automatic rocket launches (minimum `80`). |
| `max-particles` | `450` | Maximum simultaneously active spark particles (minimum `20`). |
| `colors` | *(festive palette)* | Comma-separated CSS colors used for bursts (e.g. `"#ff3b5c,#ffb703,#00b4d8"`). |
| `sound` | *(absent)* | Presence enables subtle built-in Web Audio launch whoosh and burst pop effects. |
| `sound-volume` | `0.3` | Audio volume in `[0, 1]`. |
| `auto-start` | *(absent)* | Presence (when not `"false"`) starts the fireworks automatically when connected to the DOM. |
| `contained` | *(absent)* | Presence uses `position: absolute` to overlay its positioned parent instead of `position: fixed` over the viewport. |

## Properties & Methods

- `elem.active` — `true` while rockets are launching or sparks are still animating.
- `elem.launching` — `true` while automatic launches are still active.
- `elem.duration` — Gets/sets launch duration in milliseconds (`0` = continuous).
- `elem.intensity` — Gets/sets intensity preset or numeric multiplier.
- `elem.sound` — Gets/sets whether audio effects are enabled.
- `elem.volume` — Gets/sets audio volume in `[0, 1]`.
- `elem.colors` — Gets/sets the active array of burst CSS colors.
- `elem.sound_fn` — Optional custom sound handler `(type, detail) => void` overriding built-in Web Audio synthesis.
- `elem.Start(opts?)` — Starts a fireworks show (optional `{ duration, intensity, salvo }`); returns a `Promise<boolean>` resolving to `true` on natural completion or `false` if stopped early.
- `elem.Fade_Out()` — Stops launching new rockets while letting active rockets and particles finish fading out.
- `elem.Stop()` — Immediately stops the animation, clears the canvas, hides the overlay, and fires `stop`.
- `elem.Launch(opts?)` — Launches a single rocket (`{ x, y, target_x, target_y, color, style }`).
- `elem.Burst(x?, y?, opts?)` — Immediately detonates a burst at `(x, y)` (`{ color, style, particle_count }`).
- `elem.Clear()` — Clears all active rockets, particles, flashes, and the canvas.
- `elem.Resize()` — Re-syncs internal canvas resolution with element size and `devicePixelRatio`.

## Events

- `start` — Fired when `Start()` begins (`detail: { duration, intensity }`).
- `burst` — Fired on each firework detonation (`detail: { x, y, color, style, count }`).
- `complete` — Fired when a timed show finishes naturally (`detail: { bursts }`).
- `stop` — Fired when halted early via `Stop()` (`detail: { bursts }`).

## CSS Custom Properties

- `--de-fireworks-z-index` (default `1000`) — Stacking order of the fireworks overlay.
