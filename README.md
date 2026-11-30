# Timer Anything skills

Free skills that teach an AI assistant to make timers for [Timer Anything](https://timeranything.com), the timer app for iPhone and iPad, coming to Android.

## timer-anything

Tell your assistant what you want to time, in plain words:

> 8 rounds. 20 seconds on, 10 off.

The assistant writes the timer, checks it with a small script, and gives you a link. Open the link on a phone that has Timer Anything, and the timer opens in the app. It works for rounds and intervals, sets with rest, runs, EMOMs, recipes, focus sessions, and anything else made of timed or tapped steps.

The skill is in [`skills/timer-anything`](skills/timer-anything):

| File | What it holds |
|---|---|
| `SKILL.md` | How to read a request and write the timer |
| `references/format.md` | Every field of the timer format, with its limits |
| `references/examples.md` | A worked example for each kind of request |
| `scripts/timer-link.mjs` | Checks a timer and makes its link. Runs with Node 18 or later, or Bun, and needs nothing else |

More about the skill: [timeranything.com/skill](https://timeranything.com/skill).

## Install

### From a plugin marketplace

If your assistant adds plugins from a marketplace:

```text
/plugin marketplace add timer-anything/skills
/plugin install timer-anything@timer-anything
```

### As a folder

If your assistant reads skills from a folder, copy `skills/timer-anything` into it, keeping the folder's name.

### As a zip file

If your assistant takes a skill as a zip file, download `timer-anything.zip` from the [latest release](https://github.com/timer-anything/skills/releases/latest) and upload it. The zip holds the `timer-anything` folder.

### Through an API

If you call a model through an API that hosts skills, upload `timer-anything.zip` (or the files of the folder, each under `timer-anything/`) to its skills endpoint, then turn the skill on in each request, along with its code execution tool so the skill can run its script. Your provider's skills guide has the exact request.

## Check a timer by hand

```sh
node skills/timer-anything/scripts/timer-link.mjs my-timer.json
```

It prints each problem with where it is, or an outline of the timer, its length and the link.

## Licence

[MIT](LICENSE).
