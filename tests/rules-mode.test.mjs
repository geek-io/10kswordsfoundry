import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {createHash} from "node:crypto";

// 2.1 mode keeps the 2.0.3 material out of sight. Static checks plus a minimal Foundry stand-in; not a live Foundry test.
const read = path => readFileSync(new URL(`../${path}`, import.meta.url), "utf8");
const manifest = JSON.parse(read("system.json"));
let mode = "2.1";
const module203 = JSON.parse(read("modules/10kswords-203/module.json"));
const asPacks = (packageName, list) => list.map(pack => ({collection: `${packageName}.${pack.name}`, documentName: pack.type, visible: true, metadata: {label: pack.label, packageName},
  getIndex: async () => [{_id: "x", name: `${pack.name} item`, type: "gear", system: {}}]}));
const packs = [...asPacks("10kswordsfoundry", manifest.packs), ...asPacks(module203.id, module203.packs)];
globalThis.game = {settings: {get: () => mode}, items: {contents: []}, packs, user: {}};

const {isItem20, hiddenItem20, rulesItems, notice203, MODULE_203, isLegacyPack20, keepsRules20, pinExistingWorld20, registerRulesSetting} = await import("../scripts/rules-version.mjs");
const {libraryEntries, clearLibraryCache} = await import("../scripts/library-service.mjs");
const {CORES} = await import("../scripts/rules21.mjs");

test("the eight 2.0.3 compendia are recognised by their label, and only those", () => {
  const legacy = packs.filter(isLegacyPack20).map(pack => pack.collection.split(".")[1]).toSorted();
  assert.deepEqual(legacy, ["grimoire-traits", "jobs", "non-sect-items", "sect-equipment", "sect-licenses", "sect-magicks", "sect-technicks", "worldbeing-traits"]);
  assert.equal(packs.length - legacy.length, 27, "fourteen 2.2 compendia and thirteen 2.1 ones");
  assert.equal(isLegacyPack20({metadata: {label: "My Homebrew · Rules 2.0.3", packageName: "world"}}), false, "a world's own pack is never hidden");
  assert.equal(isLegacyPack20(null), false);
});

test("the Compendium Browser leaves the 2.0.3 catalogs out under 2.1 and lists them under 2.0.3", async () => {
  mode = "2.1"; clearLibraryCache();
  const under21 = (await libraryEntries()).rows.map(row => row.source);
  assert.equal(under21.length, 12); assert.ok(!under21.some(label => /2\.0\.3/.test(label)));
  mode = "2.0"; clearLibraryCache();
  assert.equal((await libraryEntries()).rows.length, 20);
});

test("the 2.1 sheet shows the 2.1 rulebook's own picture on each Core (pp.28-29), in the printed colour", () => {
  assert.match(read("scripts/sheet21.mjs"), /icon: `systems\/10kswordsfoundry\/assets\/cores21\/\$\{key\}\.png`/);
  // The first palette entries of each PNG are not reliable to parse here; the files are checked for presence and distinctness.
  const sums = Object.keys(CORES).map(key => createHash("md5").update(readFileSync(new URL(`../assets/cores21/${key}.png`, import.meta.url))).digest("hex"));
  assert.equal(new Set(sums).size, 6, "six different pictures, one per Core key");
  assert.deepEqual(Object.keys(CORES), ["phy", "mot", "mnd", "wit", "voc", "spi"]);
  assert.match(read("templates/sheet/self.hbs"), /data-action="check21" data-core="\{\{key\}\}" aria-label="Roll \{\{label\}\}"[^>]*><img src="\{\{icon\}\}" alt="">/);
});

