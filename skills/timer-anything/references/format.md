# The timer format

Every field this skill writes, with its limits. The app reads more than this: these are the parts that plain descriptions need, and that `scripts/timer-link.mjs` checks.

- [The timer](#the-timer)
- [Steps](#steps): `timer`, `wait`, `count`, `repeat`, `if`
- [Lengths](#lengths)
- [Defaults and cues](#defaults-and-cues)
- [The link](#the-link)

## The timer

| Field | Required | What it holds |
|---|---|---|
| `format` | Yes | Always `"timeranything/1"` |
| `title` | Yes | 1 to 120 characters |
| `description` | No | Markdown shown on the timer's page: headings, lists, bold, italic and https links. Up to 10,000 characters |
| `defaults` | No | `say` and `cues` for every timer, wait and count |
| `steps` | Yes | A list of at least one step |

## Steps

Every step has a `kind`. Text fields (`label`, `note`, `button`) hold 1 to 500 characters, and a `button` reads best under 20.

### `timer`

Counts down from `duration`, then moves on.

| Field | Required | What it holds |
|---|---|---|
| `label` | Yes | The step's name, such as "Work" or "Plank" |
| `duration` | Yes | A length from 1 second to 24 hours |
| `note` | No | A line shown under the label |
| `say` | No | `true` speaks the label when the step starts |
| `cues` | No | Sounds, vibrations or speech at set moments |

### `wait`

Counts up until the person taps its button. Use it for anything with no fixed length: a set of reps, a distance, "boil the water".

| Field | Required | What it holds |
|---|---|---|
| `label` | Yes | What to do, such as "Run 400 m" |
| `button` | No | The button's text. Default "Done" |
| `note`, `say`, `cues` | No | As for a timer |

### `count`

Counts to `target`, then moves on. Without `pace`, the person taps once for each count. With `pace`, the app counts by itself.

| Field | Required | What it holds |
|---|---|---|
| `label` | Yes | What is counted |
| `target` | Yes | A whole number from 1 to 10,000 |
| `pace` | No | One count each this long, from 0.5 seconds to 1 minute, such as `"2s"` |
| `button` | No | The tap button's text, only without `pace`. Default "Count" |
| `tick` | No | `true` ticks on every count |
| `sayEvery` | No | Speaks the number every this many counts |
| `note`, `say`, `cues` | No | As for a timer |

### `repeat`

Runs its steps again.

| Field | Required | What it holds |
|---|---|---|
| `steps` | Yes | The steps of one round |
| `times` | One of these two | A whole number from 1 to 1000 |
| `forever` | One of these two | `true`: runs until the person ends the run |
| `label` | No | The round's name, such as "Round" or "Set" |
| `as` | No | A name for the loop, such as `round`. It starts with a letter and uses letters, digits and underscores |

With `"as": "round"`, text inside the repeat can show `{round.index}` (1, 2, 3 …) and `{round.count}` (the number of rounds).

### `if`

This skill uses `if` for one thing: steps that run on every round but the last.

```json
{ "kind": "if", "when": "not round.last", "then": [{ "kind": "timer", "label": "Rest", "duration": "1m" }] }
```

`round` must be the `as` name of a repeat with `times` around it.

## Lengths

A `duration` or `pace` is a number of seconds, or a string:

| Write | For |
|---|---|
| `"45s"` | 45 seconds |
| `"90s"` or `"1m30s"` | 90 seconds |
| `"5m"` | 5 minutes |
| `"1h15m"` | 1 hour 15 minutes |
| `"2:00"` | 2 minutes, as on a clock |

## Defaults and cues

```json
"defaults": {
  "say": true,
  "cues": [
    { "at": { "countdown": 3 }, "do": [{ "kind": "sound", "src": "tick" }] },
    { "at": "end", "do": [{ "kind": "haptic", "pattern": "heavy" }] }
  ]
}
```

- `say: true` speaks every step's label when it starts.
- A cue is `at` a moment and `do` up to 8 actions. A step can have its own `cues` too.
- Moments: `"start"`, `"end"`, `{ "countdown": 3 }` (once a second for the last 3 seconds), `{ "remaining": "10s" }` and `{ "elapsed": "30s" }`.
- Actions: `{ "kind": "sound", "src": "tick" }` with `"beep"`, `"tick"`, `"chime"` or `"bell"`; `{ "kind": "haptic", "pattern": "heavy" }` with `"light"`, `"heavy"`, `"success"`, `"warning"` or `"error"`; and `{ "kind": "say", "text": "Halfway" }`.
- Up to 16 cues in one list.

## The link

```text
https://timeranything.com/import?timer=<the timer's JSON, minified and URL-encoded>
```

The whole JSON is one query value, so encode every character that is not a letter, digit or one of `-_.!~*'()`, as `encodeURIComponent` does. Keep the link under 16,000 characters; past that, give the JSON file instead. In the app, a JSON file opens with + and then Import file.
