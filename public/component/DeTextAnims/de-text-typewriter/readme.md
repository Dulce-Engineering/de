# DeTextTypewriter (`<de-text-typewriter>`)

Multi-line typewriter text animation Web Component with configurable reveal speed and an optional Web Audio mechanical key-click sound effect.

## Usage

```html
<link rel="stylesheet" href="/component/DeTextAnims/de-text-typewriter/style.css">
<script type="module" src="/component/DeTextAnims/de-text-typewriter/index.js"></script>

<de-text-typewriter id="intro" speed="40" sound sound-volume="0.4">
  Attention, Nauti-Cats! The northward migration begins at dawn!
</de-text-typewriter>
```

## Attributes

| Attribute | Default | Description |
| --- | --- | --- |
| `speed` | `45` | Reveal delay in milliseconds per character (minimum `1`). |
| `sound` | *(absent)* | Presence enables the built-in Web Audio key-click sound on non-whitespace characters. |
| `sound-volume` | `0.35` | Key-click sound volume in `[0, 1]`. |
| `cursor` | *(shown)* | Set to `"none"` to hide the blinking caret. |
| `auto-start` | `"true"` | Set to `"false"` to wait for an explicit `.Type()` call instead of auto-starting on connect. |

## Properties & Methods

- `elem.text` — Gets full target text; setting it immediately starts typing the new text.
- `elem.speed` — Gets/sets reveal delay in ms/char (updates live while typing).
- `elem.sound` — Gets/sets whether the optional sound effect is enabled.
- `elem.volume` — Gets/sets sound volume in `[0, 1]`.
- `elem.sound_fn` — Optional custom callback `(char, index) => void` overriding the built-in synth.
- `elem.Type(text_str?)` — Starts typing from the beginning; returns a `Promise<boolean>` (`true` when completed, `false` if stopped early).
- `elem.Finish()` — Immediately reveals all remaining characters and fires `complete`.
- `elem.Stop()` — Stops typing at the current character and fires `stop`.
- `elem.Reset()` — Stops typing and clears displayed text.

## Events

- `char` — Fired on each revealed character (`detail: { char, index, total }`).
- `complete` — Fired when all characters are revealed (`detail: { text }`).
- `stop` — Fired when halted early via `Stop()` (`detail: { text, revealed }`).

## CSS Custom Properties

- `--de-typewriter-cursor-color` (default `currentColor`)
- `--de-typewriter-cursor-width` (default `0.12em`)
- `--de-typewriter-cursor-blink` (default `0.8s`)
