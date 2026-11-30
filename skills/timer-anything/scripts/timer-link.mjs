#!/usr/bin/env node
import { readFileSync, realpathSync } from "node:fs";
import { fileURLToPath } from "node:url";

export const FORMAT = "timeranything/1";
export const LINK_START = "https://timeranything.com/import?timer=";
export const LONGEST_LINK = 16_000;

const LIMITS = {
  title: 120,
  description: 10_000,
  text: 500,
  steps: 500,
  depth: 8,
  times: 1000,
  counts: 10_000,
  dayMs: 24 * 60 * 60 * 1000,
  paceMinMs: 500,
  paceMaxMs: 60_000,
  countdown: 60,
  cues: 16,
  actions: 8,
};

const NAME = /^[A-Za-z][A-Za-z0-9_]{0,31}$/;
const UNIT_TEXT = /^(?:(\d+(?:\.\d+)?)h)?(?:(\d+(?:\.\d+)?)m)?(?:(\d+(?:\.\d+)?)s)?$/;
const CLOCK_TEXT = /^(?:(\d+):)?(\d{1,2}):(\d{2})$/;
const SKIP_LAST = /^not ([A-Za-z][A-Za-z0-9_]{0,31})\.last$/;
const LOOP_HOLE = /^([A-Za-z][A-Za-z0-9_]{0,31})\.(index|count|first|last)$/;
const SOUNDS = ["beep", "tick", "chime", "bell"];
const HAPTICS = ["light", "heavy", "success", "warning", "error"];
const DURATION_HINT = 'Write seconds as a number (90) or a string such as "90s", "5m", "1m30s", "1h" or "2:00".';

const FIELDS = {
  top: ["format", "title", "description", "defaults", "steps"],
  defaults: ["say", "cues"],
  cue: ["at", "do"],
  timer: ["kind", "label", "duration", "note", "say", "cues"],
  wait: ["kind", "label", "button", "note", "say", "cues"],
  count: ["kind", "label", "target", "pace", "button", "tick", "sayEvery", "note", "say", "cues"],
  repeat: ["kind", "label", "as", "times", "forever", "steps"],
  if: ["kind", "when", "then"],
};

const isObject = (value) => typeof value === "object" && value !== null && !Array.isArray(value);
const isWhole = (value, min, max) => Number.isInteger(value) && value >= min && value <= max;

export function durationMs(value) {
  if (typeof value === "number") return Number.isFinite(value) ? Math.round(value * 1000) : null;
  if (typeof value !== "string") return null;
  const text = value.trim();
  const num = (part) => (part === undefined ? 0 : Number(part));
  const unit = text === "" ? null : UNIT_TEXT.exec(text);
  if (unit) return Math.round(((num(unit[1]) * 60 + num(unit[2])) * 60 + num(unit[3])) * 1000);
  const clock = CLOCK_TEXT.exec(text);
  if (clock) return ((num(clock[1]) * 60 + num(clock[2])) * 60 + num(clock[3])) * 1000;
  return null;
}

export function formatMs(ms) {
  const hours = Math.floor(ms / 3_600_000);
  const minutes = Math.floor((ms % 3_600_000) / 60_000);
  const seconds = (ms % 60_000) / 1000;
  return `${hours ? `${hours}h` : ""}${minutes ? `${minutes}m` : ""}${seconds ? `${seconds}s` : ""}` || "0s";
}

