import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync, readdirSync} from "node:fs";

// Rules 2.1 beside 2.2 (0.3.28): one world setting chooses the rules files, the sheet template and the compendiums. Not a live Foundry test.
class Base {}
globalThis.foundry = {applications: {api: {HandlebarsApplicationMixin: B => B, ApplicationV2: Base}, sheets: {ActorSheetV2: Base, ItemSheetV2: Base}}, utils: {}};
let mode = "2.1";
const manifest = JSON.parse(readFileSync("system.json", "utf8"));
const pack = (packageName, name, label) => ({collection: `${packageName}.${name}`, documentName: "Item", visible: true, metadata: {label, packageName}, getIndex: async () => [{_id: "x", name, type: "gear", system: {}}]});
globalThis.game = {settings: {get: () => mode}, items: {contents: []}, user: {}, packs: manifest.packs.map(p => pack("10kswordsfoundry", p.name, p.label))};
const V = `?v=${manifest.version}`, load = path => import(`../scripts/${path}.mjs${V}`);
const version = await load("rules-version"), {derive21, rulesNow} = await load("ruleset"), windows = await load("ruleset-windows");
const rules22 = await load("rules21"), rules21 = await load("r21/rules21"), {libraryEntries, clearLibraryCache} = await load("library-service");

test("a world that stored “2.1” before 0.3.28 keeps playing 2.2; Rules 2.1 has a value of its own", () => {
  for (const [stored, book, family, first, label] of [["2.1", "2.2", true, false, "2.2"], ["2.1-book", "2.1", true, true, "2.1"], ["2.0", "2.0", false, false, "2.0.3"]]) {
    mode = stored; assert.deepEqual([version.rulesVersion(), version.usesRules21(), version.plays21(), version.rulesLabel()], [book, family, first, label]);
  }
  mode = "2.1";
});

test("the same character follows each book: Part HP, Flame and Speed", () => {
  const system = {cores: {phy: 3, mot: 3, mnd: 3, wit: 4, voc: 2, spi: 2}, skills: {}, sidhi: 1, parts: {}, ardor: {max: 4}, assets: []};
  mode = "2.1"; const now = derive21(structuredClone(system), []); assert.equal(rulesNow(), rules22);
  mode = "2.1-book"; const before = derive21(structuredClone(system), []); assert.equal(rulesNow(), rules21);
  assert.deepEqual([now.parts.torso.max, before.parts.torso.max], [9, 11], "5 + PHYS + Sidhi (2.2 p.54) against 7 + PHYS + Sidhi");
  assert.deepEqual([now.flameMax, before.flameMax], [2, 4], "1 + Sidhi (2.2 p.54) against 3 + Sidhi (2.1 p.90)");
  mode = "2.1";
});

test("every button on the sheet has a handler, looked up by the setting when pressed", () => {
  mode = "2.1-book"; assert.equal(windows.ACTIONS_21.openMeridian22(), undefined, "a 2.2-only button does nothing under 2.1"); mode = "2.1";
  const shared = readFileSync("scripts/sheets.mjs", "utf8");
  for (const file of readdirSync("templates/sheet")) for (const [, action] of readFileSync(`templates/sheet/${file}`, "utf8").replaceAll(/data-action="\{\{#if [^}]+\}\}(\w+)\{\{else\}\}(\w+)\{\{\/if\}\}"/g, 'data-action="$1" data-action="$2"').matchAll(/data-action="(\w+)"/g)) assert.ok(action in windows.ACTIONS_21 || new RegExp(`\\b${action}\\b`).test(shared), `${file}: ${action} has a handler`);
});

test("each rulebook lists only its own compendiums", async () => {
  const labels = async value => { mode = value; clearLibraryCache(); return (await libraryEntries()).rows.map(row => row.source); };
  const now = await labels("2.1"), before = await labels("2.1-book");
  assert.ok(now.length && now.every(label => label.startsWith("2.2 "))); assert.ok(before.length && before.every(label => label.startsWith("2.1 ")));
  mode = "2.0"; assert.equal(version.hiddenPack(pack("10kswordsfoundry", "rules21-sects", "2.1 Sects")), true);
  for (const value of ["2.1", "2.1-book", "2.0"]) { mode = value; assert.equal(version.hiddenPack(pack("world", "mine", "2.1 Homebrew")), false, "a world's own pack is never hidden"); }
  mode = "2.1";
});

test("everything the 2.1 book uses fits the shared data model", () => {
  for (const table of ["PROFILES", "ASSETS_21", "GRIPS", "WEAPON_MODS_21", "SIDHI_REALMS", "PARTS", "CORES", "CULTIVATIONS_21", "ARMOR_MODS_21", "AFFINITIES_21", "GRADES_21"])
    for (const key of Object.keys(rules21[table])) assert.ok(key in rules22[table], `${table}.${key}`);
  assert.deepEqual(Object.keys(rules21.CONDITIONS_21).filter(key => !(key in rules22.CONDITIONS_21)), ["encumbered"]);
  assert.match(readFileSync("scripts/data-models.mjs", "utf8"), /\[\.\.\.Object\.keys\(CONDITIONS_21\),"encumbered"\]/);
});

test("the 2.1 rules files never reach for a 2.2 one, and nothing shared imports one set past the switch", () => {
  for (const name of readdirSync("scripts/r21")) {
    const source = readFileSync(`scripts/r21/${name}`, "utf8");
    assert.doesNotMatch(source, /from "\.\.\/\w[\w-]*22\.mjs/, name);
    assert.doesNotMatch(source, /from "\.\.\/(rules|roll|swords|sheet|technick|assets|chat|discovery|import|options|scorch|social|exchange)21\.mjs/, name);
    assert.doesNotMatch(source, /["'`](sects|sect-gear|weapons|armor|consumables|accessories|ammunition|assets|barang|goods|options)-21["'`]/, `${name} reads the 2.1 compendiums`);
  }
  for (const name of ["documents", "equipment", "sheets", "system", "sidebar-tools", "item-creator"])
    assert.doesNotMatch(readFileSync(`scripts/${name}.mjs`, "utf8"), /["']\.\/(rules|roll|swords|sheet|assets|chat|discovery|social|exchange)21\.mjs/, name);
});

test("fixes made since 0.2.50 are in the 2.1 set too", () => {
  const sword = {r21: {profile: "sword"}}, cores = {phy: 2, mot: 5};
  assert.equal(rules21.bestWeaponCore21(sword, cores), "mot"); assert.equal(rules21.weaponProfile21(sword, {cores, core: "mot"}).damage, 6);
  const tired = {fatigue: 2, assets: []}, soul = [{key: "sleeplessSoul", stars: 2}];
  assert.equal(rules21.stateModifiers(tired).total, -2); assert.equal(rules21.stateModifiers(tired, {assets: soul}).total, 0, "Sleepless Soul as an Asset item");
  assert.match(readFileSync("scripts/r21/sheet21.mjs", "utf8"), /"system\.esoteric": list\.map/, "paying XP keeps every Esoteric Cultivation's name");
});
