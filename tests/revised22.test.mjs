// 0.3.12: the revised Rules 2.2 printing (December 2026). Pure rules and catalog data.
import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {AIM_DICE_22, aimDice22, ktbDamage22, ktbLanding22, recovery22, flashCost22, blockNeedsSpecial22, MANEUVERS_21, PROFILES} from "../scripts/rules21.mjs";

const items = file => { const data = JSON.parse(readFileSync(new URL(`../data/${file}`, import.meta.url))); return Array.isArray(data) ? data : data.items; };

test("revised 2.2 KILL THE BUDDHA numbers (p.231)", () => {
  assert.deepEqual({...AIM_DICE_22}, {controlled: 2, torso: 0, limb: -1, head: -3});
  assert.deepEqual([aimDice22("torso"), aimDice22("rarm"), aimDice22("lleg"), aimDice22("head"), aimDice22("head", true)], [0, -1, -1, -3, 2]);
  assert.deepEqual([ktbDamage22(4, 0), ktbDamage22(4, 1), ktbDamage22(4, 3)], [0, 4, 6]);
  assert.deepEqual([ktbLanding22("head"), ktbLanding22("head", true)], ["head", "random"]);
  assert.equal(blockNeedsSpecial22({ranged: true, distance: 10, reach: 1}), true);
  assert.equal(blockNeedsSpecial22({ranged: true, distance: 2, reach: 1}), false);
  assert.equal(blockNeedsSpecial22({ranged: false, distance: 10, reach: 1}), false);
});

test("revised 2.2 Ticks numbers (p.24-25): Recovery and the cost of a Flash", () => {
  assert.deepEqual([recovery22(5), recovery22(5, false), recovery22(2)], [5, 3, 3]);
  assert.deepEqual([flashCost22(0), flashCost22(1), flashCost22(2), flashCost22(-4)], [0, 1, 2, 0]);
});

test("revised 2.2 Maneuvers (p.230) and Profile ranges (p.327)", () => {
  assert.equal(MANEUVERS_21.control.aimed, true);
  assert.deepEqual([MANEUVERS_21.control.defCore, MANEUVERS_21.control.defSkill], ["mot", "thewsSinews"]);
  assert.match(MANEUVERS_21.control.text, /-1d against a Limb and -3d against the Head/);
  assert.equal(MANEUVERS_21.feint.altCore, "voc");
  assert.deepEqual([PROFILES.bow.range, PROFILES.crossbow.range, PROFILES.longgun.range], [50, 30, 100]);
});

test("revised 2.2 catalogs: Demon God Brew at d66 [6][6], and nothing left of the item it replaced", () => {
  const goods = items("goods-21.json");
  const brew = goods.find(item => item.name === "Demon God Brew");
  assert.ok(brew);
  assert.equal(brew.system.source, "Rules 2.2, p.317");
  assert.deepEqual([brew.system.magCost, brew.system.r21.weight, brew.system.consumable.enabled, brew.system.consumable.flashReset], [66, 0.1, true, true]);
  assert.match(brew.system.description, /d66: \[6\]\[6\]/);
  assert.equal(goods.filter(item => /d66: \[6\]\[6\]/.test(item.system.description) && item.system.source === brew.system.source).length, 1);
  assert.equal(goods.some(item => item.system.consumable?.flashReset && item !== brew), false);
});
