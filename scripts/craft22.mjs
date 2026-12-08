// Rules 2.2 pp.342–343 Crafting: a Project to make or refit a Weapon or Armor piece. Cost = half the base item's price
// (rounded up) + Material + fitted Mods − salvage; the work is the most demanding row of "Do the Work".
import {WEAPON_MODS_21, ARMOR_MODS_21, GRADES_21, spendFlame21} from "./rules21.mjs?v=0.3.25";
import {newProject22, addProject22} from "./project22.mjs?v=0.3.25";
import {escapeHTML} from "./resolution.mjs?v=0.3.25";

const int = value => Math.trunc(Number(value) || 0);
const SYSTEM = "10kswordsfoundry";

export const MATERIALS_22 = Object.freeze({
  base: {label: "Base", cost: 0, text: "Local steel, wood, horn, hide or cloth."},
  warCeramic: {label: "War Ceramic", cost: 50, text: "Fired plates and cutting teeth set into a backing; a broken tile can be replaced on its own."},
  heavenlySilk: {label: "Heavenly Silk", cost: 250, text: "Fine, bullet-resistant cloth: discreet armor, slings, cords and whips."},
  dragonsteel: {label: "Dragonsteel", cost: 2000, text: "Metal fused from dead dragons' scales; holds a keen edge, can be worked into fine scales."},
  noosteel: {label: "Noosteel", cost: 3000, text: "Conducts thought along its length: noetic lanceheads, the inner bands of helms."},
  numenweave: {label: "Numenweave", cost: 5000, text: "Akasha Spider thread: a whip and grip, or a gauntlet jointed at every finger, woven in one piece."}
});
export const MATERIAL_KEYS_22 = Object.freeze(Object.keys(MATERIALS_22));

/** p.343 Fit the Mods: cost per Mod (per point of rating) and the extra requirement. Rule-Breakers are not craftable. */
export const MOD_TIERS_22 = Object.freeze({
  light: {label: "Mundane — Light", cost: 0, work: "fitMundane", needs: "Manual Labor ✦✦ or Machine Physics ✦✦"},
  heavy: {label: "Mundane — Heavy", cost: 250, work: "fitMundane", needs: "Machine Physics ✦✦✦ (or a workshop / Loom)"},
  standard: {label: "Thaumaturgical — Standard", cost: 1500, work: "fitStandard", burn: 1, needs: "a relevant Esoteric Cultivation ✦✦✦ + 1 looted exotic component + burn ✹"},
  apex: {label: "Thaumaturgical — Apex", cost: 4000, work: "fitApex", burn: 2, needs: "an Esoteric Cultivation ✦✦✦✦ + 1 Minor Beast Core or Spirit Relic + burn ✹✹"},
  breaker: {label: "Rule-Breaker", cost: null, work: null, needs: "Not craftable: only on Prestige Job Gear, Divine / Immortal Relics or Yantras"}
});
export const WEAPON_MOD_TIERS_22 = Object.freeze({
  doublehand: "light", concealable: "light", great: "light", worn: "light",
  auto: "heavy", colossal: "heavy", precise: "heavy", cover: "heavy", wall: "heavy", smashing: "heavy", visceral: "heavy",
  blaze: "standard", shock: "standard", toxic: "standard", holy: "standard", focus: "standard", ritual: "standard", thundering: "standard",
  noetic: "apex", almighty: "breaker", unblockable: "breaker", undodgeable: "breaker"
});
export const ARMOR_MOD_TIERS_22 = Object.freeze({
  silent: "light", breakaway: "light", sheathe: "light", reinforced: "heavy", featherweight: "standard", mourningLacquer: "standard", retributiveScript: "apex", magnetic: "apex"
});
/** p.343 Do the Work. */
export const WORK_22 = Object.freeze({
  fitMundane: {label: "Fit or replace 1 Mundane Mod", duration: "1 hour", goal: 4, limit: 3, demand: 2, rank: 1},
  makeItem: {label: "Make a Mundane Weapon or Armor piece", duration: "1 day", goal: 6, limit: 4, demand: 2, rank: 2},
  fitStandard: {label: "Fit 1 Thaumaturgical Mod (Standard)", duration: "1 day", goal: 8, limit: 5, demand: 3, rank: 3},
  fitApex: {label: "Fit 1 Thaumaturgical Mod (Apex) / Refine Grade", duration: "3 days", goal: 12, limit: 6, demand: 4, rank: 4}
});
/** p.342 Grade upgrades. Immortal cannot be crafted by Desire Realm hands. */
export const GRADE_STEPS_22 = Object.freeze({
  refined: {from: "", cost: 1000, burn: 1, needs: "a Refinery or Loom, 1,000♄ of Magicite dust, burn ✹"},
  divine: {from: "refined", cost: 5000, burn: 2, needs: "a Master artisan, a looted Beast Core or Spiritual Treasure, 5,000♄, burn ✹✹"}
});
export const AFFINITY_CHANGE_22 = Object.freeze({tier: "standard", text: "Changing a weapon's Affinity takes a Mod slot and costs as a Standard Thaumaturgical Mod."});