function createChecker() {
  const problems = [];
  const problem = (path, message) => problems.push(`${path || "(top)"}: ${message}`);

  const fieldsOnly = (value, allowed, path) => {
    for (const key of Object.keys(value)) {
      if (!allowed.includes(key)) problem(path, `"${key}" is not a field here. Use only ${allowed.map((name) => `"${name}"`).join(", ")}.`);
    }
  };

  const text = (value, path, loops, { required = true, max = LIMITS.text } = {}) => {
    if (value === undefined && !required) return;
    if (typeof value !== "string" || value.length === 0) return problem(path, "Write some text here.");
    if (value.length > max) return problem(path, `Keep this to ${max} characters.`);
    for (let at = 0; at < value.length; at += 1) {
      const char = value[at];
      if ((char === "{" || char === "}") && value[at + 1] === char) {
        at += 1;
      } else if (char === "}") {
        return problem(path, 'A "}" needs a "{" before it. To show a brace, write it twice: "}}".');
      } else if (char === "{") {
        const end = value.indexOf("}", at);
        const hole = end < 0 ? null : LOOP_HOLE.exec(value.slice(at + 1, end).trim());
        if (!hole) return problem(path, 'Braces hold a loop value such as {round.index}. To show a brace, write it twice: "{{".');
        if (!loops.includes(hole[1])) return problem(path, `{${hole[1]}.${hole[2]}} names no repeat around this step. Give the repeat "as": "${hole[1]}".`);
        at = end;
      }
    }
  };

  const bool = (value, path) => {
    if (value !== undefined && typeof value !== "boolean") problem(path, "Write true or false.");
  };

  const duration = (value, path, { min = 1, max = LIMITS.dayMs } = {}) => {
    const ms = durationMs(value);
    if (ms === null) return problem(path, `${JSON.stringify(value)} is not a length. ${DURATION_HINT}`) ?? null;
    if (ms < min || ms > max) return problem(path, `Use a length from ${formatMs(min)} to ${formatMs(max)}.`) ?? null;
    return ms;
  };

  const action = (value, path, loops) => {
    if (!isObject(value)) return problem(path, "An action is an object with a kind.");
    if (value.kind === "sound") {
      fieldsOnly(value, ["kind", "src"], path);
      if (!SOUNDS.includes(value.src)) problem(`${path}.src`, `Use one of ${SOUNDS.map((name) => `"${name}"`).join(", ")}.`);
    } else if (value.kind === "haptic") {
      fieldsOnly(value, ["kind", "pattern"], path);
      if (!HAPTICS.includes(value.pattern)) problem(`${path}.pattern`, `Use one of ${HAPTICS.map((name) => `"${name}"`).join(", ")}.`);
    } else if (value.kind === "say") {
      fieldsOnly(value, ["kind", "text"], path);
      text(value.text, `${path}.text`, loops);
    } else {
      problem(`${path}.kind`, 'An action\'s kind is "sound", "haptic" or "say".');
    }
  };

  const anchor = (at, path) => {
    if (at === "start" || at === "end") return;
    if (isObject(at) && Object.keys(at).length === 1) {
      if ("countdown" in at) return isWhole(at.countdown, 1, LIMITS.countdown) || problem(`${path}.countdown`, `Use a whole number from 1 to ${LIMITS.countdown}.`);
      if ("remaining" in at) return void duration(at.remaining, `${path}.remaining`);
      if ("elapsed" in at) return void duration(at.elapsed, `${path}.elapsed`);
    }
    problem(path, 'Use "start", "end", {"countdown": 3}, {"remaining": "10s"} or {"elapsed": "30s"}.');
  };

  const cues = (value, path, loops) => {
    if (value === undefined) return;
    if (!Array.isArray(value) || value.length > LIMITS.cues) return problem(path, `Write a list of up to ${LIMITS.cues} cues.`);
    value.forEach((cue, index) => {
      const at = `${path}[${index}]`;
      if (!isObject(cue)) return problem(at, 'A cue is {"at": ..., "do": [...]}.');
      fieldsOnly(cue, FIELDS.cue, at);
      anchor(cue.at, `${at}.at`);
      if (!Array.isArray(cue.do) || cue.do.length === 0 || cue.do.length > LIMITS.actions) return problem(`${at}.do`, `Write a list of 1 to ${LIMITS.actions} actions.`);
      cue.do.forEach((item, step) => action(item, `${at}.do[${step}]`, loops));
    });
  };

  return { problems, problem, fieldsOnly, text, bool, duration, cues };
}

function checkLeaf(c, step, path, loops) {
  c.fieldsOnly(step, FIELDS[step.kind], path);
  c.text(step.label, `${path}.label`, loops);
  c.text(step.note, `${path}.note`, loops, { required: false });
  c.bool(step.say, `${path}.say`);
  c.cues(step.cues, `${path}.cues`, loops);
  if (step.kind === "timer") return { ms: c.duration(step.duration, `${path}.duration`) ?? 0, untimed: false, line: `Timer "${step.label}" ${formatMs(durationMs(step.duration) ?? 0)}` };
  if (step.kind === "wait") {
    c.text(step.button, `${path}.button`, loops, { required: false, max: 30 });
    return { ms: 0, untimed: true, line: `Wait "${step.label}" until "${step.button ?? "Done"}" is tapped` };
  }
  if (!isWhole(step.target, 1, LIMITS.counts)) c.problem(`${path}.target`, `Use a whole number from 1 to ${LIMITS.counts}.`);
  c.bool(step.tick, `${path}.tick`);
  if (step.sayEvery !== undefined && !isWhole(step.sayEvery, 1, LIMITS.counts)) c.problem(`${path}.sayEvery`, `Use a whole number from 1 to ${LIMITS.counts}.`);
  if (step.pace === undefined) {
    c.text(step.button, `${path}.button`, loops, { required: false, max: 30 });
    return { ms: 0, untimed: true, line: `Count "${step.label}" to ${step.target}, one tap each` };
  }
  if (step.button !== undefined) c.problem(`${path}.button`, 'A count with "pace" counts by itself, so it has no button.');
  const pace = c.duration(step.pace, `${path}.pace`, { min: LIMITS.paceMinMs, max: LIMITS.paceMaxMs }) ?? 0;
  return { ms: pace * (Number.isInteger(step.target) ? step.target : 0), untimed: false, line: `Count "${step.label}" to ${step.target}, one every ${formatMs(pace)}` };
}

