// 0.3.18: Rules 2.2 Fatigue and Endurance (pp.260–261), Sleepless Soul (p.101), the Bintang Sign-Loft (p.249), Dragon-Kick (p.316).
import test from "node:test";
import assert from "node:assert/strict";
import {FATIGUE_22, clampFatigue22, laborThreshold22, laborLevels22, addLabor22, restFatigue22, fatiguePenalty22, awakeDemand22, breathSeconds22, drinkLimit22,
  fatigueCollapse22, loseMorale22, endure22} from "../scripts/endurance22.mjs";
import {stateModifiers, CONDITIONS_21} from "../scripts/rules21.mjs";

test("Fatigue Levels from labor: the allowance, −1 per hour past it, at most 6", () => {
  assert.equal(FATIGUE_22.max, 6);
  assert.equal(laborThreshold22({phy: 2, adamance: 1, manualLabor: 2}), 3, "PHYS + Adamance");
  assert.equal(laborThreshold22({phy: 1, adamance: 1, manualLabor: 4}), 4, "or Manual Labor, whichever is higher");
  assert.deepEqual([3, 4, 6].map(hours => laborLevels22(hours, 3)), [0, 1, 3]);
  assert.deepEqual(addLabor22({fatigue: 0, labor: 2, hours: 3, threshold: 3}), {labor: 5, gained: 2, fatigue: 2, capped: false});
  assert.deepEqual(addLabor22({fatigue: 1, labor: 5, hours: 1, threshold: 3}), {labor: 6, gained: 1, fatigue: 2, capped: false}, "only the new hours count");
  assert.equal(addLabor22({fatigue: 5, labor: 0, hours: 9, threshold: 3}).fatigue, 6);
  assert.deepEqual([-2, 3, 9].map(clampFatigue22), [0, 3, 6]);
});

test("rest, Sleepless Soul and the Dragon-Kick", () => {
  assert.equal(restFatigue22(5), 0);
  assert.equal(restFatigue22(5, {partial: true}), 4, "Bintang Sign-Loft: 1 Level");
  assert.equal(fatiguePenalty22(4, {sleepless: 2}), 2);
  assert.equal(fatiguePenalty22(4, {ignore: true}), 0);
});

test("staying awake, breath and drink", () => {
  assert.deepEqual([12, 24, 47, 48, 72].map(awakeDemand22), [0, 1, 1, 2, 3]);
  assert.equal(breathSeconds22(3), 90);
  assert.equal(drinkLimit22({phy: 2, adamance: 1}), 3);
});

test("the collapse: Fatigue brings the pool to 0 or lower", () => {
  assert.equal(fatigueCollapse22(0, 2), true);
  assert.equal(fatigueCollapse22(-1, 2), true);
  assert.equal(fatigueCollapse22(1, 2), false, "dice left");
  assert.equal(fatigueCollapse22(-3, 2), false, "it was 0 or lower without the Fatigue");
  assert.equal(fatigueCollapse22(0, 0), false);
  assert.deepEqual(loseMorale22({value: 3, barrier: 1}), {barrier: 0, value: 3, fromBarrier: 1});
  assert.deepEqual(loseMorale22({value: 3, barrier: 0}), {barrier: 0, value: 2, fromBarrier: 0});
  assert.deepEqual(endure22({labor: "4", awake: -2}), {labor: 4, awake: 0, drinks: 0, ignoreFatigue: false});
});

test("Check modifiers: Fatigue cap, Dragon-Kick, asset items, Hungover", () => {
  const base = {cores: {}, skills: {}, assets: [], conditions21: {}};
  const fatigue = mods => mods.parts.find(part => part.fatigue);
  assert.equal(fatigue(stateModifiers({...base, fatigue: 9})).value, -6);
  assert.equal(stateModifiers({...base, fatigue: 3, endure22: {ignoreFatigue: true}}).total, 0);
  assert.equal(stateModifiers({...base, fatigue: 3}, {assets: [{key: "sleeplessSoul", stars: 2}]}).total, -1, "Sleepless Soul from an Asset item");
  assert.ok(CONDITIONS_21.hangover);
  assert.equal(stateModifiers({...base, conditions21: {hangover: true}}).total, -1);
  assert.equal(stateModifiers({...base, fatigue: 2, conditions21: {hangover: true, samadhi: true}}).total, 2, "Samadhi ignores both");
});

test("Labor, Rest and a collapsing Check against stand-ins", async () => {
  const {labor22, rest22, drink22} = await import("../scripts/endurance22.mjs");
  const {rollCheck21} = await import("../scripts/roll21.mjs");
  const {derive21} = await import("../scripts/rules21.mjs");
  const said = [], answers = [];
  const before = {foundry: globalThis.foundry, game: globalThis.game};
  globalThis.game = {time: {worldTime: 0}, user: {isGM: true}, users: {contents: []}, settings: {get: () => "publicroll"}};
  globalThis.foundry = {applications: {api: {DialogV2: {prompt: async () => answers.shift(), confirm: async () => true}}},
    documents: {ChatMessage: {create: async m => { said.push(m); return m; }, getSpeaker: () => ({})}},
    dice: {Roll: class { constructor(formula) { this.formula = formula; } async evaluate() { this.dice = [{results: [{result: 1, active: true}]}]; this.total = 1; return this; }
      async toMessage(data) { said.push({content: data.flavor}); return data; } }}};
  try {
    const source = {cores: {phy: 1, mot: 1, wit: 1, mnd: 1, spi: 1, voc: 1}, skills: {adamance: 1, manualLabor: 0}, sidhi: 0, conditions21: {}, fatigue: 0, scorch: 0,
      ardor: {max: 1, burnt: 0, installed: 0}, morale: {value: 2, barrier: 0}, parts: {head: {damage: 0}}, econ22: {housing: "bintang"}, endure22: {labor: 0, awake: 0, drinks: 0, ignoreFatigue: false}};
    const actor = {name: "Raura", isOwner: true, uuid: "Actor.x", get system() { const s = structuredClone(source); s.r21 = derive21(s, []); return s; }, toObject: () => ({system: structuredClone(source)}),
      items: {contents: []},
      async update(changes) { for (const [key, value] of Object.entries(changes)) { const path = key.replace(/^system\./, "").split("."); let node = source; while (path.length > 1) node = node[path.shift()] ??= {}; node[path[0]] = structuredClone(value); } return true; }};
    answers.push(5); await labor22(actor);
    assert.deepEqual([source.endure22.labor, source.fatigue], [5, 3], "allowance 2 (PHYS 1 + Adamance 1)");
    answers.push({core: "phy", skill: "", demand: 1, adjustment: 0, fact: false, social: false, fullBelly: false});
    await rollCheck21(actor, {core: "phy"});
    assert.deepEqual([source.morale.value, source.parts.head.damage], [1, 1], "PHYS 1 − 3 Fatigue: 1 Morale and 1 Head damage");
    assert.ok(said.some(m => /Fatigue collapse/.test(m.content ?? "")));
    source.endure22.drinks = 2; await drink22(actor);
    assert.equal(source.conditions21.drunk, true, "3rd drink past PHYS + Adamance 2");
    await rest22(actor);
    assert.deepEqual([source.fatigue, source.endure22.labor, source.endure22.drinks, source.conditions21.drunk], [2, 0, 0, false], "Bintang: only 1 Level");
  } finally { globalThis.foundry = before.foundry; globalThis.game = before.game; }
});
