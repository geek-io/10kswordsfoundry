// 0.3.20: Rules 2.2 Perversions (pp.206, 209).
import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {d66Code22, perversionCount22, freshCode22, isPerversion22, perversionCode22} from "../scripts/perversion22.mjs";

const SYSTEM = "10kswordsfoundry";
const data = JSON.parse(readFileSync(new URL("../data/options-21.json", import.meta.url), "utf8"));
const perversions = data.items.filter(isPerversion22);

test("the 36 Perversions are the 2.2 d66 table (p.209)", () => {
  assert.equal(perversions.length, 36);
  const codes = perversions.map(perversionCode22);
  assert.deepEqual(codes, [1, 2, 3, 4, 5, 6].flatMap(t => [1, 2, 3, 4, 5, 6].map(o => `${t}${o}`)));
  for (const item of perversions) {
    assert.equal(item.system.source, "Rules 2.2, p.209");
    assert.match(item.system.description, /2\.2 p\.209/);
  }
  assert.match(perversions[0].system.description, /second, much quieter voice/);
  assert.match(perversions.at(-1).system.description, /cast no reflection/);
});

test("d66, the count per Stage and rerolling a held result", () => {
  assert.deepEqual([d66Code22(1, 1), d66Code22(6, 3), d66Code22(0, 9)], ["11", "63", "16"]);
  assert.deepEqual(perversionCount22({sidhi: 3, held: 1}), {expected: 3, have: 1, missing: 2});
  assert.equal(perversionCount22({sidhi: 1, held: 2}).missing, 0, "Proletarian Immortality can add more");
  assert.equal(freshCode22(["11", "11", "34"], ["11"]), "34");
  assert.equal(freshCode22(["11"], ["11"]), null);
});

test("Gain a Perversion against stand-ins: a held result is rolled again", async () => {
  const {gainPerversion22} = await import("../scripts/perversion22.mjs");
  const said = [], created = [], dice = [[1, 1], [2, 5]];
  const before = {foundry: globalThis.foundry, game: globalThis.game};
  const index = perversions.map(item => ({_id: item._id, name: item.name, flags: item.flags, system: {description: item.system.description}}));
  globalThis.game = {packs: {get: () => ({getIndex: async () => index, getDocument: async id => perversions.find(item => item._id === id)})},
    items: {fromCompendium: document => ({name: document.name, type: document.type, flags: document.flags, system: document.system})}};
  globalThis.foundry = {applications: {api: {DialogV2: {prompt: async () => ({how: "roll", pick: ""})}}},
    dice: {Roll: class { async evaluate() { this.dice = [{results: dice.shift().map(result => ({result}))}]; return this; } }},
    documents: {ChatMessage: {create: async m => { said.push(m); return m; }, getSpeaker: () => ({})}}};
  try {
    const held = {...perversions[0], id: "p1"};
    const actor = {name: "Raura", items: {contents: [held]}, toObject: () => ({system: {sidhi: 2}}), async createEmbeddedDocuments(type, rows) { created.push(...rows); return rows; }};
    await gainPerversion22(actor);
    assert.equal(created[0].name, "Perversion 2.5");
    assert.equal(created[0].flags[SYSTEM].option21.codes[0], "25");
    assert.match(said[0].content, /1\.1 → 2\.5/);
  } finally { globalThis.foundry = before.foundry; globalThis.game = before.game; }
});
