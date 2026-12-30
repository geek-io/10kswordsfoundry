import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync, readdirSync} from "node:fs";
import {itemInk, itemKind, tagChips} from "../scripts/ink-item-view.mjs";
import {dialogTip, DIALOG_TIPS} from "../scripts/ink-tips.mjs";
import {inkCard, inkDialog, actorJob} from "../scripts/ink-skin.mjs";
import {weaponProfile21} from "../scripts/rules21.mjs";

const read = path => readFileSync(new URL(`../${path}`, import.meta.url), "utf8");
const files = readdirSync(new URL("../templates/item-sheet/", import.meta.url)), sheet = files.map(name => read(`templates/item-sheet/${name}`)).join("\n");
const figure = (ink, label) => ink.figures.find(entry => entry.label === label)?.value;

test("the new Item sheet still has every 2.2 and 2.1 field and button of the 0.3.30 sheet", () => {
  const before = JSON.parse(read("tests/fixtures/item-controls-0.3.30.json"));
  for (const name of before.fields) assert.ok(sheet.includes(`name="${name}"`), name);
  for (const action of before.buttons) assert.ok(sheet.includes(`data-action="${action}"`), action);
  assert.doesNotMatch(sheet, /apCost|attackPool|defensePool|damageType|system\.category|system\.cultivations/, "nothing from Rules 2.0.3 is asked for");
});

test("every field and button on the Item sheet explains itself", () => {
  for (const file of files) { const text = read(`templates/item-sheet/${file}`);
    for (const [tag] of text.matchAll(/<(?:label|button)\b(?:[^>"]|"[^"]*")*>/g)) assert.match(tag, /data-tooltip="/, `${file}: ${tag.slice(0, 100)}`); }
});

test("a weapon opens on its figures: its bearer's damage, or the formula when nobody holds it", () => {
  const system = {tags: "2.2, Asuri, GREAT, Weapon", source: "A book, p.1", rarity: "prestige", magCost: 5000, quantity: 1, r21: {profile: "longgun", capacity: 36, rate: 3, weight: 1}}, cores = {mot: 5, phy: 2};
  const held = itemInk({type: "weapon", system, profile: weaponProfile21(system, {cores}), owned: true}), loose = itemInk({type: "weapon", system, profile: weaponProfile21(system)});
  assert.equal(figure(held, "Damage"), "7"); assert.equal(figure(loose, "Damage"), "MOT + 2"); assert.equal(figure(held, "Range"), "100 m"); assert.equal(figure(held, "Capacity"), "36"); assert.equal(figure(held, "Price"), "5,000♄");
  assert.equal(figure(held, "Quantity"), undefined); assert.equal(held.job, "Asuri", "a Job named in its tags gives the colours"); assert.deepEqual(held.chips, ["Asuri", "GREAT"]); assert.equal(held.rarity, "Prestige");
});

test("Yantras, armor, consumables and stacks show what matters in play", () => {
  const magick = {burnArdor: 1, installArdor: 0, mantra: "KADMA", mudra: "Wisdom", mudraHands: 2, r21: {castTime: "2", potency: 3}};
  const now = itemInk({type: "magick", system: magick, cast: {castTime: 2, opposed: false, demand: 1}}), first = itemInk({type: "magick", system: magick, first: true});
  assert.equal(figure(now, "Check"), "Demand 1"); assert.equal(figure(now, "Potency"), undefined); assert.equal(figure(first, "Potency"), "3"); assert.ok(now.lines.includes("Mudra: Wisdom, both hands"));
  const armor = itemInk({type: "fashion", system: {ardor: 1, r21: {morale: -1}}, coverage: [{label: "Head", value: 2}, {label: "Torso", value: 4}, {label: "Left Leg", value: 0}]});
  assert.equal(figure(armor, "Soak"), "2–4"); assert.equal(figure(armor, "Flame"), "+1"); assert.equal(figure(armor, "Morale"), "−1"); assert.ok(armor.lines.includes("Covers Head 2, Torso 4."));
  const use = {enabled: true, health: 1, tempFlame: 2};
  assert.ok(itemInk({type: "gear", system: {consumable: use}}).lines[0].includes("heals 1 HP, gives 2 Temp Flame")); assert.ok(!itemInk({type: "gear", system: {consumable: use}, first: true}).lines[0].includes("Temp Flame"));
  assert.equal(figure(itemInk({type: "ammunition", system: {quantity: 15}}), "Rounds"), "15"); assert.equal(figure(itemInk({type: "gear", system: {quantity: 0}}), "Quantity"), "0");
  assert.equal(itemKind("job"), "Class"); assert.deepEqual(tagChips({tags: "2.1, Barang, Asuri,, Rope", sect: "Asuri"}, "Barang"), ["Rope"]);
});

test("chat cards and the system's dialogs get the look, others are left alone", () => {
  const node = classes => { const set = new Set(classes); return {classList: {add: (...names) => names.forEach(name => set.add(name)), remove: (...names) => names.forEach(name => set.delete(name))}, set, dataset: {}}; };
  const saved = globalThis.game, actor = {items: {contents: [{type: "barang", system: {sect: "Nezha", ingested: true}}]}}; globalThis.game = {actors: new Map([["a1", actor]])};
  try {
    const card = node(["r21-chat"]), message = {...node(["chat-message"]), querySelectorAll: () => [card]}, plain = {...node([]), querySelectorAll: () => []};
    inkCard({speaker: {actor: "a1"}}, message); inkCard({}, plain);
    assert.ok(card.set.has("tenk-chat")); assert.equal(card.dataset.job, "Nezha"); assert.ok(message.set.has("tenk-message")); assert.equal(plain.set.size, 0); assert.equal(actorJob(null), "");
    const dialog = {...node(["swords-attack-dialog"]), querySelectorAll: () => []}, foreign = {...node(["other"]), querySelectorAll: () => []};
    inkDialog({options: {classes: ["swords-attack-dialog"]}}, dialog); inkDialog({options: {classes: ["other"]}}, foreign);
    assert.ok(dialog.set.has("tenk-dialog") && !dialog.set.has("swords-attack-dialog")); assert.deepEqual([...foreign.set], ["other"]);
  } finally { globalThis.game = saved; }
});

test("every dialog field that is not a tick box has a tip of its own", () => {
  const names = new Set();
  for (const folder of ["scripts", "scripts/r21"]) for (const file of readdirSync(new URL(`../${folder}/`, import.meta.url))) {
    if (!/(21|22)\.mjs$/.test(file) || /discovery/.test(file)) continue;
    for (const [tag, name] of read(`${folder}/${file}`).matchAll(/<(?:select|input|textarea)\b[^>]*?name="([\w-]+)"[^>]*>/g)) if (!/checkbox|radio/.test(tag)) names.add(name);
  }
  assert.ok(names.size > 40); for (const name of names) assert.ok(DIALOG_TIPS[name], `${name} needs a tip`);
  assert.equal(dialogTip("pick2"), DIALOG_TIPS.pick); assert.equal(dialogTip("somethingNew"), ""); assert.ok(dialogTip("somethingNew", true));
});

test("2.2 weapons print the ranges the rules use (2.2 p.327)", () => {
  const data = JSON.parse(read("data/weapons-21.json")), list = Array.isArray(data) ? data : data.items ?? data.entries; let seen = 0;
  for (const item of list) { const printed = item.system.description.match(/· (\d+) m ·/)?.[1]; if (!printed) continue; seen++; assert.equal(Number(printed), weaponProfile21(item.system).range, item.name); }
  assert.ok(seen > 40);
});
