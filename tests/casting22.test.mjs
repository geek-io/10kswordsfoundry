import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";

// Rules 2.2 Casting Magick (pp.281-282): the pure rules, checked against the shipped Job Yantras.
const {mudraCount22, castLine22, castProfile22, castTick22, castingState22, castReady22, castCheck22, castCost22, counterResult22, breaksCasting22, castingMove22, PUSH_FLAME_22} = await import("../scripts/casting22.mjs");
const catalog = JSON.parse(readFileSync(new URL("../data/sects-21.json", import.meta.url), "utf8")).items.filter(item => item.type === "magick");
const magick = name => catalog.find(item => item.name === name);

test("Cast Time, Mudras and the kind of Check come from the printed card", () => {
  assert.deepEqual([mudraCount22("Heaven → Wisdom → Dragon"), mudraCount22("Wisdom"), mudraCount22(""), mudraCount22("Heaven -> Earth")], [3, 1, 1, 2]);
  assert.equal(castLine22("<p>Cast: MND + BLACK SORCERY vs. Dodge</p><p>Mantra: X</p>"), "MND + BLACK SORCERY vs. Dodge");
  assert.equal(castLine22("<p>Cast: HRT + ASTRAL · Mantra: RA DIT YA</p>"), "HRT + ASTRAL");
  const fulm = castProfile22(magick("Fulm"));
  assert.deepEqual([fulm.castTime, fulm.opposed, fulm.versus, fulm.mudras, fulm.burn, fulm.install], [1, true, "Dodge", 2, 0, 0]);
  const flux = castProfile22(magick("Flux"));
  assert.deepEqual([flux.castTime, flux.opposed, flux.conditional, flux.versus, flux.demand, flux.install], [1, false, true, "PHYS + THEWS", 3, 1], "DEMAND = three Mudras; \"(or vs. PHYS + THEWS)\" is offered, not assumed");
  const balm = castProfile22(magick("Balm"));
  assert.deepEqual([balm.line, balm.opposed, balm.demand, balm.burn], ["HRT + WHITE SORCERY", false, 2, 1], "a card without the Cast: label");
  assert.equal(castProfile22(magick("Solace")).versus, "HRT + STILLNESS if unwilling");
  const sage = castProfile22(magick("Great Sage Equal to Heaven"));
  assert.deepEqual([sage.castTime, sage.demand], [2, 7]);
  const ritual = castProfile22(magick("Oryeline"));
  assert.deepEqual([ritual.castTime, ritual.ritual], [0, "1 Hour"], "a Ritual lists its time instead of Ticks");
  assert.equal(castProfile22(magick("Ing Kung Dharani")).ritual, "8 Hours");
  assert.equal(castProfile22(magick("Digital Devil Overclock")).reflex, true);
  for (const item of catalog) { const profile = castProfile22(item); assert.ok(profile.ritual || profile.castTime >= 1, item.name); assert.ok(profile.demand >= 1, item.name); }
  assert.equal(catalog.filter(item => castProfile22(item).opposed).length, 11, "eleven of the 43 Magicks print a Check against the target");
  // An older item without a 2.2 Timing uses its own Cast Time field.
  assert.equal(castProfile22({system: {r21: {castTime: "3"}, mudra: ""}}).castTime, 3);
});

test("the Cast Tick, the Check, the cost and what breaks a cast", () => {
  assert.equal(castTick22(5, 2), 7, "a Cast Time 2 Magick begun on Tick 5 resolves on Tick 7 (p.281)");
  const state = castingState22({casting: {itemId: "m1", castTick: 7, startTick: 5}});
  assert.deepEqual(state, {active: true, itemId: "m1", castTick: 7, startTick: 5});
  assert.equal(castingState22({casting: {itemId: "", charges: 2}}).active, false);
  assert.deepEqual([castReady22(state, 6), castReady22(state, 7), castReady22(state, null), castReady22({castTick: 0}, 3)], [false, true, true, true]);
  assert.deepEqual(castCheck22(2, 3), {success: false, strikes: 2, demand: 3, short: 1}); assert.equal(castCheck22(3, 3).success, true);
  const profile = {burn: 1, install: 2};
  assert.deepEqual([castCost22(profile), castCost22(profile, {push: true}), castCost22(profile, {fizzle: true})], [{burn: 1, install: 2}, {burn: 1 + PUSH_FLAME_22, install: 2}, {burn: 0, install: 0}]);
  assert.deepEqual([counterResult22(2, 3, profile), counterResult22(3, 3, profile)], [{unravels: true, burn: 3}, {unravels: false, burn: 0}], "the countermagicker must win; the required Flame burns anyway");
  assert.deepEqual(["trueDamage", "stunned", "hand", "silenced", "cut"].map(breaksCasting22), [true, true, true, true, false]);
  assert.deepEqual([castingMove22(3), castingMove22(4), castingMove22(0)], [1, 2, 0]);
});
