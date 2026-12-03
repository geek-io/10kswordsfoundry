// 0.3.19: Rules 2.2 Refining, Foundation and Self-Negation (pp.198–201).
import test from "node:test";
import assert from "node:assert/strict";
import {REFINE_SOURCES_22, REFINE_KEYS_22, refineGain22, refineBlock22, spendXp22, ascension22} from "../scripts/refine22.mjs";

test("refining sources as printed (pp.200–201)", () => {
  assert.equal(REFINE_KEYS_22.length, 14);
  assert.deepEqual(["lowShard", "highShard", "supremeShard", "lowChunk", "highChunk", "supremeChunk"].map(key => [REFINE_SOURCES_22[key].xp, REFINE_SOURCES_22[key].price]),
    [[1, 100000], [2, 200000], [3, 300000], [8, 1600000], [16, 3200000], [24, 4200000]]);
  assert.deepEqual(["minorPill", "minorCore", "greaterPill", "greaterCore", "place", "treasure", "rareTreasure"].map(key => REFINE_SOURCES_22[key].xp), [1, 3, 5, 15, 5, 10, 20]);
  assert.deepEqual(refineGain22("highShard", {count: 3}), {xp: 6, price: 600000, count: 3});
  assert.deepEqual(refineGain22("custom", {count: 4, xp: 7}), {xp: 7, price: 0, count: 1});
  assert.throws(() => refineGain22("nope"));
});

test("where Magicite can be refined", () => {
  assert.equal(refineBlock22("lowShard", {where: "sanctuary"}), "");
  assert.match(refineBlock22("lowShard", {where: "home", fuelSkipped: true}), /Fuel/);
  assert.equal(refineBlock22("lowShard", {where: "home"}), "");
  assert.match(refineBlock22("lowShard", {where: "street"}), /Refinery/);
  assert.equal(refineBlock22("minorPill", {where: "street"}), "", "only Magicite needs a Refinery");
});

test("spent XP becomes Foundation; the Ascension Threshold (p.199)", () => {
  assert.deepEqual(spendXp22({xp: 12, foundation: 40}, 10), {"system.xp": 2, "system.foundation": 50});
  assert.throws(() => spendXp22({xp: 3}, 4), /costs 4 XP/);
  const ready = ascension22({sidhi: 0, foundation: 50});
  assert.deepEqual([ready.ready, ready.next.stage, ready.months, ready.cost], [true, 1, 1, 10000]);
  const short = ascension22({sidhi: 1, foundation: 120});
  assert.deepEqual([short.ready, short.short, short.cost], [false, 30, 20000]);
  assert.equal(ascension22({sidhi: 6, foundation: 5000}).next, null);
});

test("Refine and Self-Negation against stand-ins", async () => {
  const {refine22, ascend22} = await import("../scripts/refine22.mjs");
  const said = [], answers = [];
  const before = {foundry: globalThis.foundry};
  globalThis.foundry = {applications: {api: {DialogV2: {prompt: async () => answers.shift()}}}, documents: {ChatMessage: {create: async m => { said.push(m); return m; }, getSpeaker: () => ({})}}};
  try {
    const source = {xp: 0, foundation: 45, sidhi: 0, mag: 2000, savings: 15000, econ22: {skipped: {fuel: true}}};
    const actor = {name: "Raura", toObject: () => ({system: structuredClone(source)}), async update(changes) { for (const [key, value] of Object.entries(changes)) source[key.replace("system.", "")] = value; return true; }};
    answers.push({key: "lowShard", count: 1, xp: 0, where: "home", buy: false, from: "mag"});
    await assert.rejects(() => refine22(actor), /Fuel/);
    answers.push({key: "lowShard", count: 2, xp: 0, where: "session", buy: false, from: "mag"});
    await refine22(actor);
    assert.deepEqual([source.xp, source.mag], [2, 1000], "2 XP, Refinery session 1,000♄");
    answers.push({key: "minorCore", count: 1, xp: 0, where: "sanctuary", buy: false, from: "mag"});
    await refine22(actor);
    assert.equal(source.xp, 5);
    for (const [key, value] of Object.entries(spendXp22(source, 5))) source[key.replace("system.", "")] = value;
    assert.deepEqual([source.xp, source.foundation], [0, 50], "5 XP spent: Foundation reaches Sidhi 1");
    answers.push("savings");
    await ascend22(actor);
    assert.deepEqual([source.sidhi, source.savings], [1, 5000]);
    assert.match(said.at(-1).content, /Perversion/);
  } finally { globalThis.foundry = before.foundry; }
});
