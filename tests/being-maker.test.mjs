import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import * as M from "../scripts/being-maker-rules.mjs";
import * as now from "../scripts/rules21.mjs";
import * as then from "../scripts/r21/rules21.mjs";

const read = file => JSON.parse(readFileSync(new URL(`../data/${file}`, import.meta.url))).actors, item = (name, type, more = {}) => ({_id: "x", name, type, system: {...more}, flags: {}});

test("a blank World Being has the numbers of its rulebook", () => {
  const a = M.blankDraft(now), b = M.blankDraft(then), A = M.figures(a, now), B = M.figures(b, then);
  assert.deepEqual([A.parts.head.max, a.system.ardor.max, A.moraleMax], [6, 1, 2], "2.2: 5 + PHYS + Sidhi, 1 + Sidhi"); assert.deepEqual([B.parts.head.max, b.system.ardor.max], [8, 3], "2.1: 7 + PHYS + Sidhi, 3 + Sidhi");
});
test("a figure is set as a total, in both rulebooks, and later changes still count", () => {
  for (const rules of [now, then]) {
    const draft = M.blankDraft(rules); for (const [what, value] of [["hp", 12], ["soak", 2], ["morale", 7], ["move", 4], ["flame", 6]]) M.setFigure(draft, what, value, rules);
    let f = M.figures(draft, rules); assert.deepEqual([f.parts.lleg.max, f.parts.head.soakMax, f.moraleMax, f.movement.basic, draft.system.ardor.max], [12, 2, 7, 4, 6]);
    M.setFigure(draft, "sidhi", 3, rules); f = M.figures(draft, rules); assert.deepEqual([f.parts.lleg.max, draft.system.ardor.max], [15, 9]);
    M.setFigure(draft, "hp.head", 5, rules); M.setFigure(draft, "soak.torso", 0, rules); f = M.figures(draft, rules); assert.deepEqual([f.parts.head.max, f.parts.torso.max, f.parts.torso.soakMax, f.parts.head.soakMax], [5, 15, 0, 2]);
  }
});
test("every Bestiary entry survives being a starting point, numbers and all", () => {
  for (const [file, rules] of [["bestiary-21.json", now], ["rules21-bestiary.json", then]]) for (const actor of read(file)) {
    const draft = M.draftFrom(actor, rules), was = rules.derive21(actor.system, actor.items), is = M.figures(draft, rules); draft.name = "Copy";
    assert.deepEqual(Object.values(is.parts).map(p => [p.max, p.soakMax]), Object.values(was.parts).map(p => [p.max, p.soakMax]), actor.name); assert.deepEqual([is.moraleMax, is.movement.basic, draft.system.ardor.max], [was.moraleMax, was.movement.basic, actor.system.ardor.max], actor.name);
    const made = M.beingSource(draft, rules); assert.equal(made.items.length, actor.items.length); assert.ok(made.items.every(entry => !entry._id)); assert.equal(made.system.morale.value, was.moraleMax); assert.match(made.system.notes, /Made from /); assert.doesNotMatch(made.system.notes, /<strong>Printed:/);
  }
});
test("notes are taken apart and put together again", () => {
  const draft = M.blankDraft(now); Object.assign(draft, {name: "Ash & Bone", genus: "ghost", lore: "It waits.", doing: "Guarding a door", wants: "To be seen", drops: "A key"});
  const back = M.readNotes(M.notesOf(draft)); assert.deepEqual(back, {genus: "ghost", lore: "It waits.", doing: "Guarding a door", wants: "To be seen", drops: "A key", rest: ""}); assert.match(M.notesOf(draft), /Ash &amp; Bone/);
});
test("a Basic Job adds one Star and its things; another one takes its place", () => {
  const draft = M.blankDraft(now), job = (name, skill) => ({name, skill, items: [item(`${name} Barang`, "barang"), item(`${name} Yantra`, "technique")]}); M.setSkill(draft, "adamance", 3);
  M.setJob(draft, job("One", "adamance")); assert.equal(draft.system.skills.adamance, 4); assert.equal(draft.items.length, 2); assert.equal(draft.items[0].system.ingested, true); assert.equal(draft.items[0].flags["10kswordsfoundry"].ojt22, true);
  M.setJob(draft, job("Two", "stillness")); assert.deepEqual([draft.system.skills.adamance, draft.system.skills.stillness], [3, 1]); assert.deepEqual(draft.items.map(entry => entry.name), ["Two Barang", "Two Yantra"]);
  M.setJob(draft, null); assert.deepEqual([draft.items.length, draft.system.skills.stillness], [0, undefined]);
  draft.name = "X"; M.setJob(draft, job("One", "adamance")); assert.ok(M.beingSource(draft, now).items.every(entry => !entry.flags["10kswordsfoundry"].makerJob));
});
test("a name is asked for, and oddities are only remarked on", () => {
  const draft = M.blankDraft(now); assert.throws(() => M.beingSource(draft, now), /name/); assert.equal(M.remarks(draft, now).length, 1);
  draft.items = Array.from({length: 6}, (_, n) => item(`Y${n}`, "technique")); assert.match(M.remarks(draft, now)[1], /6 Yantras for 4/);
});
test("Sidhi versions of one entry stand together", () => {
  const rows = M.families([["Bandit (Sidhi 3)", 3], ["Bandit (Sidhi 0)", 0], ["Ash Ghost", 2]].map(([name, sidhi]) => ({name, sidhi, uuid: name, origin: "B", kind: "K"})));
  assert.deepEqual(rows.map(row => [row.name, row.versions.map(v => v.sidhi)]), [["Ash Ghost", [2]], ["Bandit", [0, 3]]]);
});
test("an Advanced Job works at Sidhi 0: Barang, Cultivation, Licenses, and no trace when another takes its place", () => {
  const draft = M.blankDraft(now), sect = (name, stars = 1) => ({name, uuid: name, job: name, cultivation: `${name} Path`, stars, barang: item(`${name} Barang`, "barang", {ingested: false})}), tile = {uuid: "t1", name: "Cut", type: "technique"};
  M.setJob(draft, {name: "Basic", skill: "adamance", items: [item("Basic Barang", "barang")]}); assert.equal(draft.items[0].system.ingested, true);
  M.setSect(draft, sect("One")); assert.equal(draft.system.sidhi, 0); assert.deepEqual(draft.items.map(entry => entry.system.ingested), [false, true], "one Barang ingested, the Advanced Job's"); assert.equal(M.sectStars(draft), 1);
  M.takeLicense(draft, tile, [{...item("Cut", "technique"), flags: {"10kswordsfoundry": {sect21: {stars: 3}}}}, item("Helm", "armor")]); assert.ok(M.hasLicense(draft, tile)); assert.equal(draft.items.at(-1).system.equipped, true); assert.ok(M.remarks(draft, now).some(text => /Cut: needs more One Path/.test(text)));
  M.setSectStars(draft, 3); assert.ok(!M.remarks(draft, now).some(text => /needs more/.test(text))); M.dropLicense(draft, tile); assert.equal(draft.items.length, 2, "the pieces go with it"); M.takeLicense(draft, tile, [item("Cut", "technique")]);
  M.setSect(draft, sect("Two", 2)); assert.deepEqual(draft.items.map(entry => entry.name), ["Basic Barang", "Two Barang"]); assert.deepEqual(draft.system.esoteric.map(row => [row.name, row.value]), [["Two Path", 2]]);
  M.setSect(draft, null); assert.deepEqual([draft.items.length, draft.items[0].system.ingested, draft.system.esoteric.length], [1, true, 0]);
  draft.system.esoteric.push({name: "One Path", value: 4, core: "spi"}); M.setSect(draft, sect("One")); assert.equal(M.sectStars(draft), 4, "a higher rating stays"); draft.name = "X"; const made = M.beingSource(draft, now); assert.ok(made.items.every(entry => !Object.keys(entry.flags["10kswordsfoundry"]).some(key => /^maker/.test(key)))); assert.match(made.system.notes, /One, Basic/);
  M.setSect(draft, null); assert.equal(draft.system.esoteric.length, 1, "what it had before is left alone");
  M.setSect(draft, sect("One")); M.takeLicense(draft, tile, [item("Cut", "technique")]); draft.items = draft.items.filter(entry => entry.name !== "One Barang"); M.forgetSect(draft); assert.ok(M.hasLicense(draft, tile)); assert.equal(draft.sect, null);
});
