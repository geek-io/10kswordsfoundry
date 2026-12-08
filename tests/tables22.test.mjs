import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";

// 0.3.24: the Intercessor tables as RollTables, the p.110 Template as Actors, and the Esoteric Cultivation name bug.
globalThis.foundry = {applications: {api: {DialogV2: {confirm: async () => true}}}};
globalThis.ui = {notifications: {warn: message => { throw new Error(message); }, info: () => {}}};
const manifest = JSON.parse(readFileSync("system.json", "utf8"));
const {derive21} = await import("../scripts/rules21.mjs");
const {ACTIONS_21} = await import("../scripts/sheet21.mjs");

test("the Intercessor tables are a RollTable compendium of 14 tables", () => {
  const pack = manifest.packs.find(p => p.name === "tables-21");
  assert.equal(pack.type, "RollTable"); assert.equal(pack.label, "2.2 Intercessor Tables"); assert.equal(pack.path, "packs/tables-21");
  const data = JSON.parse(readFileSync("data/tables-21.json", "utf8")), folder = id => data.folders.find(f => f._id === id).name;
  assert.deepEqual(data.folders.map(f => [f.name, f.type]), [["The Akashic World Fabricator", "RollTable"], ["Random Encounters", "RollTable"]]);
  assert.deepEqual(data.tables.map(t => [folder(t.folder), t.name, t.formula, t.results.length]), [
    ["The Akashic World Fabricator", "Locale (d66)", "1d6*10+1d6", 36], ["The Akashic World Fabricator", "Dominant Contradiction (2d6)", "2d6", 11],
    ["The Akashic World Fabricator", "Esoteric Anomaly (d66)", "1d6*10+1d6", 36], ["The Akashic World Fabricator", "Inhabitants (d66)", "1d6*10+1d6", 36],
    ["The Akashic World Fabricator", "Material (2d6)", "2d6", 11], ["The Akashic World Fabricator", "Reward (d6)", "1d6", 6],
    ["Random Encounters", "Random Encounter · Classification (d6)", "1d6", 4], ["Random Encounters", "What Is It Doing? (d6)", "1d6", 6], ["Random Encounters", "What Does It Want? (d6)", "1d6", 6],
    ["Random Encounters", "Folk Encounter (2d6)", "2d6", 11], ["Random Encounters", "Beast Encounter (d6)", "1d6", 2], ["Random Encounters", "Mundane Beasts (d6)", "1d6", 6],
    ["Random Encounters", "Dragons (d6)", "1d6", 6], ["Random Encounters", "Intra-Int Encounter (d6)", "1d6", 6]]);
  const ids = data.tables.flatMap(t => [t._id, ...t.results.map(r => r._id)]);
  for (const id of ids) assert.match(id, /^[a-z0-9]{16}$/);
  assert.equal(new Set(data.tables.map(t => t._id)).size, data.tables.length);
  const d66 = [1, 2, 3, 4, 5, 6].flatMap(a => [1, 2, 3, 4, 5, 6].map(b => a * 10 + b));
  for (const table of data.tables) {
    assert.equal(new Set(table.results.map(r => r._id)).size, table.results.length, table.name);
    for (const result of table.results) { assert.equal(result.type, "text"); assert.equal(result.weight, 1); assert.ok(result.description.startsWith("<p>") && result.description.length > 8, table.name); }
    if (table.formula === "1d6*10+1d6") assert.deepEqual(table.results.map(r => r.range), d66.map(n => [n, n]), table.name);
    assert.match(table.description, /Rules 2\.2, pp?\.\d+/, table.name);
  }
  const result = (table, roll) => data.tables.find(t => t.name === table).results.find(r => r.range[0] <= roll && roll <= r.range[1]);
  assert.equal(result("Locale (d66)", 11).name, "The corpse of a dead god");
  assert.match(result("Locale (d66)", 32).description, /^<p><strong>An old dragon's eyrie<\/strong>, high up in the clouds\./);
  assert.equal(result("Locale (d66)", 66).name, "A Dialectic Fusion");
  assert.equal(result("Esoteric Anomaly (d66)", 41).name, "Goblin Infestation");
  assert.equal(result("Inhabitants (d66)", 65).name, "Immortals");
  assert.match(result("Dominant Contradiction (2d6)", 7).description, /Class struggle between the workers and the capitalists/);
  assert.match(result("Material (2d6)", 2).description, /grants \+1 HP healed/);
  assert.equal(result("Reward (d6)", 4).name, "A Living Memory-Shard of a Martyr");
  assert.match(result("Random Encounter · Classification (d6)", 2).description, /FOLK/); assert.match(result("Random Encounter · Classification (d6)", 4).description, /BEAST/);
  assert.match(result("Beast Encounter (d6)", 5).description, /A Dragon/);
});

test("the Instant Basic World Being Template (p.110) is two Actors with the printed figures", () => {
  const pack = JSON.parse(readFileSync("data/bestiary-21.json", "utf8")), SYS = "10kswordsfoundry";
  const folder = pack.folders.find(f => f.name === "Templates"); assert.equal(folder.type, "Actor");
  const actors = pack.actors.filter(actor => actor.flags[SYS].template22);
  assert.deepEqual(actors.map(actor => [actor.name, actor.type, actor.folder]), [["Instant Basic World Being (Sidhi 0)", "npc", folder._id], ["Instant Basic World Being (Sidhi 1)", "npc", folder._id]]);
  const printed = [{hp: 7, flame: 1, morale: 4, move: 2, dash: 4, pool: 4}, {hp: 9, flame: 2, morale: 6, move: 3, dash: 6, pool: 6}];
  for (const [index, actor] of actors.entries()) {
    const derived = derive21(actor.system), want = printed[index];
    for (const part of Object.values(derived.parts)) assert.equal(part.max, want.hp, actor.name);
    assert.equal(derived.flameMax, want.flame); assert.equal(actor.system.ardor.max, want.flame); assert.equal(derived.moraleMax, want.morale); assert.equal(actor.system.morale.value, want.morale);
    assert.equal(derived.movement.basic, want.move); assert.equal(derived.movement.dash, want.dash); assert.equal(derived.movement.step, 1); assert.equal(derived.ticks.speed, 4);
    assert.equal(actor.system.cores.phy + actor.system.skills.beastShrine, want.pool); assert.equal(actor.system.cores.mnd + actor.system.skills.dialectics, want.pool);
    assert.match(actor.system.notes, /Rules 2\.2, p\.110/); assert.deepEqual(actor.items, []);
  }
  assert.equal(JSON.parse(readFileSync("data/worldbeings-21.json", "utf8")).items.some(item => /Instant Basic/.test(item.name)), false, "no longer an Item");
});

test("raising an Esoteric Cultivation with XP keeps every Esoteric Cultivation's name", async () => {
  const system = {xp: 20, foundation: 0, esoteric: [{name: "Devil Tiger Blade", value: 1, core: "phy"}, {name: "Great Sage Style", value: 2, core: "spi"}]};
  const updates = [];
  // Foundry rebuilds an array field from what an update holds for it, so a fragment for one entry loses the rest; the stand-in does the same.
  const document = {isOwner: true, toObject: () => ({system: structuredClone(system)}), update: async changes => {
    updates.push(changes);
    for (const [path, value] of Object.entries(changes)) {
      const fragment = /^system\.esoteric\.(\d+)\.(\w+)$/.exec(path);
      if (fragment) system.esoteric = system.esoteric.map((row, index) => index === Number(fragment[1]) ? {name: "", value: 0, core: "spi", [fragment[2]]: value} : {name: "", value: 0, core: "spi"});
      else if (path.startsWith("system.")) system[path.slice(7)] = value;
    }
  }};
  await ACTIONS_21.advanceEso21.call({isEditable: true, document}, null, {dataset: {index: "1"}});
  assert.deepEqual(system.esoteric, [{name: "Devil Tiger Blade", value: 1, core: "phy"}, {name: "Great Sage Style", value: 3, core: "spi"}]);
  assert.equal(system.xp, 11, "3 × the new rating"); assert.ok(Array.isArray(updates[0]["system.esoteric"]), "the whole list is written");
  assert.equal(Object.keys(updates[0]).some(path => /^system\.esoteric\.\d/.test(path)), false);
});
