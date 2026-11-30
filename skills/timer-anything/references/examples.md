# Worked examples

One example for each rule in SKILL.md under "Reading the request". The numbers and names here are only examples: always use the person's own.

Under each timer is what `node scripts/timer-link.mjs` prints for it, before the link.

1. [Rounds of two lengths](#rounds-of-two-lengths)
2. [Rest between sets](#rest-between-sets)
3. [Warm-up, rounds and cool-down](#warm-up-rounds-and-cool-down)
4. [A named workout with no lengths](#a-named-workout-with-no-lengths)
5. [An EMOM with alternating exercises](#an-emom-with-alternating-exercises)
6. [Two lengths, then a number of times](#two-lengths-then-a-number-of-times)
7. [Exercises first, then the rounds](#exercises-first-then-the-rounds)
8. [Each side](#each-side)
9. [A distance](#a-distance)
10. [The same step twice](#the-same-step-twice)
11. [A number of things held for a time](#a-number-of-things-held-for-a-time)
12. [One long block, then a break](#one-long-block-then-a-break)
13. [Steps with no length](#steps-with-no-length)
14. [Until the person stops](#until-the-person-stops)
15. [Counting](#counting)

## Rounds of two lengths

> 10 rounds, 45 seconds on, 15 off

One repeat holding both timers. The words come in either order.

```json
{
  "format": "timeranything/1",
  "title": "10 rounds",
  "defaults": {
    "say": true,
    "cues": [{ "at": { "countdown": 3 }, "do": [{ "kind": "sound", "src": "tick" }] }]
  },
  "steps": [
    {
      "kind": "repeat",
      "label": "Round",
      "times": 10,
      "steps": [
        { "kind": "timer", "label": "Work", "duration": "45s" },
        { "kind": "timer", "label": "Rest", "duration": "15s" }
      ]
    }
  ]
}
```

```text
OK: "10 rounds", 10m
  Repeat 10 times "Round"
    Timer "Work" 45s
    Timer "Rest" 15s
```

## Rest between sets

> 5 sets of 12 push-ups, 75 seconds rest between sets

Each set is a wait, since reps have no length. The rest is skipped after the last set.

```json
{
  "format": "timeranything/1",
  "title": "Push-ups",
  "defaults": {
    "say": true,
    "cues": [{ "at": { "countdown": 3 }, "do": [{ "kind": "sound", "src": "tick" }] }]
  },
  "steps": [
    {
      "kind": "repeat",
      "label": "Set",
      "as": "set",
      "times": 5,
      "steps": [
        { "kind": "wait", "label": "Push-ups: 12 reps", "button": "Done" },
        {
          "kind": "if",
          "when": "not set.last",
          "then": [{ "kind": "timer", "label": "Rest", "duration": "75s" }]
        }
      ]
    }
  ]
}
```

```text
OK: "Push-ups", 5m plus the steps you end with a tap
  Repeat 5 times "Set" (as set)
    Wait "Push-ups: 12 reps" until "Done" is tapped
    Not on the last set:
      Timer "Rest" 1m15s
```

## Warm-up, rounds and cool-down

> 3 minute warm-up, then 5 rounds of 1 minute hard and 2 minutes easy, then a 4 minute cool-down

The warm-up and cool-down run once, outside the repeat. Keep the step after the rounds.

```json
{
  "format": "timeranything/1",
  "title": "Intervals",
  "defaults": {
    "say": true,
    "cues": [{ "at": { "countdown": 3 }, "do": [{ "kind": "sound", "src": "tick" }] }]
  },
  "steps": [
    { "kind": "timer", "label": "Warm-up", "duration": "3m" },
    {
      "kind": "repeat",
      "label": "Round",
      "times": 5,
      "steps": [
        { "kind": "timer", "label": "Hard", "duration": "1m" },
        { "kind": "timer", "label": "Easy", "duration": "2m" }
      ]
    },
    { "kind": "timer", "label": "Cool-down", "duration": "4m" }
  ]
}
```

```text
OK: "Intervals", 22m
  Timer "Warm-up" 3m
  Repeat 5 times "Round"
    Timer "Hard" 1m
    Timer "Easy" 2m
  Timer "Cool-down" 4m
```

## A named workout with no lengths

> Tabata with a 2 minute warm-up

Tabata is 8 rounds of 20 seconds of work and 10 of rest. Say that you used it.

```json
{
  "format": "timeranything/1",
  "title": "Tabata",
  "defaults": {
    "say": true,
    "cues": [{ "at": { "countdown": 3 }, "do": [{ "kind": "sound", "src": "tick" }] }]
  },
  "steps": [
    { "kind": "timer", "label": "Warm-up", "duration": "2m" },
    {
      "kind": "repeat",
      "label": "Round",
      "times": 8,
      "steps": [
        { "kind": "timer", "label": "Work", "duration": "20s" },
        { "kind": "timer", "label": "Rest", "duration": "10s" }
      ]
    }
  ]
}
```

```text
OK: "Tabata", 6m
  Timer "Warm-up" 2m
  Repeat 8 times "Round"
    Timer "Work" 20s
    Timer "Rest" 10s
```

## An EMOM with alternating exercises

> EMOM 16 minutes: odd minutes kettlebell swings, even minutes push-ups

Half as many rounds as minutes, with a 1-minute timer for each exercise.

```json
{
  "format": "timeranything/1",
  "title": "EMOM 16",
  "defaults": {
    "say": true,
    "cues": [{ "at": { "countdown": 3 }, "do": [{ "kind": "sound", "src": "tick" }] }]
  },
  "steps": [
    {
      "kind": "repeat",
      "label": "Round",
      "times": 8,
      "steps": [
        { "kind": "timer", "label": "Kettlebell swings", "duration": "1m" },
        { "kind": "timer", "label": "Push-ups", "duration": "1m" }
      ]
    }
  ]
}
```

```text
OK: "EMOM 16", 16m
  Repeat 8 times "Round"
    Timer "Kettlebell swings" 1m
    Timer "Push-ups" 1m
```

## Two lengths, then a number of times

> Read 40 minutes, stretch 5 minutes, 2 times

"2 times" repeats both steps.

```json
{
  "format": "timeranything/1",
  "title": "Read and stretch",
  "steps": [
    {
      "kind": "repeat",
      "label": "Round",
      "times": 2,
      "steps": [
        { "kind": "timer", "label": "Read", "duration": "40m" },
        { "kind": "timer", "label": "Stretch", "duration": "5m" }
      ]
    }
  ]
}
```

```text
OK: "Read and stretch", 1h30m
  Repeat 2 times "Round"
    Timer "Read" 40m
    Timer "Stretch" 5m
```

## Exercises first, then the rounds

> 40 seconds burpees, 40 seconds lunges, 4 rounds, 90 seconds rest between rounds

Every exercise listed goes inside the repeat, and the rest between rounds is skipped after the last.

```json
{
  "format": "timeranything/1",
  "title": "Circuit",
  "defaults": {
    "say": true,
    "cues": [{ "at": { "countdown": 3 }, "do": [{ "kind": "sound", "src": "tick" }] }]
  },
  "steps": [
    {
      "kind": "repeat",
      "label": "Round",
      "as": "round",
      "times": 4,
      "steps": [
        { "kind": "timer", "label": "Burpees", "duration": "40s" },
        { "kind": "timer", "label": "Lunges", "duration": "40s" },
        {
          "kind": "if",
          "when": "not round.last",
          "then": [{ "kind": "timer", "label": "Rest", "duration": "90s" }]
        }
      ]
    }
  ]
}
```

```text
OK: "Circuit", 9m50s
  Repeat 4 times "Round" (as round)
    Timer "Burpees" 40s
    Timer "Lunges" 40s
    Not on the last round:
      Timer "Rest" 1m30s
```

## Each side

> Lunge stretch 45 seconds each side, 2 rounds

One timer for each side.

```json
{
  "format": "timeranything/1",
  "title": "Lunge stretch",
  "defaults": {
    "say": true,
    "cues": [{ "at": { "countdown": 3 }, "do": [{ "kind": "sound", "src": "tick" }] }]
  },
  "steps": [
    {
      "kind": "repeat",
      "label": "Round",
      "times": 2,
      "steps": [
        { "kind": "timer", "label": "Lunge stretch, left", "duration": "45s" },
        { "kind": "timer", "label": "Lunge stretch, right", "duration": "45s" }
      ]
    }
  ]
}
```

```text
OK: "Lunge stretch", 3m
  Repeat 2 times "Round"
    Timer "Lunge stretch, left" 45s
    Timer "Lunge stretch, right" 45s
```

## A distance

> 5 x 800m with 2 minutes rest

A distance has no length, so it is a wait. Rest written without "between" runs every time.

```json
{
  "format": "timeranything/1",
  "title": "800 m repeats",
  "defaults": {
    "say": true,
    "cues": [{ "at": { "countdown": 3 }, "do": [{ "kind": "sound", "src": "tick" }] }]
  },
  "steps": [
    {
      "kind": "repeat",
      "label": "Repeat",
      "times": 5,
      "steps": [
        { "kind": "wait", "label": "Run 800 m", "button": "Done" },
        { "kind": "timer", "label": "Rest", "duration": "2m" }
      ]
    }
  ]
}
```

```text
OK: "800 m repeats", 10m plus the steps you end with a tap
  Repeat 5 times "Repeat"
    Wait "Run 800 m" until "Done" is tapped
    Timer "Rest" 2m
```

## The same step twice

> Bike: 5 minutes easy, 15 minutes hard, 5 minutes easy

Three timers, in the order given.

```json
{
  "format": "timeranything/1",
  "title": "Bike",
  "defaults": {
    "say": true,
    "cues": [{ "at": { "countdown": 3 }, "do": [{ "kind": "sound", "src": "tick" }] }]
  },
  "steps": [
    { "kind": "timer", "label": "Easy", "duration": "5m" },
    { "kind": "timer", "label": "Hard", "duration": "15m" },
    { "kind": "timer", "label": "Easy", "duration": "5m" }
  ]
}
```

```text
OK: "Bike", 25m
  Timer "Easy" 5m
  Timer "Hard" 15m
  Timer "Easy" 5m
```

## A number of things held for a time

> 4 stretches held for 1 minute each

A repeat of one timer. No rest, since none was asked for.

```json
{
  "format": "timeranything/1",
  "title": "Stretches",
  "defaults": {
    "say": true,
    "cues": [{ "at": { "countdown": 3 }, "do": [{ "kind": "sound", "src": "tick" }] }]
  },
  "steps": [
    {
      "kind": "repeat",
      "label": "Stretch",
      "as": "stretch",
      "times": 4,
      "steps": [{ "kind": "timer", "label": "Stretch {stretch.index} of {stretch.count}", "duration": "1m" }]
    }
  ]
}
```

```text
OK: "Stretches", 4m
  Repeat 4 times "Stretch" (as stretch)
    Timer "Stretch {stretch.index} of {stretch.count}" 1m
```

## One long block, then a break

> Write for 60 minutes, then a 15 minute break

It runs once. Add no rounds.

```json
{
  "format": "timeranything/1",
  "title": "Writing",
  "steps": [
    { "kind": "timer", "label": "Write", "duration": "60m" },
    { "kind": "timer", "label": "Break", "duration": "15m" }
  ]
}
```

```text
OK: "Writing", 1h15m
  Timer "Write" 1h
  Timer "Break" 15m
```

## Steps with no length

> Soft-boiled eggs: bring the water to a boil, cook 6 minutes, then put them in cold water for 2 minutes

Boiling has no set length, so it is a wait.

```json
{
  "format": "timeranything/1",
  "title": "Soft-boiled eggs",
  "steps": [
    { "kind": "wait", "label": "Bring the water to a boil", "button": "Done" },
    { "kind": "timer", "label": "Cook the eggs", "duration": "6m" },
    { "kind": "timer", "label": "Cold water", "duration": "2m" }
  ]
}
```

```text
OK: "Soft-boiled eggs", 8m plus the steps you end with a tap
  Wait "Bring the water to a boil" until "Done" is tapped
  Timer "Cook the eggs" 6m
  Timer "Cold water" 2m
```

## Until the person stops

> 30 seconds plank, 30 seconds rest, until I stop

A repeat with "forever" in place of "times".

```json
{
  "format": "timeranything/1",
  "title": "Plank",
  "defaults": {
    "say": true,
    "cues": [{ "at": { "countdown": 3 }, "do": [{ "kind": "sound", "src": "tick" }] }]
  },
  "steps": [
    {
      "kind": "repeat",
      "label": "Round",
      "forever": true,
      "steps": [
        { "kind": "timer", "label": "Plank", "duration": "30s" },
        { "kind": "timer", "label": "Rest", "duration": "30s" }
      ]
    }
  ]
}
```

```text
OK: "Plank", until you end the run
  Repeat until you end the run "Round"
    Timer "Plank" 30s
    Timer "Rest" 30s
```

## Counting

> Count 20 slow squats for me, one every 3 seconds

A count with a pace counts by itself. Without a pace, the person taps once for each count.

```json
{
  "format": "timeranything/1",
  "title": "Slow squats",
  "defaults": { "say": true },
  "steps": [{ "kind": "count", "label": "Squats", "target": 20, "pace": "3s", "tick": true }]
}
```

```text
OK: "Slow squats", 1m
  Count "Squats" to 20, one every 3s
```
