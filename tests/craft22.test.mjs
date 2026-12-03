// 0.3.21: Rules 2.2 Projects (p.26) and Crafting (pp.342–343).
import test from "node:test";
import assert from "node:assert/strict";
import {defaultLimit22, projectGain22, advanceProject22, projectShare22, newProject22} from "../scripts/project22.mjs";
import {MATERIALS_22, MOD_TIERS_22, WORK_22, WEAPON_MOD_TIERS_22, ARMOR_MOD_TIERS_22, craftPlan22, craftChanges22} from "../scripts/craft22.mjs";
import {WEAPON_MODS_21, ARMOR_MODS_21} from "../scripts/rules21.mjs";

test("Projects: Goal, Limit and excess Strikes (p.26)", () => {
  assert.deepEqual([6, 8, 12].map(defaultLimit22), [4, 5, 7]);
  assert.deepEqual([projectGain22(1, 2), projectGain22(2, 2), projectGain22(5, 2)], [0, 1, 4]);
  let p = newProject22({name: "Pill", demand: 2, goal: 6, limit: 3, id: "x"});
  p = advanceProject22(p, 4); assert.deepEqual([p.progress, p.checks, p.status], [3, 1, "active"]);
  p = advanceProject22(p, 1); assert.deepEqual([p.progress, p.status], [3, "active"]);
  p = advanceProject22(p, 2); assert.deepEqual([p.progress, p.checks, p.status], [4, 3, "ended"]);
  assert.equal(projectShare22(p), 4 / 6);
  assert.equal(advanceProject22(newProject22({goal: 4, limit: 3, demand: 2, id: "y"}), 6).status, "done", "1 + 4 excess");
});

test("Crafting tables (pp.342–343)", () => {
  assert.deepEqual(Object.values(MATERIALS_22).map(m => m.cost), [0, 50, 250, 2000, 3000, 5000]);
  assert.deepEqual(Object.values(MOD_TIERS_22).map(t => t.cost), [0, 250, 1500, 4000, null]);
  assert.deepEqual(Object.values(WORK_22).map(w => [w.duration, w.goal, w.limit, w.demand]), [["1 hour", 4, 3, 2], ["1 day", 6, 4, 2], ["1 day", 8, 5, 3], ["3 days", 12, 6, 4]]);
  for (const key of Object.keys(WEAPON_MOD_TIERS_22)) assert.ok(WEAPON_MODS_21[key], key);
  for (const key of Object.keys(ARMOR_MOD_TIERS_22)) assert.ok(ARMOR_MODS_21[key], key);
  assert.equal(Object.keys(ARMOR_MOD_TIERS_22).length, Object.keys(ARMOR_MODS_21).length, "every armor Mod is priced");
});

test("Crafting Cost and the work", () => {
  const make = craftPlan22({basePrice: 125, material: "dragonsteel", mods: [{key: "great"}, {key: "blaze"}], salvage: 100});
  assert.equal(make.cost, 63 + 2000 + 0 + 1500 - 100);
  assert.equal(make.work, WORK_22.fitStandard, "the most demanding row");
  assert.equal(make.burn, 1);
  const refit = craftPlan22({basePrice: 125, refit: true, mods: [{key: "precise"}]});
  assert.deepEqual([refit.cost, refit.work], [250, WORK_22.fitMundane]);
  assert.deepEqual([craftPlan22({basePrice: 50}).cost, craftPlan22({basePrice: 50}).work], [25, WORK_22.makeItem]);
  const graded = craftPlan22({refit: true, grade: "divine"});
  assert.deepEqual([graded.cost, graded.burn, graded.work], [5000, 2, WORK_22.fitApex]);
  assert.match(craftPlan22({refit: true, grade: "immortal"}).blocked[0], /Immortal/);
  assert.match(craftPlan22({refit: true, mods: [{key: "almighty"}]}).blocked[0], /Not craftable/);
  assert.match(craftPlan22({refit: true, mods: [{key: "piercing"}]}).blocked[0], /by hand/);
  assert.equal(craftPlan22({kind: "armor", refit: true, mods: [{key: "magnetic"}]}).cost, 4000);
  assert.deepEqual(craftChanges22({mods: [{key: "blaze"}], grade: "refined", material: "noosteel"}),
    {"system.r21.mods.blaze": true, "system.r21.grade": "refined", "flags.10kswordsfoundry.material22": "noosteel"});
  assert.deepEqual(craftChanges22({kind: "armor", mods: [{key: "silent"}]}), {"system.r21.mod": "silent"});
});

test("Rolling a craft Project to completion against stand-ins", async () => {
  const {rollProject22, addProject22} = await import("../scripts/project22.mjs");
  const {finishCraft22} = await import("../scripts/craft22.mjs");
  const {derive21} = await import("../scripts/rules21.mjs");
  const before = {foundry: globalThis.foundry, game: globalThis.game}, said = [];
  globalThis.game = {settings: {get: () => "publicroll"}};
  globalThis.foundry = {applications: {api: {DialogV2: {prompt: async () => ({core: "mnd", skill: "manualLabor", bonus: "0"})}}},
    documents: {ChatMessage: {create: async m => { said.push(m); return m; }, getSpeaker: () => ({})}},
    dice: {Roll: class { constructor(formula) { this.formula = formula; } async evaluate() { const n = Number(/^(\d+)d6/.exec(this.formula)?.[1] ?? 1); this.dice = [{results: Array.from({length: n}, () => ({result: 6, active: true}))}]; this.total = 6; return this; }
      async toMessage(data) { said.push({content: data.flavor}); return data; } }}};
  try {
    const flags = {}, updates = [];
    const sword = {id: "w1", name: "Sword", type: "weapon", update: async changes => { updates.push(changes); return changes; }};
    const source = {cores: {mnd: 2}, skills: {manualLabor: 2}, sidhi: 0, conditions21: {}, fatigue: 0, scorch: 0, parts: {}};
    const actor = {name: "Raura", flags, get system() { const s = structuredClone(source); s.r21 = derive21(s, []); return s; }, items: {contents: [sword], get: id => id === "w1" ? sword : null},
      getFlag: (scope, key) => flags[key], setFlag: async (scope, key, value) => { flags[key] = value; }};
    await addProject22(actor, {id: "p1", name: "Refit Sword", kind: "craft", core: "mnd", skill: "manualLabor", demand: 2, goal: 4, limit: 3, duration: "1 hour", progress: 0, checks: 0, status: "active",
      apply: {itemId: "w1", make: false, changes: {"system.r21.mods.precise": true}}});
    const onDone = (a, p) => finishCraft22(a, p);
    const first = await rollProject22(actor, "p1", {onDone});
    assert.deepEqual([first.status, first.progress, first.checks], ["active", 3, 1], "MND 2 + Manual Labor 2, four 6s vs Demand 2: 1 + 2 excess");
    assert.equal(updates.length, 0);
    const second = await rollProject22(actor, "p1", {onDone});
    assert.deepEqual([second.status, second.progress], ["done", 6]);
    assert.deepEqual(updates, [{"system.r21.mods.precise": true}], "the finished refit is applied to the item");
    await assert.rejects(() => rollProject22(actor, "p1", {onDone}), /finished/);
  }
  finally { globalThis.foundry = before.foundry; globalThis.game = before.game; }
});
