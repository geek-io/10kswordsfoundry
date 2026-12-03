// 0.3.22: Rules 2.2 Glean (p.299, premise p.303) and Conviction as a social Project (p.301).
import test from "node:test";
import assert from "node:assert/strict";
import {GLEAN_METHODS_22, GLEAN_DEFENSES_22, gleanSucceeds22} from "../scripts/glean22.mjs";
import {convictionStep22, PURPOSES21} from "../scripts/social-rules21.mjs";
import {CULTIVATIONS_21} from "../scripts/rules21.mjs";

test("Glean methods and defenses (p.299)", () => {
  assert.deepEqual([GLEAN_METHODS_22.interaction.core, GLEAN_METHODS_22.interaction.skill, GLEAN_METHODS_22.interaction.opposed], ["wit", "spitInTheFace", true]);
  assert.deepEqual([GLEAN_METHODS_22.premise.core, GLEAN_METHODS_22.premise.skill, GLEAN_METHODS_22.premise.demand], ["mnd", "dialectics", 2]);
  for (const key of GLEAN_DEFENSES_22) assert.ok(CULTIVATIONS_21[key], key);
  for (const row of Object.values(GLEAN_METHODS_22)) if (row.skill) assert.ok(CULTIVATIONS_21[row.skill], row.skill);
  assert.deepEqual([gleanSucceeds22(3, 2), gleanSucceeds22(2, 2), gleanSucceeds22(1, 2)], [true, false, false], "ties go to the target");
});

test("Conviction: total Strikes over the Limit (p.301)", () => {
  assert.deepEqual([PURPOSES21.heldToFirm.project.checks, PURPOSES21.firmToHeart.project.checks], [2, 4]);
  assert.deepEqual(convictionStep22({initStrikes: 3, defStrikes: 4, checkNo: 1, limit: 2}), {initTotal: 3, defTotal: 4, final: false, success: false});
  assert.deepEqual(convictionStep22({priorInit: 3, priorDef: 4, initStrikes: 5, defStrikes: 2, checkNo: 2, limit: 2}), {initTotal: 8, defTotal: 6, final: true, success: true});
  assert.equal(convictionStep22({priorInit: 4, priorDef: 2, initStrikes: 1, defStrikes: 3, checkNo: 2, limit: 2}).success, false, "a tie goes to the target");
});

function standIns({dice = () => 6, prompts = []} = {}) {
  const messages = [], flags = {};
  globalThis.game = {settings: {get: () => "publicroll"}, user: {isGM: true}, users: {contents: [{id: "gm", isGM: true}]}, messages: {get contents() { return messages; }}};
  const wrap = data => ({...data, id: `m${messages.length}`, flags: data.flags ?? {}, getFlag: (scope, key) => data.flags?.[scope]?.[key], isOwner: true});
  globalThis.foundry = {applications: {api: {DialogV2: {prompt: async () => prompts.shift(), confirm: async () => true}}},
    documents: {ChatMessage: {create: async data => { const m = wrap(data); messages.push(m); return m; }, getSpeaker: () => ({})}},
    dice: {Roll: class { constructor(formula) { this.formula = formula; } async evaluate() { const n = Number(/^(\d+)d6/.exec(this.formula)?.[1] ?? 0); this.dice = [{results: Array.from({length: n}, () => ({result: dice(), active: true}))}]; this.total = n; return this; }
      async toMessage(data) { const m = wrap({content: data.flavor, flags: data.flags}); messages.push(m); return m; } }}};
  return {messages, flags};
}

