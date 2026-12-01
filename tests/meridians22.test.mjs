import test from "node:test";
import assert from "node:assert/strict";
import {MERIDIANS_22, MERIDIAN_KEYS_22, CLOSED_MERIDIAN_KEYS_22, openMeridians22, meridianLayout22, TIMINGS_22, spendFlame21, gainTempFlame22, TEMP_FLAME_MAX_22, OPEN_MERIDIAN_XP_22} from "../scripts/rules21.mjs";

// 0.3.2: Rules 2.2 Meridians (p.202), the Timing Key (p.115) and Temp Flame (p.199). Pure rules; not a live Foundry test.
test("Twelve Meridians: Crown, Heart, Spine and Liver are open at the start; the rest open for 10 XP", () => {
  assert.equal(MERIDIAN_KEYS_22.length, 12);
  assert.deepEqual(openMeridians22({}), ["crown", "heart", "spine", "liver"]);
  assert.deepEqual(CLOSED_MERIDIAN_KEYS_22, ["throat", "solar", "arm", "hand", "navel", "root", "leg", "feet"]);
  assert.deepEqual(openMeridians22({sidhi: 6, meridians22: {arm: true, feet: true, crown: false}}), ["crown", "heart", "spine", "liver", "arm", "feet"], "a Stage opens none; the starting four cannot be closed");
  assert.equal(OPEN_MERIDIAN_XP_22, 10);
  assert.equal(MERIDIANS_22.solar.label, "Solar Plexus");
  assert.deepEqual(Object.keys(TIMINGS_22), ["act", "cast", "install", "on", "reflex", "project", "passive"]);
});

test("Yantras slot one to a Meridian; closed Meridians, doubles and unslotted Yantras are reported", () => {
  const fine = meridianLayout22({}, [{id: "a", name: "Demon Thews", meridian: "liver"}, {id: "b", name: "Old Technick", meridian: ""}]);
  assert.deepEqual([fine.problems, fine.free, fine.unslotted.length, fine.slots.liver.length], [[], 3, 1, 1]);
  assert.equal(fine.rows.find(row => row.key === "liver").yantras[0].name, "Demon Thews");
  const closed = meridianLayout22({}, [{id: "a", name: "Iron Fist", meridian: "arm"}]);
  assert.match(closed.problems[0], /Iron Fist: the Arm Meridian is closed/);
  assert.deepEqual(meridianLayout22({meridians22: {arm: true}}, [{id: "a", name: "Iron Fist", meridian: "arm"}]).problems, []);
  const double = meridianLayout22({}, [{id: "a", name: "One", meridian: "crown"}, {id: "b", name: "Two", meridian: "crown"}]);
  assert.match(double.problems[0], /Crown holds 2 Yantras \(One, Two\); a Meridian takes one/);
  const many = meridianLayout22({}, Array.from({length: 5}, (_, index) => ({id: String(index), name: `Y${index}`, meridian: ""})));
  assert.match(many.problems[0], /5 Yantras have no Meridian chosen and only 4 open Meridians are empty/);
  assert.equal(meridianLayout22({}, [{id: "a", name: "Odd", meridian: "nowhere"}]).unslotted.length, 1, "an unknown Meridian counts as not chosen");
});

test("Temp Flame is spent first, for Burns then Installs; at most 3 is held and the rest is Scorch", () => {
  const burn = spendFlame21({max: 2, burnt: 0, installed: 0}, 0, {burn: 2, temp: 1});
  assert.deepEqual([burn.tempBurn, burn.temp, burn.burnt, burn.added, burn.own], [1, 0, 1, 0, 1]);
  const install = spendFlame21({max: 1, burnt: 0, installed: 0}, 0, {burn: 1, install: 2, temp: 2});
  assert.deepEqual([install.tempBurn, install.tempInstall, install.temp, install.burnt, install.installed, install.scorch], [1, 1, 0, 0, 1, 0]);
  const all = spendFlame21({max: 1, burnt: 1, installed: 0}, 0, {burn: 1, temp: 3});
  assert.deepEqual([all.temp, all.burnt, all.scorch, all.own], [2, 1, 0, 0], "no own Flame spent: nothing toward Self-Flame, no Scorch");
  assert.equal(TEMP_FLAME_MAX_22, 3);
  assert.deepEqual(gainTempFlame22(0, 1), {temp: 1, scorch: 0});
  assert.deepEqual(gainTempFlame22(2, 2), {temp: 3, scorch: 1});
  assert.deepEqual(gainTempFlame22(3, 2), {temp: 3, scorch: 2});
});