function checkRepeat(c, step, path, scope, walk) {
  c.fieldsOnly(step, FIELDS.repeat, path);
  c.text(step.label, `${path}.label`, scope.loops, { required: false });
  if (step.as !== undefined && (typeof step.as !== "string" || !NAME.test(step.as))) c.problem(`${path}.as`, "A name starts with a letter and uses letters, digits and underscores, such as round.");
  const forever = step.forever === true;
  if (step.forever !== undefined && !forever) c.problem(`${path}.forever`, 'Write "forever": true, or leave it out.');
  if (forever === (step.times !== undefined)) c.problem(path, 'Give a repeat exactly one of "times" and "forever": true.');
  if (step.times !== undefined && !isWhole(step.times, 1, LIMITS.times)) c.problem(`${path}.times`, `Use a whole number from 1 to ${LIMITS.times}.`);
  const named = typeof step.as === "string" && NAME.test(step.as) ? step.as : null;
  const inner = { ...scope, depth: scope.depth + 1, loops: named ? [...scope.loops, named] : scope.loops, counted: named && !forever ? [...scope.counted, named] : scope.counted };
  const pass = walk(step.steps, `${path}.steps`, inner, scope.last);
  const times = isWhole(step.times, 1, LIMITS.times) ? step.times : 1;
  const lastPass = named && !forever ? walk(step.steps, `${path}.steps`, { ...inner, quiet: true }, [...scope.last, named]) : pass;
  const head = `Repeat ${forever ? "until you end the run" : `${times} times`}${step.label ? ` "${step.label}"` : ""}${named ? ` (as ${named})` : ""}`;
  return {
    ms: forever ? pass.ms : (times - 1) * pass.ms + lastPass.ms,
    untimed: pass.untimed,
    endless: forever || pass.endless,
    lines: [head, ...pass.lines.map((line) => `  ${line}`)],
  };
}

function checkIf(c, step, path, scope, walk) {
  c.fieldsOnly(step, FIELDS.if, path);
  const skip = typeof step.when === "string" ? SKIP_LAST.exec(step.when) : null;
  if (!skip) {
    c.problem(`${path}.when`, 'This skill uses "if" only to skip steps on the last round: "when": "not round.last".');
  } else if (!scope.counted.includes(skip[1])) {
    c.problem(`${path}.when`, `"${skip[1]}" names no repeat with "times" around this step. Give that repeat "as": "${skip[1]}".`);
  }
  const loop = skip?.[1];
  const branch = walk(step.then, `${path}.then`, scope, scope.last);
  const skipped = loop !== undefined && scope.last.includes(loop);
  return {
    ms: skipped ? 0 : branch.ms,
    untimed: !skipped && branch.untimed,
    endless: !skipped && branch.endless,
    lines: [`Not on the last ${loop ?? "round"}:`, ...branch.lines.map((line) => `  ${line}`)],
  };
}

