import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {weaponProfile21, weaponCores21, bestWeaponCore21} from "../scripts/rules21.mjs";

const sword = {r21: {profile: "sword"}}, dagger = {r21: {profile: "dagger"}}, axe = {r21: {profile: "axe", affinity: "razor"}};

test("a Sword is rolled with Physique or Motorics and its damage follows the Core rolled (2.2 p.326)", () => {
  const cores = {phy: 2, mot: 5};
  assert.deepEqual(weaponCores21(sword), ["phy", "mot"]);
  assert.equal(weaponProfile21(sword, {cores, core: "phy"}).damage, 3);
  assert.equal(weaponProfile21(sword, {cores, core: "mot"}).damage, 6);
  assert.equal(weaponProfile21(sword, {cores, core: "mot"}).dmgCore, "mot");
  assert.equal(weaponProfile21(sword, {cores}).damage, 3, "with no Core named it still reads as Physique");
});

test("the Core offered first is the weapon's highest, and the Profile's own on a tie", () => {
  assert.equal(bestWeaponCore21(sword, {phy: 2, mot: 5}), "mot");
  assert.equal(bestWeaponCore21(sword, {phy: 5, mot: 2}), "phy");
  assert.equal(bestWeaponCore21(sword, {phy: 3, mot: 3}), "phy");
  assert.equal(bestWeaponCore21(dagger, {phy: 9, mot: 1}), "mot", "a Dagger has one Core");
  assert.equal(bestWeaponCore21(null, {phy: 1, mot: 9}), "phy", "Empty Hand is Physique");
  assert.equal(bestWeaponCore21({weaponType: "melee"}, {phy: 1, mot: 4}), "mot", "an unconfigured melee weapon is a Sword");
});

test("an Affinity adds its Core to the choice", () => {
  assert.ok(weaponCores21(axe).includes("mot"));
  const cores = {phy: 1, mot: 4}, best = bestWeaponCore21(axe, cores);
  assert.equal(best, "mot");
  assert.equal(weaponProfile21(axe, {cores, core: best}).dmgCore, "mot");
});

test("every place that rolls a weapon lets the wielder's Core reach the damage", () => {
  const roll = readFileSync(new URL("../scripts/roll21.mjs", import.meta.url), "utf8"), sheet = readFileSync(new URL("../scripts/sheet21.mjs", import.meta.url), "utf8");
  assert.match(roll, /core: block \? blockCore : null/, "a winning Block deals the damage of the Core it was rolled with");
  assert.match(roll, /name="core">\$\{coreOptions\(previewCore\)\}/, "the attack dialog opens on the weapon's best Core");
  assert.match(roll, /render: followWeapon/, "and follows the weapon when it is changed");
  assert.match(roll, /atkCore = bestWeaponCore21\(/, "Onslaught rolls the weapon's best Core");
  assert.match(sheet, /core: bestWeaponCore21\(item\.system, cores\)/, "the sheet shows the damage for the Core the wielder would use");
});