export const modTier22 = (kind, key) => (kind === "armor" ? ARMOR_MOD_TIERS_22 : WEAPON_MOD_TIERS_22)[key] ?? null;

/**
 * The design's price and work. `mods` are [{key, rating}] being fitted; `refit` charges only Mods and Material (p.342).
 * Returns {cost, parts, work, burn, needs, blocked}.
 */
export function craftPlan22({kind = "weapon", basePrice = 0, material = "base", mods = [], grade = "", refit = false, salvage = 0, affinity = false} = {}) {
  const parts = [], needs = [], blocked = [];
  let burn = 0, work = refit ? null : WORK_22.makeItem;
  const harder = row => { if (row && (!work || row.rank > work.rank)) work = row; };
  if (!refit) parts.push({label: "Half the base price (rounded up)", cost: Math.ceil(Math.max(0, int(basePrice)) / 2)});
  const mat = MATERIALS_22[material] ?? MATERIALS_22.base;
  if (mat.cost) parts.push({label: `Material: ${mat.label}`, cost: mat.cost});
  for (const {key, rating = 1} of mods) {
    const tierKey = modTier22(kind, key), tier = MOD_TIERS_22[tierKey];
    const label = (kind === "armor" ? ARMOR_MODS_21[key]?.label : String(WEAPON_MODS_21[key] ?? "").split(" — ")[0]) || key;
    if (!tier) { blocked.push(`${label}: not on the p.343 Mod table; price it by hand.`); continue; }
    if (tierKey === "breaker") { blocked.push(`${label}: ${tier.needs}.`); continue; }
    parts.push({label: `${label} (${tier.label}${int(rating) > 1 ? ` × ${int(rating)}` : ""})`, cost: tier.cost * Math.max(1, int(rating))});
    needs.push(`${label}: ${tier.needs}`); burn += tier.burn ?? 0; harder(WORK_22[tier.work]);
  }
  if (affinity) { const tier = MOD_TIERS_22.standard; parts.push({label: "Change Affinity (Standard)", cost: tier.cost}); needs.push(`Affinity: ${tier.needs}`); burn += tier.burn; harder(WORK_22.fitStandard); }
  if (grade) {
    const step = GRADE_STEPS_22[grade];
    if (!step) blocked.push("Immortal cannot be crafted by Desire Realm hands (2.2 p.342).");
    else { parts.push({label: `Grade → ${GRADES_21[grade]?.label ?? grade}`, cost: step.cost}); needs.push(`Grade: ${step.needs}`); burn += step.burn; harder(WORK_22.fitApex); }
  }
  if (int(salvage) > 0) parts.push({label: "Suitable salvage", cost: -int(salvage)});
  const cost = Math.max(0, parts.reduce((sum, part) => sum + part.cost, 0));
  return {cost, parts, work: work ?? WORK_22.fitMundane, burn, needs, blocked};
}

/** What a finished design does to the item: Mods switched on, Grade, Material and the Affinity. */
export function craftChanges22({kind = "weapon", mods = [], grade = "", material = "base", affinity = ""} = {}) {
  const changes = {};
  if (kind === "armor") { if (mods[0]) changes["system.r21.mod"] = mods[0].key; }
  else for (const {key} of mods) changes[`system.r21.mods.${key}`] = true;
  if (grade && kind === "weapon") changes["system.r21.grade"] = grade;
  if (affinity && kind === "weapon") changes["system.r21.affinity"] = affinity;
  if (material && material !== "base") changes[`flags.${SYSTEM}.material22`] = material;
  return changes;
}