test("2.0.3-only parts of the sheets are tagged and hidden only in 2.1 mode", () => {
  const item = read("templates/item.hbs"), actor = ["mast", "self", "violence", "gear", "licenses", "identity", "downtime", "notes"].map(name => read(`templates/sheet/${name}.hbs`)).join("\n"), css = read("styles/rules21.css");
  assert.match(item, /<section class="sheet-body\{\{#if rules21\}\} rules21-mode\{\{\/if\}\}">/);
  for (const legend of ["Upgrade", "Affinity \\(optional\\)", "Attack profile", "Optional enhancement", "Special Abilities"]) assert.match(item, new RegExp(`<fieldset data-rules20[^>]*><legend>${legend}</legend>`));
  assert.match(item, /<section data-rules20><h2>Mods<\/h2>/);
  for (const name of ["system.slots", "system.armor", "system.attackPool", "system.defensePool", "system.consumable.apCost"]) assert.match(item, new RegExp(`<label data-rules20>[^<]*<(?:input|select)[^>]*name="${name.replaceAll(".", "\\.")}"`));
  for (const kept of ["Rules \\{\\{rulesLabel\\}\\} · Weapon", "Ammo", "Gear Slot", "Ability costs", "Area Template", "Equipping"]) assert.match(item, new RegExp(`<fieldset(?! data-rules20)[^>]*><legend>${kept}</legend>`), `${kept} stays`);
  assert.match(css, /\.swords \.sheet-body\.rules21-mode \[data-rules20\]\{display:none !important;\}/);
  assert.doesNotMatch(actor, /2\.0\.3 Job|2\.0\.3 sheet|2\.0\.3 catalog/);
  assert.match(actor, /\{\{#if licenses\}\}/, "the Licenses list shows only when the character still carries 2.0.3 License items");
  assert.match(read("scripts/sidebar-tools.mjs"), /hiddenPack\(pack\)/);
});

test("new worlds start on Rules 2.1; a world already running 2.0.3 by default is kept on it", async () => {
  const saved = globalThis.game;
  let registered, written = null;
  const world = (stored, actors, extra = {}) => { written = null; globalThis.game = {user: {id: "gm", isGM: true}, users: {activeGM: {id: "gm"}}, actors: {size: actors}, items: {size: 0},
    settings: {register: (system, key, data) => { registered = data; }, set: async (system, key, value) => { written = value; }, storage: new Map([["world", {getSetting: () => stored}]])}, ...extra}; };
  try {
    world(undefined, 0, {data: {actors: [], items: []}}); registerRulesSetting();
    assert.equal(registered.default, "2.1"); assert.deepEqual(Object.keys(registered.choices), ["2.1", "2.1-book"], "2.0.3 is retired: a new world is not offered it");
    globalThis.ui = {notifications: {info: () => {}}};
    assert.equal(await pinExistingWorld20(), false, "a new, empty world takes the 2.1 default"); assert.equal(written, null);
    world(undefined, 3); assert.equal(await pinExistingWorld20(), true); assert.equal(written, "2.0", "characters and no stored choice: it was a 2.0.3 world");
    world({key: "10kswordsfoundry.rulesVersion", value: "2.1"}, 3); assert.equal(await pinExistingWorld20(), false, "a stored choice is never touched"); assert.equal(written, null);
    world(undefined, 3, {user: {id: "p1", isGM: false}}); assert.equal(await pinExistingWorld20(), false, "only the active GM writes");
    assert.deepEqual([keepsRules20(false, 1), keepsRules20(true, 1), keepsRules20(false, 0)], [true, false, false]);
  } finally { globalThis.game = saved; delete globalThis.ui; }
});

test("0.3.27: the 2.0.3 compendiums are a module of their own, and the system carries 2.2 and 2.1 only", () => {
  assert.equal(module203.id, MODULE_203); assert.equal(module203.packs.length, 8); assert.equal(module203.version, manifest.version);
  assert.ok(module203.packs.every(pack => pack.system === "10kswordsfoundry" && /Rules 2\.0\.3$/.test(pack.label)));
  assert.ok(manifest.packs.every(pack => pack.name.endsWith("-21") ? pack.label.startsWith("2.2 ") : pack.name.startsWith("rules21-") && pack.label.startsWith("2.1 ")));
  assert.deepEqual(module203.relationships.systems.map(row => row.id), ["10kswordsfoundry"]);
  for (const pack of module203.packs) {
    const text = read(`modules/10kswords-203/data/${pack.name}.json`), items = JSON.parse(text).items;
    assert.ok(items.length && items.every(isItem20), `${pack.name}: every entry names the 2.0.3 rulebook, which is how 2.2 recognises it`);
    assert.doesNotMatch(text, /Compendium\.10kswordsfoundry\./, "links point at the module");
  }
  for (const pack of manifest.packs.filter(pack => pack.name.endsWith("-21"))) {
    const data = JSON.parse(read(`data/${pack.name}.json`)), docs = data.items ?? data.actors?.flatMap(actor => actor.items) ?? [];
    for (const doc of docs ?? []) { assert.equal(isItem20(doc), false, doc.name); assert.doesNotMatch(String(doc.system?.source ?? ""), /2\.1/, `${pack.name}: ${doc.name}`); }
  }
});

test("0.3.27: 2.0.3 Items are kept but neither shown nor counted under 2.2", () => {
  const old = {name: "Old", type: "weapon", system: {source: "Rules 2.0.3, p.100", equipped: true}}, now = {name: "New", type: "weapon", system: {source: "Rules 2.2, p.320"}}, own = {name: "Mine", type: "gear", system: {}};
  const actor = {items: {contents: [old, now, own]}}, saved = globalThis.game;
  mode = "2.1"; assert.deepEqual(rulesItems(actor), [now, own]); assert.equal(hiddenItem20(old), true); assert.equal(hiddenItem20(own), false);
  mode = "2.0"; assert.deepEqual(rulesItems(actor), [old, now, own]); assert.equal(hiddenItem20(old), false);
  const warned = []; globalThis.ui = {notifications: {warn: text => warned.push(text)}};
  try {
    const modules = new Map(); globalThis.game = {...saved, user: {isGM: true}, modules};
    assert.equal(notice203(), true); assert.match(warned[0], /module\.json/);
    modules.set(MODULE_203, {active: false}); assert.equal(notice203(), true); assert.match(warned[1], /Manage Modules/);
    modules.set(MODULE_203, {active: true}); assert.equal(notice203(), false);
    mode = "2.1"; modules.clear(); assert.equal(notice203(), false, "a 2.2 world is never asked for it");
  } finally { globalThis.game = saved; delete globalThis.ui; }
});

test("0.3.27: Cultures carry the 2.2 d66 numbers and text (pp.80-92); Truths are gone", () => {
  const items = JSON.parse(read("data/options-21.json")).items, kind = name => items.filter(item => item.flags["10kswordsfoundry"].option21?.kind === name), code = item => item.flags["10kswordsfoundry"].option21.codes[0];
  const cultures = kind("culture"); assert.equal(cultures.length, 36); assert.equal(kind("truth").length, 0); assert.equal(kind("alignment").length, 10);
  assert.equal(new Set(cultures.map(code)).size, 36); for (const item of cultures) assert.match(code(item), /^[1-6][1-6]$/);
  const by = Object.fromEntries(cultures.map(item => [code(item), item.name]));
  assert.deepEqual([by[11], by[13], by[21], by[36], by[45], by[46], by[55], by[66]], ["Ragaan", "Munese", "Kemrese", "Razrunan", "Bidaran", "Nunukian", "Vatuan", "Hokou"]);
});
