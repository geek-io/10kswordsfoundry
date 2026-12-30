import test from "node:test";
import assert from "node:assert/strict";
import {readFile, readdir} from "node:fs/promises";
import {stepCopy, stepPlace, soFar, inBoardOrder} from "../scripts/ink-discovery-view.mjs";
import * as now from "../scripts/discovery-rules21.mjs";
import * as then from "../scripts/r21/discovery-rules21.mjs";

const CORES = {phy: {label: "Physique"}, hrt: {label: "Heart"}}, CULTIVATIONS = {b: {label: "Beta"}, a: {label: "Alpha"}, c: {label: "Gamma"}};
const more = extra => ({first: false, cores: {phy: 2, hrt: 0}, skills: {a: 1, b: 1, c: 3}, CORES, CULTIVATIONS, sectStars: 1, money: {left: 1200}, carry: {kg: 3, limit: 30}, assets: ["Debt ✦"], className: "Proletariat", ...extra});
const draft = extra => ({name: "", subtype: "", maccaD6: 0, culture: "", alignment: "", attachments: [{text: " "}], basicJob: "", sect: "", cultivation: "", licenses: [], sidhiColor: "", ...extra});

test("every step of both rulebooks has its question, its intro and the right pages", () => {
  for (const [rules, first, book] of [[now, false, "2.2"], [then, true, "2.1"]]) for (const step of Object.keys(rules.STEPS_21)) {
    const [title, intro] = stepCopy(step, {first, c: {className: "Proletariat", classPage: 59}}); assert.ok(title.endsWith("?"), step); assert.ok(!intro.includes("p.)"), step);
    if (step !== "review") assert.ok(intro.includes(`(${book} p.`), `${book} ${step}`);
  }
});
test("the rail counts the Sutras as the book does", () => {
  assert.deepEqual(stepPlace(now.STEPS_21.start), {number: "0", name: "Starting Sidhi", line: "Before the Sutras · Starting Sidhi"});
  assert.equal(stepPlace(now.STEPS_21.sect).line, "Sutra 7 of 8 · Job & Wage"); assert.equal(stepPlace(then.STEPS_21.sect).line, "Sutra 7 of 8 · Sect"); assert.equal(stepPlace(now.STEPS_21.review).number, "✓");
});
test("You, so far: ratings from the top, and what is open says so", () => {
  const blank = soFar(draft(), more()), line = (view, label) => view.lines.find(row => row.label === label);
  assert.equal(blank.unnamed, true); assert.deepEqual(blank.skills.map(row => row.label), ["Gamma", "Alpha", "Beta"]); assert.deepEqual(blank.cores.map(row => row.value), [2, "–"]);
  assert.deepEqual([line(blank, "Culture").none, line(blank, "Attachments").none, line(blank, "Macca").value], [true, true, "not yet"]); assert.equal(line(blank, "Advanced Job"), undefined);
  const full = soFar(draft({maccaD6: 3, sect: "Test Job", cultivation: "Test Path", licenses: [{name: "One"}, {name: "Two"}]}), more());
  assert.equal(line(full, "Macca").value, "1,200♄ left"); assert.equal(line(full, "Advanced Job").value, "Test Job, Test Path ✦"); assert.equal(line(full, "Licenses").value, "One, Two");
  const old = soFar(draft(), more({first: true})); assert.ok(line(old, "Sect").none); assert.equal(line(old, "Basic Job"), undefined);
});
test("Board tiles run A to C across and 1 to 3 down; other lists keep their order", () => {
  assert.deepEqual(inBoardOrder(["A1", "A2", "B1", "C1"].map(pos => ({pos}))).map(row => row.pos), ["A1", "B1", "C1", "A2"]);
  const list = [{name: "z"}, {name: "a"}]; assert.equal(inBoardOrder(list), list);
});
test("every control in the window has a tooltip, and every icon button a name", async () => {
  for (const file of await readdir("templates/discovery")) for (const [tag] of (await readFile(`templates/discovery/${file}`, "utf8")).matchAll(/<(?:button|select|textarea|input)\b(?:\{\{.*?\}\}|"[^"]*"|[^>"])*>/g)) {
    if (/type="radio"/.test(tag)) continue; assert.match(tag, /data-tooltip|type="checkbox"/, `${file}: ${tag}`); if (/class="x"/.test(tag)) assert.match(tag, /aria-label/, `${file}: ${tag}`);
  }
});
