import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync, readdirSync} from "node:fs";
import {starWord, coreWord, INK_JOBS, inkJob, flameMarks, whyTexts, inkContext} from "../scripts/ink-view.mjs";

const read = path => readFileSync(new URL(`../${path}`, import.meta.url), "utf8");
const files = readdirSync(new URL("../templates/sheet/", import.meta.url)), sheet = files.map(name => read(`templates/sheet/${name}`)).join("\n"), actions = new Set([...sheet.matchAll(/data-action="([^"]+)"/g)].flatMap(([, text]) => text.match(/\w+/g)));

test("the new sheet still has every field and button of the 0.3.28 sheets", () => {
  const before = JSON.parse(read("tests/fixtures/sheet-controls-0.3.28.json"));
  for (const [book, {fields, buttons}] of Object.entries(before)) {
    for (const name of fields) assert.ok(sheet.includes(`name="${name}"`), `${book}: ${name}`);
    for (const action of buttons) assert.ok(actions.has(action), `${book}: ${action}`);
  }
});

test("every control on the sheet explains itself", () => {
  for (const file of files) for (const [tag] of read(`templates/sheet/${file}`).matchAll(/<button\b(?:[^>"]|"[^"]*")*>/g)) assert.match(tag, /data-tooltip="/, `${file}: ${tag.slice(0, 120)}`);
});

test("ratings in words: Stars as on 2.2 p.55, Cores from 1 to 5", () => {
  assert.deepEqual([0, 1, 2, 3, 4, 5, 9, -1].map(starWord), ["Untrained", "Basic", "Journeyman", "Adept", "Expert", "Master", "Master", "Untrained"]);
  assert.equal(coreWord(1), "the lowest"); assert.equal(coreWord(5), "the human peak"); assert.equal(coreWord(7), "beyond human");
});

test("the sheet wears the ingested Job's colours, then a carried one's, then its Yantras'", () => {
  assert.equal(inkJob([{sect: "Nezha"}, {sect: "Aswang", ingested: true}]), "Aswang");
  assert.equal(inkJob([{sect: "Nezha"}]), "Nezha"); assert.equal(inkJob([{sect: "Imma", ingested: true}]), "Immanent", "the 2.1 spelling");
  assert.equal(inkJob([{sect: "Deliverator", ingested: true}], ["Houyi", "Nezha", "Houyi"]), "Houyi"); assert.equal(inkJob([], ["Nobody"]), ""); assert.equal(inkJob(), "");
  const css = read("styles/ink-jobs.css"); for (const job of INK_JOBS) assert.ok(css.includes(`[data-job="${job}"]`), `${job} has colours`);
});

test("Flame is drawn point by point, Temp Flame beside it", () => {
  assert.deepEqual(flameMarks({max: 3, burnt: 1, installed: 1, temp: 1}), ["lit", "temp", "held", "burnt"]);
  assert.deepEqual(flameMarks({max: 1, burnt: 2, scorch: 1}), ["burnt", "burnt", "scorch"]); assert.equal(flameMarks({max: 999}).length, 24);
});

test("the view: free Flame, Parts from the head down, trained Cultivations first, tabs per rulebook", () => {
  const context = {coreRows: [{key: "phy", label: "Physique", value: 2, base: 2, text: ""}, {key: "mot", label: "Motorics", value: 4, base: 4, text: ""}],
    skillRows: [{key: "a", label: "Alpha", value: 0, base: 0, core: "phy", text: ""}, {key: "b", label: "Beta", value: 2, base: 2, core: "mot", text: ""}],
    partRows: [{key: "torso", healing: "next point heals in 3 day(s); 6 day(s) to full"}, {key: "lleg"}, {key: "head", healing: "next point heals in 1 day(s); 1 day(s) to full"}],
    inventoryGroups: [{label: "Gear", items: [{name: "Rope", system: {quantity: 1}}, {name: "Flare", system: {quantity: 3}}]}]};
  const stored = {ardor: {max: 3, burnt: 1, installed: 1}, tempFlame: 1}, now = inkContext(context, {stored}), first = inkContext(context, {stored, first: true});
  assert.equal(now.flame.free, 1); assert.equal(now.flame.temp, 1); assert.equal(first.flame.temp, 0, "Rules 2.1 has no Temp Flame");
  assert.deepEqual(now.parts.map(part => part.key), ["head", "torso", "lleg"]); assert.deepEqual(now.parts.map(part => part.healing), ["heals in 1 day", "1 HP in 3 days, all in 6", ""]);
  assert.deepEqual(now.skillGroups.map(group => group.rows.map(row => row.key)), [["b"], ["a"]]); assert.equal(now.skillGroups[0].rows[0].dice, 6);
  assert.deepEqual(now.cores.map(core => core.best), [false, true]); assert.deepEqual(now.gear[0].items.map(item => item.count), [0, 3]);
  assert.ok(now.tabs.some(tab => tab.key === "downtime")); assert.ok(!first.tabs.some(tab => tab.key === "downtime"));
  assert.equal(now.line, "No Job, no Class, no past. Yet."); assert.equal(inkContext(context, {being: true, sects: ["Nezha"]}).line, "Nezha"); assert.equal(inkContext(context, {being: true}).line, "World Being");
});

test("each rulebook's explanations cite its own pages", () => {
  assert.doesNotMatch(Object.values(whyTexts(true)).join(" "), /2\.2 pp?\./); assert.match(whyTexts().body, /5 \+ Physique/); assert.match(whyTexts(true).body, /7 \+ Physique/);
  for (const [, key] of sheet.matchAll(/ink\.why\.(\w+)/g)) assert.ok(whyTexts()[key], `${key} is explained`);
});

test("gear is never refused by the 2.0.3 Carry points under Rules 2.2 or 2.1", async () => {
  const saved = globalThis.game; let mode = "2.1"; globalThis.game = {settings: {get: () => mode}, modules: new Map([["10kswords-203", {active: true}]])};
  try {
    const {reconcileCosts} = await import("../scripts/equipment.mjs?v=carry");
    const source = () => ({system: {carry: 0, carryOverage: 0, meridians: 2, meridianOverage: 0}, items: [{type: "gear", name: "Crate", system: {carryCost: 3, slots: 3, quantity: 1, gearSlot: "carry"}}]});
    for (mode of ["2.1", "2.1-book"]) assert.doesNotThrow(() => reconcileCosts(source(), []));
    mode = "2.0"; assert.throws(() => reconcileCosts(source(), []), /Carry capacity/);
  } finally { globalThis.game = saved; }
});