function createWalk(c, counter) {
  const quietly = (scope, check) => {
    if (!scope.quiet) return check();
    const kept = c.problems.length;
    const result = check();
    c.problems.length = kept;
    return result;
  };

  const walkStep = (step, path, scope) => {
    if (!isObject(step)) return c.problem(path, "A step is an object with a kind.") ?? { ms: 0, untimed: false, endless: false, lines: [] };
    if (step.kind === "timer" || step.kind === "wait" || step.kind === "count") {
      const leaf = checkLeaf(c, step, path, scope.loops);
      return { ms: leaf.ms, untimed: leaf.untimed, endless: false, lines: [leaf.line] };
    }
    if (step.kind === "repeat") return checkRepeat(c, step, path, scope, walk);
    if (step.kind === "if") return checkIf(c, step, path, scope, walk);
    c.problem(`${path}.kind`, 'A step\'s kind is "timer", "wait", "count", "repeat" or "if".');
    return { ms: 0, untimed: false, endless: false, lines: [] };
  };

  const walk = (steps, path, scope, last) =>
    quietly(scope, () => {
      const total = { ms: 0, untimed: false, endless: false, lines: [] };
      if (!Array.isArray(steps) || steps.length === 0) return c.problem(path, "Write a list of at least one step.") ?? total;
      if (scope.depth > LIMITS.depth) return c.problem(path, `Steps are nested deeper than ${LIMITS.depth} levels.`) ?? total;
      if (!scope.quiet) counter.steps += steps.length;
      steps.forEach((step, index) => {
        const result = walkStep(step, `${path}[${index}]`, { ...scope, last });
        total.ms += result.ms;
        total.untimed ||= result.untimed;
        total.endless ||= result.endless;
        total.lines.push(...result.lines);
      });
      return total;
    });

  return walk;
}

function lengthOf(result) {
  if (result.endless) return "until you end the run";
  if (result.untimed && result.ms === 0) return "no set length, since every step ends with a tap";
  return `${formatMs(result.ms)}${result.untimed ? " plus the steps you end with a tap" : ""}`;
}

export function checkTimer(doc) {
  const c = createChecker();
  const fail = () => ({ ok: false, problems: c.problems, outline: [], length: null, ms: null });
  if (!isObject(doc)) {
    c.problem("", 'A timer is a JSON object: {"format": "timeranything/1", "title": ..., "steps": [...]}.');
    return fail();
  }
  c.fieldsOnly(doc, FIELDS.top, "");
  if (doc.format !== FORMAT) c.problem("format", `Write "format": "${FORMAT}".`);
  c.text(doc.title, "title", [], { max: LIMITS.title });
  if (doc.description !== undefined && (typeof doc.description !== "string" || doc.description.length > LIMITS.description)) {
    c.problem("description", `Keep the description to text of ${LIMITS.description} characters or fewer.`);
  }
  if (doc.defaults !== undefined) {
    if (!isObject(doc.defaults)) c.problem("defaults", 'Write defaults as {"say": true, "cues": [...]}.');
    else {
      c.fieldsOnly(doc.defaults, FIELDS.defaults, "defaults");
      c.bool(doc.defaults.say, "defaults.say");
      c.cues(doc.defaults.cues, "defaults.cues", []);
    }
  }
  const counter = { steps: 0 };
  const result = createWalk(c, counter)(doc.steps, "steps", { depth: 1, loops: [], counted: [], quiet: false }, []);
  if (counter.steps > LIMITS.steps) c.problem("steps", `A timer holds at most ${LIMITS.steps} steps. Use a repeat in place of copies.`);
  if (c.problems.length > 0) return fail();
  return { ok: true, problems: [], outline: result.lines, length: lengthOf(result), ms: result.endless ? null : result.ms };
}

export function timerLink(doc) {
  return LINK_START + encodeURIComponent(JSON.stringify(doc));
}

function readInput(path) {
  return path === undefined || path === "-" ? readFileSync(0, "utf8") : readFileSync(path, "utf8");
}

function main(argv) {
  let doc;
  try {
    doc = JSON.parse(readInput(argv[0]));
  } catch (error) {
    console.error(`Problem: the timer is not valid JSON. ${error.message}`);
    return 1;
  }
  const checked = checkTimer(doc);
  if (!checked.ok) {
    for (const line of checked.problems) console.error(`Problem: ${line}`);
    return 1;
  }
  const link = timerLink(doc);
  console.log(`OK: "${doc.title}", ${checked.length}`);
  for (const line of checked.outline) console.log(`  ${line}`);
  if (link.length > LONGEST_LINK) {
    console.log(`The link would be ${link.length} characters, too long to send. Hand over the JSON file instead.`);
    return 0;
  }
  console.log(`Link (${link.length} characters):`);
  console.log(link);
  return 0;
}

function runDirectly() {
  try {
    return process.argv[1] !== undefined && realpathSync(process.argv[1]) === realpathSync(fileURLToPath(import.meta.url));
  } catch {
    return false;
  }
}

if (runDirectly()) process.exitCode = main(process.argv.slice(2));