// ---- Sheet ----
const Dialog = () => foundry.applications.api.DialogV2;
const money = value => `${int(value).toLocaleString("en-US")}♄`;

/** Craft… (p.342): choose the item (refit it, or make a new one on its pattern), Material, Mods and Grade; pay; start the Project. */
export async function craft22(actor) {
  const items = (actor.items?.contents ?? []).filter(item => item.type === "weapon" || item.type === "armor");
  if (!items.length) throw new Error("Add the Weapon or Armor piece to the sheet first: it is refitted, or used as the pattern for a new one.");
  const source = actor.toObject().system;
  const modBoxes = (kind, mods) => Object.keys(mods).map(key => { const tier = MOD_TIERS_22[modTier22(kind, key)];
    const label = kind === "armor" ? ARMOR_MODS_21[key].label : String(WEAPON_MODS_21[key]).split(" — ")[0];
    return `<label class="attack-option" data-kind="${kind}"><input type="checkbox" name="${kind}-${key}"> ${escapeHTML(label)} <small>${tier ? `${tier.label}${tier.cost === null ? "" : `, ${money(tier.cost)}`}` : "not on the table"}</small></label>`; }).join("");
  const input = await Dialog().prompt({classes: ["swords-fit-dialog"], window: {title: `Craft · ${actor.name}`}, position: {width: 640},
    content: `<label>Item<select name="item">${items.map(item => `<option value="${item.id}">${escapeHTML(item.name)} (${item.type === "armor" ? "Armor" : "Weapon"}, ${money(item.system.magCost)})</option>`).join("")}</select></label>
      <label><input type="radio" name="mode" value="refit" checked> Refit this item (pay only for the Mods and Material)</label>
      <label><input type="radio" name="mode" value="make"> Make a new one on its pattern (half its price + the rest)</label>
      <label>New item's name<input name="newName" placeholder="(make only)"></label>
      <label>Material<select name="material">${MATERIAL_KEYS_22.map(key => `<option value="${key}">${MATERIALS_22[key].label} (+${money(MATERIALS_22[key].cost)})</option>`).join("")}</select></label>
      <fieldset><legend>Weapon Mods to fit</legend>${modBoxes("weapon", WEAPON_MODS_21)}</fieldset>
      <fieldset><legend>Armor Mod to fit (one per piece)</legend>${modBoxes("armor", ARMOR_MODS_21)}</fieldset>
      <label>Grade (weapons)<select name="grade"><option value="">No change</option><option value="refined">Refined (1,000♄)</option><option value="divine">Divine (5,000♄)</option></select></label>
      <label class="attack-option"><input type="checkbox" name="affinity"> Change the weapon's Affinity (Standard, 1,500♄)</label>
      <label>Suitable salvage (♄ off)<input type="number" name="salvage" min="0" value="0"></label>
      <label>Pay from<select name="from"><option value="mag">Carried (${money(source.mag)})</option><option value="savings">Savings (${money(source.savings)})</option></select></label>
      <label class="attack-option"><input type="checkbox" name="burn" checked> Burn the Flame the work calls for now</label>
      <p class="hint">Weapons: the Grip sets the Mod slots (Hilt / Stock 2, Haft / Riser 3); DOUBLEHAND from GREAT or COLOSSAL is free. Armor: one fitted Mod per piece. Mods with a rating are paid per point. Rule-Breakers cannot be crafted (2.2 pp.342–343).</p>`,
    ok: {label: "Price it", callback: (event, button) => { const f = button.form.elements, on = name => !!f.namedItem(name)?.checked;
      return {item: f.item.value, mode: f.mode.value, newName: f.newName.value.trim(), material: f.material.value, grade: f.grade.value, affinity: on("affinity"), salvage: int(f.salvage.value), from: f.from.value, burn: on("burn"),
        weapon: Object.keys(WEAPON_MODS_21).filter(key => on(`weapon-${key}`)), armor: Object.keys(ARMOR_MODS_21).filter(key => on(`armor-${key}`))}; }},
    rejectClose: false});
  if (!input) return null;
  const item = actor.items.get(input.item), kind = item?.type === "armor" ? "armor" : "weapon";
  if (!item) throw new Error("Choose an item.");
  const mods = (kind === "armor" ? input.armor : input.weapon).map(key => ({key, rating: 1}));
  if (kind === "armor" && mods.length > 1) throw new Error("Each Armor piece can take one fitted Mod (2.2 p.342).");
  if (kind === "armor" && (input.grade || input.affinity)) throw new Error("Grade and Affinity are for weapons.");
  const refit = input.mode !== "make";
  const plan = craftPlan22({kind, basePrice: item.system.magCost, material: input.material, mods, grade: input.grade, refit, salvage: input.salvage, affinity: input.affinity});
  if (plan.blocked.length) throw new Error(plan.blocked.join(" "));
  if (refit && !mods.length && !input.grade && !input.affinity && input.material === "base") throw new Error("Choose something to change.");
  const name = refit ? `Refit ${item.name}` : `Craft ${input.newName || item.name}`;
  const ok = await Dialog().confirm({classes: ["swords-fit-dialog"], window: {title: name},
    content: `<ul class="r21-mods">${plan.parts.map(part => `<li>${escapeHTML(part.label)}: ${money(part.cost)}</li>`).join("")}</ul><p><strong>Crafting Cost ${money(plan.cost)}</strong>, paid now from ${input.from === "savings" ? "Savings" : "Carried"}.</p>
      <p>The work: <strong>${escapeHTML(plan.work.label)}</strong> — a Project of ${plan.work.duration} per Check, Goal ${plan.work.goal}, Limit ${plan.work.limit}, Demand ${plan.work.demand}.${plan.burn ? ` Burn ${"✹".repeat(plan.burn)}.` : ""}</p>
      ${plan.needs.length ? `<p class="hint">Requirements: ${plan.needs.map(escapeHTML).join("; ")}.</p>` : ""}`, rejectClose: false});
  if (!ok) return null;
  const funds = int(source[input.from]);
  if (plan.cost > funds) throw new Error(`The design costs ${money(plan.cost)}; ${input.from === "savings" ? "Savings hold" : "you carry"} ${money(funds)}.`);
  const update = plan.cost ? {[`system.${input.from}`]: funds - plan.cost} : {};
  if (plan.burn && input.burn) {
    const spent = spendFlame21(source.ardor, source.scorch, {burn: plan.burn, temp: int(source.tempFlame)});
    Object.assign(update, {"system.ardor.burnt": spent.burnt, "system.scorch": spent.scorch, "system.tempFlame": spent.temp});
  }
  if (Object.keys(update).length) await actor.update(update);
  const skill = plan.work.rank >= 3 ? "" : "manualLabor";
  const project = newProject22({name, kind: "craft", core: "mnd", skill, demand: plan.work.demand, goal: plan.work.goal, limit: plan.work.limit, duration: plan.work.duration,
    notes: `${money(plan.cost)} paid. ${plan.needs.join("; ")}`,
    apply: {itemId: item.id, make: !refit, newName: input.newName, changes: craftChanges22({kind, mods, grade: input.grade, material: input.material})}});
  await addProject22(actor, project);
  await foundry.documents.ChatMessage.create({speaker: foundry.documents.ChatMessage.getSpeaker({actor}),
    content: `<section class="r21-chat"><h3>${escapeHTML(actor.name)} · ${escapeHTML(name)}</h3><p>Crafting Cost <strong>${money(plan.cost)}</strong>${plan.burn && input.burn ? `; burnt ${"✹".repeat(plan.burn)}` : ""}. Project: ${escapeHTML(plan.work.label)} — ${plan.work.duration} per Check, Goal ${plan.work.goal}, Limit ${plan.work.limit}, Demand ${plan.work.demand} (2.2 pp.342–343). Roll it from the Projects panel with the relevant crafting Check.</p></section>`});
  return project;
}

/** When a craft Project reaches its Goal: refit the item, or create the new one with the changes. */
export async function finishCraft22(actor, project) {
  const apply = project.apply;
  if (!apply) return null;
  const item = actor.items.get(apply.itemId);
  if (!item) { globalThis.ui?.notifications?.warn("The item for this craft is no longer on the sheet; apply the work by hand."); return null; }
  if (apply.make) {
    const data = item.toObject(); delete data._id;
    data.name = apply.newName || item.name;
    const [created] = await actor.createEmbeddedDocuments("Item", [data]);
    await created.update({...apply.changes, "system.equipped": false});
    return created;
  }
  return item.update(apply.changes);
}
