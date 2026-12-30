import test from "node:test";
import assert from "node:assert/strict";
import * as B from "../scripts/browse.mjs";

const flag = card => ({"10kswordsfoundry": {sect21: card}});
const make = (raw, more = {}) => B.addText(B.describe(raw, {documentName: "Item", uuid: `Item.${raw.name}`, path: ["Folder"], origin: "Pack", labels: {bow: "Bow"}, ...more}), raw.system?.description ?? raw.system?.notes ?? "");
const bow = make({name: "Long Test Bow", type: "weapon", system: {r21: {profile: "bow"}, description: "<p>An arrow &amp; a <strong>bleeding</strong> target.</p>"}});
const cheap = make({name: "Alpha Yantra", type: "technique", flags: flag({job: "Asuri", cultivation: "Test Path", stars: 1, meridian: "heart"}), system: {sect: "Asuri", tags: ["Blaze"]}});
const dear = make({name: "Zeta Yantra", type: "technique", flags: flag({job: "Asuri", cultivation: "Test Path", stars: 4, meridian: "heart"}), system: {sect: "Asuri"}});
const being = make({name: "Test Ogre", type: "worldbeing", system: {sidhi: 3, notes: "Bleeding"}}, {documentName: "Actor"});
const table = make({name: "Test Table", formula: "2d6"}, {documentName: "RollTable"});
const all = [bow, cheap, dear, being, table], ask = more => all.filter(entry => B.matches(entry, {...B.emptyFilters(), ...more})).map(entry => entry.name);

test("every entry lands on the right shelf, and only beings and tables are the GM's", () => {
  assert.deepEqual(all.map(entry => entry.shelf), ["weapons", "technicks", "technicks", "beings", "tables"]);
  assert.deepEqual(all.map(entry => entry.gm), [false, false, false, true, true]);
});
test("words are looked for in names and rules text, and all have to be found", () => {
  assert.deepEqual(ask({words: "bleeding"}), ["Long Test Bow", "Test Ogre"]);
  assert.deepEqual(ask({words: "BLEEDING arrow"}), ["Long Test Bow"]);
  assert.deepEqual(ask({words: "strong"}), [], "markup is not text");
});
test("prefixes narrow a search", () => {
  assert.deepEqual(ask({words: "tag:blaze"}), ["Alpha Yantra"]);
  assert.deepEqual(ask({words: "job:asuri stars:4"}), ["Zeta Yantra"]);
  assert.deepEqual(ask({words: "sidhi:3"}), ["Test Ogre"]);
});
test("shelf, Stars and Job filters combine", () => {
  assert.deepEqual(ask({shelf: "technicks", stars: [1, 4]}), ["Alpha Yantra", "Zeta Yantra"]);
  assert.deepEqual(ask({shelf: "technicks", stars: [4], job: "Asuri"}), ["Zeta Yantra"]);
  assert.deepEqual(ask({shelf: "weapons", job: "Asuri"}), []);
});
test("the list can be put in order without touching the original", () => {
  const before = all.map(entry => entry.name); assert.deepEqual(B.sortEntries([dear, bow, cheap], "name", "").map(entry => entry.name), ["Alpha Yantra", "Long Test Bow", "Zeta Yantra"]);
  assert.equal(B.sortEntries([dear, cheap], "stars", "")[0].name, "Alpha Yantra"); assert.deepEqual(all.map(entry => entry.name), before);
});
test("the excerpt shows the place that was found", () => { assert.match(B.snippet(bow, "bleeding"), /bleeding/i); assert.equal(B.snippet(bow, ""), ""); });
test("what a character cannot have yet says why; what they carry says nothing", () => {
  const poor = {name: "Tester", xp: 0, mag: 5, licenses: [], esoteric: [{name: "Test Path", value: 1}], items: []}, first = B.reachFacts(poor, {first: true}), now = B.reachFacts(poor);
  assert.equal(B.reachBlock(cheap, first), ""); assert.match(B.reachBlock(dear, first), /Test Path/, "Rules 2.1 ask for the Esoteric Cultivation");
  const basic = make({name: "Basic Yantra", type: "technique", flags: flag({job: "Pugilist", basic: true}), system: {sect: "Pugilist"}});
  assert.match(B.reachBlock(basic, now), /Barang/); assert.match(B.reachBlock(basic, B.reachFacts({...poor, items: [{type: "barang", name: "B", sect: "Pugilist", ingested: true}]})), /XP/);
  assert.equal(B.reachBlock(basic, B.reachFacts({...poor, items: [{type: "technique", name: "Basic Yantra", sect: "Pugilist"}]})), "");
  assert.match(B.reachBlock({...bow, price: 50}, now), /you carry/); assert.equal(B.within(being, now), false);
});