test("Interaction Glean against stand-ins: roll, resist, reveal", async () => {
  const before = {foundry: globalThis.foundry, game: globalThis.game, fromUuid: globalThis.fromUuid, canvas: globalThis.canvas};
  try {
    const prompts = [{method: "interaction", core: "wit", skill: "espionage", demand: 2, adjustment: 0}, {skill: "stillness", adjustment: -2}, {pick: "a0", other: ""}];
    const {messages} = standIns({prompts});
    const {derive21} = await import("../scripts/rules21.mjs");
    const make = (name, source, uuid) => ({name, uuid, isOwner: true, testUserPermission: () => true, toObject: () => ({system: structuredClone(source)}),
      get system() { const s = structuredClone(source); s.r21 = derive21(s, []); return s; }, items: {contents: []}});
    const asra = make("Asrajela", {cores: {wit: 3}, skills: {spitInTheFace: 2}, conditions21: {}, parts: {}}, "Actor.a");
    const tano = make("Mang Tano", {cores: {wit: 1}, skills: {stillness: 1}, conditions21: {}, parts: {}, attachments: [{text: "My contractor doesn't pay me enough", strength: 1}]}, "Actor.t");
    globalThis.fromUuid = async uuid => ({"Actor.a": asra, "Actor.t": tano})[uuid] ?? null;
    globalThis.canvas = {tokens: {controlled: [{actor: tano}]}};
    const {glean22, resistGlean22, revealGlean22} = await import("../scripts/glean22.mjs");
    const card = await glean22(asra);
    assert.equal(card.flags["10kswordsfoundry"].glean22.strikes, 5, "WIT 3 + Spit 2, all 6s");
    const result = await resistGlean22(card);
    assert.equal(result.flags["10kswordsfoundry"].glean22result.success, true, "WIT 1 + Stillness 1 − 2 = 0 dice");
    const reveal = await revealGlean22(result);
    assert.match(reveal.content, /My contractor doesn&#39;t pay me enough|My contractor doesn't pay me enough/);
    assert.ok(reveal.whisper.includes("gm"));
    await assert.rejects(() => resistGlean22(card), /already been resisted/);
    assert.equal(messages.length, 3);
  } finally { Object.assign(globalThis, before); }
});

test("A Held → Firm conviction Project over two Checks against stand-ins", async () => {
  const before = {foundry: globalThis.foundry, game: globalThis.game, fromUuid: globalThis.fromUuid, canvas: globalThis.canvas};
  try {
    const cgm = (project = "") => ({project, topic: "My contractor is exploiting me", purpose: "heldToFirm", approach: "charisma", leverage: 1, disposition: "neutral", mob: 0, emotion: "", materialShift: false, shaky: false, adjustment: 0});
    const defend = {roles: {}, opposeExtra: 0, alignExtra: 0, mobStatic: false, adjustment: 0};
    const prompts = [cgm(), defend];
    const {messages} = standIns({prompts});
    const {derive21} = await import("../scripts/rules21.mjs");
    const flags = {};
    const asra = {name: "Asrajela", uuid: "Actor.a", isOwner: true, toObject: () => ({system: {}}), items: {contents: []},
      get system() { const s = {cores: {voc: 2}, skills: {cultOfPersonality: 2}, conditions21: {}, parts: {}}; s.r21 = derive21(s, []); return s; },
      getFlag: (scope, key) => flags[key], setFlag: async (scope, key, value) => { flags[key] = structuredClone(value); }};
    const tano = {name: "Mang Tano", uuid: "Actor.t", isOwner: true, toObject: () => ({system: {attachments: [], morale: {value: 3}}}), items: {contents: []},
      get system() { const s = {cores: {spi: 1}, skills: {stillness: 1}, conditions21: {}, parts: {}, morale: {value: 3}}; s.r21 = derive21(s, []); return s; }};
    globalThis.fromUuid = async uuid => ({"Actor.a": asra, "Actor.t": tano})[uuid] ?? null;
    globalThis.canvas = {tokens: {controlled: [{actor: tano}]}};
    const {changeGodsMind21, defend21, convictionStatus22} = await import("../scripts/social21.mjs");
    const first = await changeGodsMind21(asra);
    const data = first.flags["10kswordsfoundry"].cgm21;
    assert.deepEqual([data.checkNo, data.limit, data.priorInit], [1, 2, 0]);
    assert.equal(flags.projects22.length, 1);
    prompts.unshift(cgm(data.projectId));
    await assert.rejects(() => changeGodsMind21(asra), /has not been defended/);
    const r1 = (await defend21(first)).flags["10kswordsfoundry"].cgm21result;
    assert.deepEqual([r1.final, r1.success, r1.initTotal], [false, false, data.strikes], "the Project goes on after Check 1");
    prompts.push(cgm(data.projectId), defend);
    const second = await changeGodsMind21(asra);
    assert.deepEqual([second.flags["10kswordsfoundry"].cgm21.checkNo, second.flags["10kswordsfoundry"].cgm21.priorInit], [2, r1.initTotal]);
    const r2 = (await defend21(second)).flags["10kswordsfoundry"].cgm21result;
    assert.equal(r2.final, true);
    assert.equal(r2.success, r2.initTotal > r2.defTotal);
    const status = convictionStatus22(flags.projects22[0]);
    assert.equal(status.active, false);
    assert.match(status.statusLabel, r2.success ? /Convinced/ : /Not convinced/);
    void messages;
  } finally { Object.assign(globalThis, before); }
});
