---
name: timer-anything
description: Turns a plain description of any timed routine (HIIT and Tabata rounds, running intervals, rest between gym sets, EMOM, cooking steps, focus sessions) into a Timer Anything timer, checks it against the app's format, and returns a link that opens it in the Timer Anything app. Use when someone asks for an interval, workout, cooking or focus timer, wants a routine with cues they can run, or mentions Timer Anything.
license: MIT
---

# Timer Anything timers

Timer Anything is a timer app for iPhone and iPad, coming to Android, that runs a list of steps: countdowns, steps that wait for a tap, counts and repeats. This skill turns what someone says into a Timer Anything timer, checks it, and gives back a link that opens it in the app.

## What you hand back

1. One or two lines that say what the timer does and how long it takes, and anything you assumed.
2. The link. It is `https://timeranything.com/import?timer=` followed by the timer's JSON, URL-encoded. Opened on a phone with Timer Anything, it adds the timer and opens it. On a phone without the app, the page says where to get it.
3. The JSON in a code block. The person can also save it as a `.json` file and import it in the app: tap +, then Import file.

## How to do it

1. **Plan before you write JSON.** List every step in order with its length, and how many times each group runs. Check the list against the request word by word.
2. **Write the timer** in the format below. Use the person's own words for step names.
3. **Check it and make the link.** Save the JSON to a file and run the script in this skill's folder:

   ```sh
   node scripts/timer-link.mjs timer.json
   ```

   It also runs with `bun`, and reads the JSON from standard input when you give no file. It prints each problem with where it is, or it prints `OK`, an outline of the steps, the total length and the link. Read the outline against the request: the same steps, in the same order, with the same lengths and the same number of rounds. Fix and run it again until it says `OK`.

   If you cannot run code, build the link yourself: minify the JSON, URL-encode all of it (as JavaScript's `encodeURIComponent` does), and put it after `https://timeranything.com/import?timer=`. Then check the rules below by eye.
4. **Reply** with the summary, the link and the JSON.

## The format

```json
{
  "format": "timeranything/1",
  "title": "Tabata",
  "defaults": { "say": true, "cues": [{ "at": { "countdown": 3 }, "do": [{ "kind": "sound", "src": "tick" }] }] },
  "steps": [
    {
      "kind": "repeat",
      "label": "Round",
      "as": "round",
      "times": 8,
      "steps": [
        { "kind": "timer", "label": "Work", "duration": "20s" },
        { "kind": "timer", "label": "Rest", "duration": "10s" }
      ]
    }
  ]
}
```

- `format` is always `"timeranything/1"`. `title` is required. `description` is optional Markdown shown on the timer's page.
- `steps` run in order. Each step has a `kind`:

| Kind | What it does | Fields |
|---|---|---|
| `timer` | Counts down, then moves on | `label`, `duration` |
| `wait` | Waits until the person taps its button | `label`, `button` (default "Done") |
| `count` | Counts to `target`: one tap per count, or by itself with `pace` | `label`, `target`, `pace` or `button` |
| `repeat` | Runs its `steps` again | `times` or `"forever": true`, `steps`, optional `label` and `as` |
| `if` | Only to skip steps on the last round | `"when": "not round.last"`, `then` |

- Write a `duration` as a string with its unit: `"20s"`, `"90s"`, `"5m"`, `"1m30s"`, `"1h"`. A plain number is seconds.
- Any timer, wait or count can have a `note` (a line under the label) and `"say": true` (speaks the label).
- `"as": "round"` names a repeat. Inside it, `{round.index}` and `{round.count}` show the round number and the total, as in `"label": "Set {set.index} of {set.count}"`. Any other `{` or `}` in text must be doubled.
- To skip steps on the last round, give the repeat an `as` name and wrap those steps in `{ "kind": "if", "when": "not round.last", "then": [...] }`.
- For workouts, add the `defaults` shown above: the voice says each step's name, and a tick sounds in the last 3 seconds of each timer. Leave them out of focus, study, cooking and other timers unless the person asks for sounds or a voice.

Every field, with its limits, is in [references/format.md](references/format.md).

## Reading the request

These rules come from the sentence shapes that timer-making models most often get wrong. [references/examples.md](references/examples.md) has a worked example of each.

- **Rounds of two lengths.** "10 rounds, 40 s on, 20 s off" and "40 s on, 20 s off, 10 rounds" both give one repeat with two timers in it.
- **"Between".** Rest "between" sets or rounds is skipped on the last one. Rest written without "between" runs in every round.
- **Warm-up and cool-down.** They go before and after the repeat, once each. Never drop a step that comes after the rounds.
- **A named workout with no lengths.** Use the usual one and say so: Tabata is 8 rounds of 20 s work and 10 s rest. An EMOM of N minutes is N rounds of a 1-minute timer. A Pomodoro is 4 rounds of 25 minutes of focus and 5 minutes of break.
- **An EMOM with alternating exercises.** A repeat of half the minutes, holding one 1-minute timer for each exercise.
- **Two lengths, then "N times".** "Study 50 minutes, break 10 minutes, 3 times" is 3 rounds of both steps.
- **Exercises first, then the rounds.** "30 s jumping jacks, 30 s squats, 3 rounds" puts every listed exercise inside the repeat.
- **"Each side".** Two timers, one for each side, such as "Side plank, left" and "Side plank, right".
- **A distance, or a step with no length.** "400 m", "boil the water" and "take the bag out" become a `wait` that says what to do, with the button "Done". Never make up a length.
- **Sets and reps.** "4 sets of 10 reps" is a `wait` for each set, such as "Squats: 10 reps", then the rest. Use a `count` only when the person wants the app to count, as in "count to 33".
- **Sets with no reps and no length.** "4 sets of squats" is still a `wait` for each set.
- **The same step twice.** "10 min easy, 20 min tempo, 10 min easy" is three timers, in that order.
- **"N stretches held for T each".** A repeat of N, holding one timer of T. Add no rest unless asked.
- **One long block, then a break.** "90 minutes focus, then a 20 minute break" runs once. Do not add rounds.
- **Until the person stops.** "Keep going", "until I stop" or "all day" is a repeat with `"forever": true`.
- **Lengths.** Write the number and unit the person used: "90 seconds" is `"90s"`, "1.5 minutes" is `"1m30s"`.
- **Names.** Use the names the person gave. Without names, use "Work" and "Rest", or "Focus" and "Break". Never copy a name from an example.
- **Add nothing.** No warm-up, get-ready step or extra round that the person did not ask for.

Ask one short question only when a length is missing and there is no usual one, such as "a workout with rounds". Otherwise choose, and say what you chose.

## Limits

- A title up to 120 characters, and a label up to 500. Short labels read best on a phone.
- Up to 500 steps in all, nested up to 8 levels. Use a repeat in place of copies.
- A repeat runs 1 to 1000 times. A duration is 1 second to 24 hours.
- A link over 16,000 characters is too long to send. Give the JSON file instead.
