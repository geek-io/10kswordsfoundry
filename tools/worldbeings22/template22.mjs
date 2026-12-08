// The Instant Basic World Being Template (Rules 2.2 p.110) as Actors for the Bestiary compendium (0.3.24): one at Sidhi 0 and one
// at Sidhi 1, in the folder "Templates" of data/bestiary-21.json. The printed figures are checked against the sheet's own rules.
// Run it after gen_bestiary.mjs (which keeps these Actors). Idempotent.     Usage: node tools/worldbeings22/template22.mjs
import {createHash} from 'node:crypto';
import {readFileSync, writeFileSync} from 'node:fs';
import assert from 'node:assert/strict';
import {derive21, CULTIVATIONS_21, CORE_KEYS, PART_KEYS} from '../../scripts/rules21.mjs';
const SYSTEM = '10kswordsfoundry', NAME = 'Instant Basic World Being';
const uid = (...parts) => createHash('sha1').update(parts.join('|')).digest('hex').slice(0, 16);
const bestiary = JSON.parse(readFileSync('data/bestiary-21.json', 'utf8'));
const folder = {_id: uid('folder', 'bestiary-21', 'Templates'), name: 'Templates', folder: null, type: 'Actor', sorting: 'm', sort: -100000, color: null};
// p.110: Parts HP 7 / 9 · Flame 1 / 2 · Morale 4 / 6 · Speed 4 · Move 2m / 3m · Dash 4m / 6m · Step 1m; 4d / 6d general Checks.
const PRINTED = [{sidhi: 0, hp: 7, flame: 1, morale: 4, move: 2, dash: 4, pool: 4}, {sidhi: 1, hp: 9, flame: 2, morale: 6, move: 3, dash: 6, pool: 6}];
const actors = PRINTED.map((printed, order) => {
  const rating = printed.pool / 2; // a general Check is Core + Cultivation: 2 + 2 = 4d, 3 + 3 = 6d
  const system = {sidhi: printed.sidhi, cores: Object.fromEntries(CORE_KEYS.map(key => [key, rating])), skills: Object.fromEntries(Object.keys(CULTIVATIONS_21).map(key => [key, rating])), esoteric: [],
    parts: Object.fromEntries(PART_KEYS.map(key => [key, {damage: 0, hpBonus: 0, soakBase: 0, soakLost: 0}])), ardor: {max: printed.flame, burnt: 0, installed: 0},
    moraleBonus: 0, morale: {value: printed.morale}, moveBonus: 0, notes: ''};
  system.moraleBonus = printed.morale - derive21(system).moraleMax;
  const derived = derive21(system);
  assert.equal(derived.parts.torso.max, printed.hp); assert.equal(derived.flameMax, printed.flame); assert.equal(derived.moraleMax, printed.morale);
  assert.equal(derived.movement.basic, printed.move); assert.equal(derived.movement.dash, printed.dash); assert.equal(derived.movement.step, 1); assert.equal(derived.ticks.speed, 4);
  system.notes = `<p><strong>${NAME}</strong> ✦ template · Sidhi ${printed.sidhi}</p>`
    + '<p><em>Use below as an instant basic world being template, and add a Basic Job to it with a d66.</em></p>'
    + `<p><strong>Printed (Sidhi 0 / Sidhi 1):</strong> Parts HP 7 / 9 · Flame 1 / 2 · Morale 4 / 6 · Speed 4 · Move 2m / 3m · Dash 4m / 6m · Step 1m.</p>`
    + "<p><strong>Pools:</strong> 4d / 6d general Checks; 5d / 7d for the Job's OJT Cultivation and Job Weapon.</p>"
    + "<p><strong>Loadout:</strong> Common Work Tool or Sidearm (2–3 dmg; State/Guard WBs wear Soak 1–2 vest/coat) + the Job's Yantra internalized and active.</p>"
    + `<p><strong>Rules 2.2, p.110.</strong> Every Core and Cultivation is ${rating}, so any Check rolls ${printed.pool}d. To finish it: drag in a Basic Job's Barang and Yantra (2.2 Barang and 2.2 Job Yantras, folder "Basic Jobs"), `
    + `raise the Job's Cultivation by one for the ${printed.pool + 1}d pool, and add a work tool or sidearm and a vest or coat from the market compendiums.</p>`;
  const name = `${NAME} (Sidhi ${printed.sidhi})`;
  return {_id: uid('template22', 'actor', name), name, type: 'npc', img: 'icons/svg/mystery-man.svg', folder: folder._id, sort: order * 1000, system, items: [], effects: [],
    prototypeToken: {name, actorLink: false}, flags: {[SYSTEM]: {template22: {page: 110, sidhi: printed.sidhi}, rules21: {pack: 'bestiary-21'}}}};
});
bestiary.folders = [...bestiary.folders.filter(f => f._id !== folder._id), folder];
bestiary.actors = [...bestiary.actors.filter(actor => !actor.flags?.[SYSTEM]?.template22), ...actors];
assert.equal(new Set(bestiary.actors.map(a => a._id)).size, bestiary.actors.length);
writeFileSync('data/bestiary-21.json', JSON.stringify(bestiary, null, 1) + '\n');
console.log(`${actors.length} template Actors (${actors.map(a => `${a.name}: Morale bonus ${a.system.moraleBonus}`).join('; ')}).`);
