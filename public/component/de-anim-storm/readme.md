# DeAnimStorm (`<de-anim-storm>`)

Click-through canvas overlay Web Component that plays a dramatic storm over a page or positioned container, complete with rolling illuminated storm clouds, surging wind gusts and air ribbons, multi-depth driving rain with splashes, forked lightning bolts with sheet flashes, and optional procedural Web Audio rain, howling wind, and rolling thunder.

## Usage

```html
<link rel="stylesheet" href="/component/de-anim-storm/style.css">
<script type="module" src="/component/de-anim-storm/index.js"></script>

<de-anim-storm id="storm_elem" duration="8000" intensity="vicious" sound></de-anim-storm>

<script type="module">
  // Unleash a vicious storm overlay
  await storm_elem.Start();
</script>
```

## Attributes

| Attribute | Default | Description |
| --- | --- | --- |
| `duration` | `8000` | Active storm duration in milliseconds (`0` runs continuously until `Stop()` or `Fade_Out()`). |
| `intensity` | `"vicious"` | Storm preset (`"light"`, `"medium"`, `"heavy"`, `"vicious"`, or positive numeric multiplier in `[0.25, 2.5]`). |
| `wind` | `0.78` | Base wind direction and strength in `[-1, 1]` (positive blows right, negative blows left). |
| `darkness` | `0.42` | Storm sky darkness veil opacity in `[0, 0.85]`. |
| `lightning-interval` | *(preset)* | Explicit average interval in milliseconds between lightning strikes (minimum `400`). |
| `sound` | *(absent)* | Presence enables built-in Web Audio rain, howling wind, and rolling thunder synthesis. |
| `sound-volume` | `0.45` | Audio volume in `[0, 1]`. |
| `auto-start` | *(absent)* | Presence (not `"false"`) starts the storm automatically when connected to the DOM. |
| `contained` | *(absent)* | Presence uses `position: absolute` to overlay its positioned parent instead of `position: fixed` over the viewport. |

## Properties & Methods

- `elem.active` — `true` while the storm overlay is animating (including fade-in/fade-out).
- `elem.storming` — `true` while actively raging (before fade-out starts).
- `elem.duration` — Gets/sets active storm duration in milliseconds (`0` = continuous).
- `elem.intensity` — Gets/sets intensity preset or numeric multiplier (updates live when running).
- `elem.wind` — Gets/sets base wind strength/direction in `[-1, 1]`.
- `elem.darkness` — Gets/sets sky veil opacity in `[0, 0.85]`.
- `elem.sound` — Gets/sets whether audio synthesis is enabled (updates live when running).
- `elem.volume` — Gets/sets audio volume in `[0, 1]`.
- `elem.sound_fn` — Optional custom sound callback `(type, detail) => void` (`"rain_start"`, `"rain_stop"`, `"gust"`, `"thunder"`).
- `elem.Start(opts?)` — Starts a storm (`{ duration, intensity, wind, initial_strike }`); returns a `Promise<boolean>` resolving to `true` on natural completion or `false` if stopped early.
- `elem.Fade_Out()` — Smoothly rolls the storm out while fading rain, clouds, wind, and audio to clear.
- `elem.Stop()` — Immediately halts animation and audio, clears the canvas, hides the overlay, and fires `stop`.
- `elem.Strike(opts?)` — Triggers a forked lightning bolt + sheet flash + delayed thunder (`{ x, intensity, branches, thunder_delay_ms }`).
- `elem.Gust(strength?)` — Triggers an immediate violent wind gust surge (`strength` in `[0.2, 1.5]`).
- `elem.Clear()` — Empties all storm elements and clears the canvas.
- `elem.Resize()` — Re-syncs internal canvas dimensions with host size and `devicePixelRatio`.

## Events

- `start` — Fired when `Start()` begins (`detail: { duration, intensity, wind }`).
- `lightning` — Fired on each lightning bolt strike (`detail: { x, branches, intensity }`).
- `thunder` — Fired when a thunderclap triggers (`detail: { delay_ms, intensity }`).
- `gust` — Fired on each wind gust surge (`detail: { strength }`).
- `complete` — Fired when a timed or faded storm completes naturally (`detail: { strikes }`).
- `stop` — Fired when halted early via `Stop()` (`detail: { strikes }`).

## CSS Custom Properties

- `--de-storm-z-index` (default `1000`) — Stacking order of the storm overlay.
