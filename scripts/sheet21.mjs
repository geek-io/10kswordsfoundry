// Rules 2.1 character sheet context and actions. Used only when the GM selects the 2.1 ruleset.
import {CORES, CULTIVATIONS_21, ASSETS_21, PARTS, PART_KEYS, CONDITIONS_21, ATTACHMENT_STRENGTHS, MAX_STARS,
  derive21, advancementCost, healingDays, weaponProfile21, bestWeaponCore21, qualifiesForLicense21, SIDHI_REALMS, recoverFlame21, consumableUse22, companions22, flashCost22, cleaveDepth, PROFILES, morphOptions21, flameMaximum21, MERIDIANS_22, CLOSED_MERIDIAN_KEYS_22, OPEN_MERIDIAN_XP_22, TIMINGS_22, TEMP_FLAME_MAX_22, meridianLayout22, gainTempFlame22} from "./rules21.mjs?v=0.3.26";
import {rollCheck21, killTheBuddha, findOpening21, castMagick21, breakCasting22, countermagick22, stunCheck, incapacitationCheck, randomPart, damagePart} from "./roll21.mjs?v=0.3.26";
import {escapeHTML} from "./resolution.mjs?v=0.3.26";
const SYSTEM_ID = "10kswordsfoundry";
import {castProfile22, castingMove22} from "./casting22.mjs?v=0.3.26";
import {activateTechnick21, releaseTechnick21, technickRows21} from "./technick21.mjs?v=0.3.26";
import {changeGodsMind21, rollDisposition21, convictionStatus22} from "./social21.mjs?v=0.3.26";
import {glean22} from "./glean22.mjs?v=0.3.26";
import {DISPOSITIONS21} from "./social-rules21.mjs?v=0.3.26";
import {assetRows21, barangRows21, raiseAsset21, ingestBarang21, ejectBarang21} from "./assets21.mjs?v=0.3.26";
import {ammoSummary21} from "./ammunition.mjs?v=0.3.26";
import {JOB_BOARDS_22, BASIC_JOBS_22, LICENSE_XP_22, BASIC_LICENSE_XP_22, WEEK_SHIFT_DAYS_22, licenseXp22, boardState22, heldTiles22, licenseBlock22, jobInfo22} from "./licenses22.mjs?v=0.3.26";
import {deviationCheck21} from "./scorch21.mjs?v=0.3.26";
import {namedRating21} from "./rules21.mjs?v=0.3.26";
import {eat22, cook22, forage22, endMealNow22, spendBuff22, useHygieneItem22, hygiene22, survivalContext22} from "./food22.mjs?v=0.3.26";
import {economyContext22, startWeek22, settlement22} from "./week22.mjs?v=0.3.26";
import {spendXp22, refine22, ascend22, progressionContext22} from "./refine22.mjs?v=0.3.26";
import {perversionContext22, gainPerversion22} from "./perversion22.mjs?v=0.3.26";
import {projectContext22, newProjectDialog22, rollProject22, removeProject22, projects22} from "./project22.mjs?v=0.3.26";
import {craft22, finishCraft22} from "./craft22.mjs?v=0.3.26";
import {enduranceContext22, labor22, rest22, clearFatigue22, stayAwake22, drink22, bender22} from "./endurance22.mjs?v=0.3.26";

export const ACTOR_TEMPLATE_21 = "systems/10kswordsfoundry/templates/actor-21.hbs";
const int = value => Math.trunc(Number(value) || 0);
const LISTS = {attachments: {text: "", strength: 1}, assets: {key: "custom", name: "", stars: 1, notes: ""}, esoteric: {name: "", value: 1, core: "spi"}};

export function assetChoices() {
  return Object.fromEntries(Object.entries(ASSETS_21).map(([key, asset]) => [key, asset.code ? `[${asset.code[0]}][${asset.code[1]}] ${asset.label}` : asset.label]));
}

const STAR_22 = count => "✦".repeat(Math.max(0, int(count)));
const recorded22 = document => { const list = document.flags?.[SYSTEM_ID]?.licenses22; return Array.isArray(list) ? list.filter(row => JOB_BOARDS_22[row?.job] || BASIC_JOBS_22[row?.job]).map(row => ({job: row.job, owned: [...(row.owned ?? [])], ...(row.shown ? {shown: true} : {})})) : []; };
const tileItem22 = (document, tile) => { const norm = value => String(value ?? "").toLowerCase().replace(/[^a-z0-9]+/g, ""), names = new Set([norm(tile.name), norm(tile.item ?? tile.name)]);
  return (document.items?.contents ?? []).find(item => ["technique", "magick", "weapon", "fashion", "gear"].includes(item.type) && names.has(norm(item.name))) ?? null; };
const held22 = (document, job) => heldTiles22(job, recorded22(document).find(row => row.job === job)?.owned ?? [], (document.items?.contents ?? []).filter(item => item.type !== "barang").map(item => item.name));

/** The Job License Boards shown on a 2.2 sheet: one per ingested Barang, per Board with a recorded License, and any the player added. */
export function licenseBoards22(document) {
  const system = document.system, items = document.items?.contents ?? [], rows = recorded22(document);
  const ingested = new Set(items.filter(item => item.type === "barang" && item.system.ingested).map(item => item.system.sect));
  const carried = new Set(items.filter(item => item.type === "barang").map(item => item.system.sect));
  // A Board is shown for a Barang on the sheet, or when someone pressed Show Board. Licenses recorded for a Job whose Barang has left the sheet are kept but not shown.
  const jobs = [...new Set([...Object.keys(JOB_BOARDS_22).filter(job => carried.has(job)), ...rows.filter(row => row.shown && JOB_BOARDS_22[row.job]).map(row => row.job)])];
  const isGM = !!globalThis.game?.user?.isGM;
  return {isGM, xp: LICENSE_XP_22, choices: Object.keys(JOB_BOARDS_22).filter(job => !jobs.includes(job)).toSorted(),
    boards: jobs.map(job => {
      const record = rows.find(row => row.job === job), owned = held22(document, job), state = boardState22(job, owned), rating = namedRating21(system, state.cultivation);
      return {...state, barang: ingested.has(job), hasBarang: carried.has(job), rating: rating ?? 0, ratingStars: STAR_22(rating) || "none", removable: !!record?.shown && !carried.has(job),
        tiles: state.tiles.map(tile => { const item = tileItem22(document, tile), noted = !!record?.owned.includes(tile.pos);
          return {...tile, stars: STAR_22(tile.stars), starCount: tile.stars, priceText: `${int(tile.price).toLocaleString("en-US")}♄`, meridianLabel: tile.kind === "Gear" ? "0 Meridians" : `${MERIDIANS_22[tile.meridian]?.label ?? "?"}${tile.open ? " (Open)" : ""}`,
            licensed: tile.state === "licensed", available: tile.state === "available", locked: tile.state === "locked", itemId: item?.id ?? "", noted, weak: (rating ?? 0) < tile.stars,
            canTake: tile.state === "available" || (isGM && tile.state === "locked"), canGet: tile.state === "licensed" && !item, canRevoke: isGM && noted}; })};
    })};
}

const basicYantra22 = (document, job) => { const norm = value => String(value ?? "").toLowerCase().replace(/[^a-z0-9]+/g, ""), name = norm(BASIC_JOBS_22[job]?.yantra);
  return name ? (document.items?.contents ?? []).find(item => ["technique", "magick"].includes(item.type) && norm(item.name) === name) ?? null : null; };
const basicHeld22 = (document, job) => !!recorded22(document).find(row => row.job === job)?.owned.includes("Y") || !!basicYantra22(document, job);

/** Job & Wage rows for a 2.2 sheet: one per Job whose Barang is on the sheet, the ingested one first. */
export function jobRows22(document) {
  const items = document.items?.contents ?? [], isGM = !!globalThis.game?.user?.isGM, seen = new Set();
  const rows = items.filter(item => item.type === "barang").toSorted((a, b) => Number(!!b.system.ingested) - Number(!!a.system.ingested)).flatMap(item => {
    const info = jobInfo22(item.system.sect);
    if (!info || seen.has(info.job)) return [];
    seen.add(info.job);
    const ingested = items.some(entry => entry.type === "barang" && entry.system.ingested && entry.system.sect === info.job), rating = namedRating21(document.system, info.cultivation) ?? 0;
    const row = {...info, basic: info.kind === "basic", ingested, barang: item.name, rating: STAR_22(rating) || "none", canCollect: ingested && info.wage > 0, week: info.wage * WEEK_SHIFT_DAYS_22,
      codeText: info.code ? `d66 ${info.code[0]}–${info.code[1]}` : ""};
    if (!row.basic) return [row];
    const yantra = basicYantra22(document, info.job), licensed = basicHeld22(document, info.job), noted = !!recorded22(document).find(entry => entry.job === info.job)?.owned.includes("Y");
    return [{...row, licensed, itemId: yantra?.id ?? "", canTake: !licensed && (ingested || isGM), canGet: licensed && !yantra, canRevoke: isGM && noted, xp: BASIC_LICENSE_XP_22}];
  });
  return {rows, isGM};
}

/** The Yantras and Gear on the sheet that come from one Job: its Board tiles, or a Basic Job's one Yantra. */
export function jobItems22(document, job) {
  const tiles = JOB_BOARDS_22[job]?.tiles ?? [], found = tiles.map(tile => tileItem22(document, tile)), basic = basicYantra22(document, job);
  return [...new Map([...found, basic].filter(Boolean).map(item => [item.id, item])).values()];
}

/** Builds the 2.1 sheet context on top of the shared (inventory, effects, notes) context. */
export function prepareActor21(document, context) {
  const system = document.system, source = document.toObject?.().system ?? system;
  const derived = system.r21 ?? derive21(system, document.items?.contents ?? []);
  const cost = (kind, value) => { try { return advancementCost(kind, value).xp; } catch { return null; } };
  const magicks = (document.items?.contents ?? []).filter(item => item.type === "magick").toSorted((a, b) => (a.sort ?? 0) - (b.sort ?? 0));
  const casting = magicks.find(item => item.id === source.casting?.itemId);
  const abilityCount = (document.items?.contents ?? []).filter(item => ["technique", "magick"].includes(item.type)).length;
  const flameMax = derived.flameMax ?? flameMaximum21(source.sidhi);
  // Rules 2.2 p.202: Yantras (Technicks and Magicks) slot into named Meridians. The Meridian is kept as an item flag.
  const yantras = (document.items?.contents ?? []).filter(item => ["technique", "magick"].includes(item.type)).toSorted((a, b) => (a.sort ?? 0) - (b.sort ?? 0))
    .map(item => ({id: item.id, name: item.name, kind: item.type === "magick" ? "Magick" : "Technick", meridian: MERIDIANS_22[item.flags?.[SYSTEM_ID]?.meridian22] ? item.flags[SYSTEM_ID].meridian22 : ""}));
  const layout = meridianLayout22(source, yantras), meridians = layout.open.length;
  return {
    rules21: true,
    coreRows: Object.entries(CORES).map(([key, core]) => ({key, ...core, icon: `systems/10kswordsfoundry/assets/cores21/${key}.png`, base: source.cores?.[key] ?? 1, value: system.cores?.[key] ?? 1,
      modified: (source.cores?.[key] ?? 1) !== (system.cores?.[key] ?? 1), cost: cost("core", source.cores?.[key] ?? 1)})),
    skillRows: Object.entries(CULTIVATIONS_21).map(([key, skill]) => {
      const base = source.skills?.[key] ?? 0;
      return {key, ...skill, coreAbbr: CORES[skill.core].abbr, base, value: system.skills?.[key] ?? 0, modified: base !== (system.skills?.[key] ?? 0),
        stars: "✦".repeat(Math.max(0, Math.min(MAX_STARS, base))), cost: cost("cultivation", base), maxed: base >= MAX_STARS};
    }),
    esotericRows: (source.esoteric ?? []).map((entry, index) => ({...entry, index, cost: cost("cultivation", int(entry.value)), maxed: int(entry.value) >= MAX_STARS,
      coreChoices: Object.fromEntries(Object.entries(CORES).map(([key, core]) => [key, core.label]))})),
    coreChoices: Object.fromEntries(Object.entries(CORES).map(([key, core]) => [key, core.label])),
    partRows: PART_KEYS.map(key => {
      const part = derived.parts[key], stored = source.parts?.[key] ?? {};
      // Rules 2.2 pp.219, 246: skipping Basket food doubles natural wound healing time; so does having No Shelter (a Squat, p.220).
      const heal = healingDays(part.damage, {sheltered: !source.meal22?.hungry && source.econ22?.housing !== "squat"});
      return {key, ...part, hpBonus: stored.hpBonus ?? 0, soakBase: stored.soakBase ?? 0, soakLost: stored.soakLost ?? 0,
        boxes: Array.from({length: part.max + cleaveDepth(part.max)}, (_, index) => ({value: index + 1, taken: index < part.damage, cleave: index >= part.max})),
        healing: part.damage ? `next point heals in ${heal.next} day(s); ${heal.full} day(s) to full` : "", tone: part.cleaved ? "cleaved" : part.disabled ? "disabled" : part.damage ? "wounded" : "whole"};
    }),
    anyDisabled: derived.disabled.length > 0,
    morale: {value: source.morale?.value ?? 0, max: derived.moraleMax, shattered: derived.shattered,
      boxes: Array.from({length: Math.max(derived.moraleMax, source.morale?.value ?? 0)}, (_, index) => ({value: index + 1, filled: index < (source.morale?.value ?? 0)}))},
    speed: derived.speed, ticks21: derived.ticks, movement21: derived.movement, carryLimit: derived.carryLimit, itemKg: derived.itemKg, carriedTotal: derived.carriedKg,
    conditionRows21: Object.entries(CONDITIONS_21).map(([key, condition]) => ({key, ...condition, active: !!source.conditions21?.[key]})),
    attachmentRows: (source.attachments ?? []).map((entry, index) => ({...entry, index})),
    strengthChoices: ATTACHMENT_STRENGTHS,
    assetRows: (source.assets ?? []).map((entry, index) => ({...entry, index, info: ASSETS_21[entry.key] ?? ASSETS_21.custom})),
    assetChoices: assetChoices(),
    assetItems21: assetRows21(document),
    barangRows21: barangRows21(document),
    boards22: licenseBoards22(document),
    jobs22: jobRows22(document),
    flame21: {max: flameMax, stored: int(source.ardor?.max), differs: int(source.ardor?.max) !== flameMax, scorch: int(source.scorch)},
    meridians21: {open: meridians, used: abilityCount, over: abilityCount > meridians},
    meridians22: {rows: layout.rows.map(row => ({...row, canOpen: !row.isOpen, canClose: row.isOpen && !row.starting, names: row.yantras.map(entry => entry.name).join(", ")})),
      yantras: yantras.map(entry => ({...entry, meridianLabel: MERIDIANS_22[entry.meridian]?.label ?? "no Meridian chosen"})), problems: layout.problems, open: meridians, used: abilityCount,
      xp: OPEN_MERIDIAN_XP_22, timings: Object.values(TIMINGS_22)},
    flame22: {isIC: !!globalThis.game?.user?.isGM, max: int(source.ardor?.max), burnt: int(source.ardor?.burnt), installed: int(source.ardor?.installed), scorch: Math.max(0, int(source.scorch)),
      temp: Math.max(0, int(source.tempFlame)), available: Math.max(0, int(source.ardor?.max) - int(source.ardor?.burnt) - int(source.ardor?.installed))},
    survival22: survivalContext22(document),
    economy22: economyContext22(document),
    endurance22: enduranceContext22(document),
    progression22: progressionContext22(document),
    perversions22: perversionContext22(document),
    projects22: projectContext22(document).map(p => p.kind === "conviction" ? convictionStatus22(p) : p),
    flash22: {used: Math.max(0, int(source.flashes)), cost: flashCost22(source.flashes)},
    tempFlame22: {value: Math.max(0, int(source.tempFlame)), installed: Math.max(0, int(source.tempInstalled)), max: TEMP_FLAME_MAX_22, over: int(source.tempFlame) > TEMP_FLAME_MAX_22},
    weaponRows21: (document.items?.contents ?? []).filter(item => item.type === "weapon" && item.system.equipped).map(item => {
      // A weapon rolled with more than one Core (a Sword: Physique or Motorics) deals that Core's damage: show each figure.
      const cores = document.system?.cores, profile = weaponProfile21(item.system, {cores, core: bestWeaponCore21(item.system, cores)});
      const byCore = profile.coreChoices.map(core => ({core, damage: weaponProfile21(item.system, {cores, core}).damage}));
      const damage = new Set(byCore.map(row => row.damage)).size > 1 ? byCore.map(row => `${CORES[row.core].abbr} ${row.damage}`).join(" / ") : `${profile.damage} (${profile.damageText})`;
      const ammo = profile.ranged ? ammoSummary21(document, item) : null;
      return {id: item.id, name: item.name, profile: profile.label, damage, range: profile.range, ranged: profile.ranged, rate: profile.rate,
        ammo: ammo ? `${ammo.count} ${ammo.label}` : null, ammoOut: ammo ? ammo.count <= 0 : false, morph: profile.morph.length > 0};
    }),
    magickRows21: magicks.map(item => { const profile = castProfile22(item), installed = !!item.system.equipped && int(item.system.paidArdor) > 0, mine = item.id === source.casting?.itemId;
      return {id: item.id, name: item.name, burn: profile.burn, install: profile.install, installed, paid: int(item.system.paidArdor), casting: mine, castTime: profile.castTime, ritual: profile.ritual,
        check: profile.opposed ? `vs ${profile.versus}` : `DEMAND ${profile.demand}`, castLabel: mine ? "Resolve" : "Cast"}; }),
    castingName: casting?.name ?? "", castingTick: int(source.casting?.castTick), castingMove: castingMove22(derived.movement?.basic),
    technickRows21: technickRows21(document),
    dispositionChoices21: Object.fromEntries(Object.entries(DISPOSITIONS21).map(([key, entry]) => [key, `${entry.label} (${entry.range}: ${entry.modifier >= 0 ? "+" : ""}${entry.modifier})`])),
    realmChoices21: Object.fromEntries(Object.entries(SIDHI_REALMS).map(([key, realm]) => [key, realm.label])),
    licenses: (context.licenses ?? []).map(license => {
      const item = document.items.get(license.id), qualified = qualifiesForLicense21(system, item?.system);
      return {...license, qualified, active: qualified && license.equipped, status: !qualified ? "Core prerequisites not met" : license.equipped ? "Equipped" : "Unequipped"};
    })
  };
}

/** Converts indexed form objects back to arrays, keeping fields that are not rendered as inputs. */
export function normalizeLists21(dataSystem, current) {
  if (!dataSystem) return dataSystem;
  for (const key of Object.keys(LISTS)) {
    const value = dataSystem[key];
    if (!value || Array.isArray(value) || typeof value !== "object") continue;
    const existing = current?.[key] ?? [];
    dataSystem[key] = Object.keys(value).sort((a, b) => Number(a) - Number(b)).map(index => ({...LISTS[key], ...(existing[Number(index)] ?? {}), ...value[index]}));
  }
  return dataSystem;
}

/** p.64 and Sect pills: Health heals damage on one Part; burnt Flame and Morale recover; one item is consumed. */
export function consumableRecovery21(system, consumable, part) {
  const parts = system.parts ?? {}, heal = int(consumable?.health), changes = {};
  if (heal && part) changes[`system.parts.${part}.damage`] = Math.max(0, int(parts[part]?.damage) - heal);
  const ardor = int(consumable?.burntArdor); // burnt Flame; Scorch clears first (Alpha p.52)
  if (ardor) {
    const back = recoverFlame21(system.ardor ?? {}, system.scorch, {burnt: ardor});
    changes["system.ardor.burnt"] = back.burnt;
    if (int(system.scorch)) changes["system.scorch"] = back.scorch;
  }
  const morale = int(consumable?.morale);
  if (morale) changes["system.morale.value"] = int(system.morale?.value) + morale;
  return changes;
}

async function useConsumable21(actor, item) {
  // Rules 2.2 pp.256-258: food is eaten through the meal dialog; pp.315-316: hygiene items change Hygiene.
  if (item?.flags?.[SYSTEM_ID]?.food22) return eat22(actor, {itemId: item.id});
  if (item?.system?.consumable?.hygiene) return useHygieneItem22(actor, item);
  const consumable = item?.system?.consumable;
  if (item?.type !== "gear" || !consumable?.enabled) throw new Error("This item is not a configured consumable.");
  if (int(item.system.quantity) < 1) throw new Error(`No ${item.name} remain.`);
  const source = actor.toObject().system;
  const wounded = PART_KEYS.filter(key => int(source.parts?.[key]?.damage) > 0).toSorted((a, b) => int(source.parts[b].damage) - int(source.parts[a].damage));
  let part = "";
  // 2.2 Fuel (p.201) and the Chakra Pill (p.320): Temp Flame. A card that prints "recover ..., or gain ... Temp Flame" gives one of the two.
  const plan = consumableUse22(consumable);
  let mode = plan.either ? "recover" : "";
  if (int(consumable.health) || plan.either) {
    const input = await foundry.applications.api.DialogV2.prompt({classes: ["swords-fit-dialog"], window: {title: `Use ${item.name}`},
      content: `${int(consumable.health) ? `<label>Heal which Part?<select name="part">${PART_KEYS.map(key => `<option value="${key}" ${key === wounded[0] ? "selected" : ""}>${PARTS[key].label} (damage ${int(source.parts?.[key]?.damage)})</option>`).join("")}</select></label>` : ""}
        ${plan.either ? `<label class="attack-option"><input type="radio" name="mode" value="recover" checked> Recover ${plan.recover} burnt Flame</label><label class="attack-option"><input type="radio" name="mode" value="temp"> Gain ${plan.temp} Temp Flame (held: ${Math.max(0, int(source.tempFlame))} of ${TEMP_FLAME_MAX_22})</label>` : ""}`,
      ok: {label: "Use", callback: (event, button) => ({part: button.form.elements.part?.value ?? "", mode: button.form.elements.mode?.value ?? ""})}, rejectClose: false});
    if (!input) return null;
    part = input.part; mode = input.mode || mode;
  } else if (!await foundry.applications.api.DialogV2.confirm({classes: ["swords-fit-dialog"], window: {title: `Use ${item.name}`}, content: `<p>Use one ${escapeHTML(item.name)}?</p>`, rejectClose: false})) return null;
  const used = consumableUse22(consumable, mode);
  const changes = consumableRecovery21(source, {health: consumable.health, morale: consumable.morale, burntArdor: used.recover}, part);
  let overflow = 0;
  if (used.temp) {
    const next = gainTempFlame22(source.tempFlame, used.temp);
    changes["system.tempFlame"] = next.temp;
    overflow = next.scorch;
    if (overflow) changes["system.scorch"] = Math.max(0, int(changes["system.scorch"] ?? source.scorch)) + overflow;
  }
  if (changes["system.morale.value"] !== undefined) changes["system.morale.value"] = Math.min(changes["system.morale.value"], Math.max(actor.system.r21?.moraleMax ?? 0, int(source.morale?.value)));
  // Demon God Brew (2.2 p.317): refreshes the Flash cooldown. "Once per day" is the table's to keep.
  const flashes = consumable.flashReset ? Math.max(0, int(source.flashes)) : 0;
  if (consumable.flashReset) changes["system.flashes"] = 0;
  await actor.update(changes);
  await actor.updateEmbeddedDocuments("Item", [{_id: item.id, "system.quantity": int(item.system.quantity) - 1}]);
  const healed = part && int(consumable.health) ? ` Healed ${int(consumable.health)} on ${PARTS[part].label}.` : "";
  const message = await foundry.documents.ChatMessage.create({speaker: foundry.documents.ChatMessage.getSpeaker({actor}), content: `<p><strong>${escapeHTML(item.name)}</strong> used.${healed}${used.recover ? ` Recovered ${used.recover} burnt Flame.` : ""}${used.temp ? ` Gained ${used.temp} Temp Flame${overflow ? ` (${overflow} over the ${TEMP_FLAME_MAX_22} that can be held became Scorch, 2.2 p.199)` : ""}.` : ""}${int(consumable.morale) ? ` Recovered ${int(consumable.morale)} Morale.` : ""}${consumable.flashReset ? ` Flash cooldown refreshed (${flashes} Flash${flashes === 1 ? "" : "es"} cleared): the next Flash is free.` : ""}</p>`});
  if (overflow) await deviationCheck21(actor, int(changes["system.scorch"]));
  return message;
}

/** The compendium entry behind a License Board tile, ready to be created on an actor. */
async function licensedItemData22(tile) {
  const pack = game.packs.get(`${SYSTEM_ID}.${tile.pack}`), entry = pack ? await pack.getDocument(tile.id) : null;
  if (!entry) throw new Error(`${tile.name} was not found in the ${tile.pack} compendium. Rebuild the compendiums (see the README).`);
  const data = entry.toObject();
  delete data._id;
  return data;
}
/** A Gear tile with the pieces its card prints beside it (the Dragonsteel Gauntlet, Helm and Plate on the Greaves card, 2.2 p.131). */
async function licensedItems22(tile) {
  const first = await licensedItemData22(tile), list = [first];
  for (const row of companions22(first)) list.push(await licensedItemData22(row));
  return list;
}

const guard = async (sheet, task) => {
  if (!sheet.isEditable && !sheet.document?.isOwner) return null;
  try { await sheet.submit?.(); return await task(); }
  catch (error) { ui.notifications.warn(error.message); return null; }
};

const AMMO_FAMILY_21 = {launcher: "launcher", bow: "bow", crossbow: "crossbow", handgun: "gun", longgun: "gun"};
/** The item changes for a MORPH into another Profile (p.194): Profile, its Grip when it has one, and the ranged fields that follow it. */
export function morphChanges21(key) {
  const profile = PROFILES[key];
  if (!profile || key === "empty") throw new Error("Choose a Profile to morph into.");
  return {"system.r21.profile": key, ...(profile.grip ? {"system.r21.grip": profile.grip} : {}), "system.weaponType": profile.ranged ? "ranged" : "melee",
    "system.ammoFamily": AMMO_FAMILY_21[key] ?? "none"};
}
/** p.194 MORPH X: as an Action, the weapon morphs to or back from X Profile. */
export async function morphWeapon21(actor, item) {
  if (item?.type !== "weapon") throw new Error("Choose a weapon.");
  const options = morphOptions21(item.system.r21);
  if (!options.length) throw new Error(`${item.name} has no MORPH Profile set.`);
  let key = options[0];
  if (options.length > 1) {
    key = await foundry.applications.api.DialogV2.prompt({classes: ["swords-fit-dialog"], window: {title: `Morph ${item.name}`},
      content: `<label>Morph into<select name="profile">${options.map(option => `<option value="${option}">${escapeHTML(PROFILES[option].label)}</option>`).join("")}</select></label><p class="hint">MORPH takes an Act (2.2 p.328).</p>`,
      ok: {label: "Morph", callback: (event, button) => button.form.elements.profile.value}, rejectClose: false});
    if (!key) return null;
  }
  await item.update(morphChanges21(key));
  return foundry.documents.ChatMessage.create({speaker: foundry.documents.ChatMessage.getSpeaker({actor}),
    content: `<section class="r21-chat"><p><strong>${escapeHTML(actor.name)}</strong> morphs <strong>${escapeHTML(item.name)}</strong> into a ${escapeHTML(PROFILES[key].label)} (MORPH, an Act; 2.2 p.328).</p></section>`});
}

export const ACTIONS_21 = {
  morph21(event, target) { return guard(this, () => morphWeapon21(this.document, this.document.items.get(target.dataset.itemId))); },
  check21(event, target) { return guard(this, () => rollCheck21(this.document, {core: target.dataset.core ?? CULTIVATIONS_21[target.dataset.skill]?.core ?? "phy", skill: target.dataset.skill ?? ""})); },
  ktb21(event, target) { return guard(this, () => killTheBuddha(this.document, {weaponId: target.dataset.itemId ?? ""})); },
  opening21(event, target) { return guard(this, () => findOpening21(this.document, {maneuver: target.dataset.maneuver ?? "", weaponId: target.dataset.itemId ?? ""})); },
  cgm21() { return guard(this, () => changeGodsMind21(this.document)); },
  glean22() { return guard(this, () => glean22(this.document)); },
  rollDisposition21() { return guard(this, () => rollDisposition21(this.document)); },
  activate21(event, target) { return guard(this, () => activateTechnick21(this.document, this.document.items.get(target.dataset.itemId), {sheet: this})); },
  release21(event, target) { return guard(this, () => releaseTechnick21(this.document, this.document.items.get(target.dataset.itemId))); },
  cast21(event, target) { return guard(this, () => castMagick21(this.document, this.document.items.get(target.dataset.itemId), {sheet: this})); },
  raiseAsset21(event, target) { return guard(this, () => raiseAsset21(this.document, this.document.items.get(target.dataset.itemId))); },
  ingestBarang21(event, target) { return guard(this, () => ingestBarang21(this.document, this.document.items.get(target.dataset.itemId))); },
  ejectBarang21(event, target) { return guard(this, () => ejectBarang21(this.document, this.document.items.get(target.dataset.itemId))); },
  removeBarang22(event, target) {
    return guard(this, async () => {
      const actor = this.document, item = actor.items.get(target.dataset.itemId);
      if (item?.type !== "barang") return null;
      const job = item.system.sect, info = jobInfo22(job), other = actor.items.some(entry => entry.type === "barang" && entry.id !== item.id && entry.system.sect === job);
      const held = info && !other ? jobItems22(actor, job) : [], rows = recorded22(actor), noted = !other && !!rows.find(row => row.job === job)?.owned.length;
      const input = await foundry.applications.api.DialogV2.prompt({classes: ["swords-fit-dialog"], window: {title: `Remove ${item.name}`},
        content: `<p>Remove <strong>${escapeHTML(item.name)}</strong>${info ? ` (${escapeHTML(job)})` : ""} from the sheet?${info && !other ? ` Its ${info.kind === "basic" ? "Job & Wage row" : "License Board"} is hidden with it.` : ""}</p>
          ${held.length || noted ? `<label class="attack-option"><input type="checkbox" name="strip"> Also remove what was learned from it: ${held.length ? `${held.length} ${escapeHTML(job)} Yantra${held.length === 1 ? "" : "s"} or Gear (${held.map(entry => escapeHTML(entry.name)).join(", ")})` : "no items"}${noted ? " and the recorded Licenses" : ""}</label>
          <p class="hint">By the book they stay: what a Cultivator has cultivated is ingrained and is kept after the Barang is ejected (2.2 p.108). Leave the box clear to keep them; put the Barang back and the ${info.kind === "basic" ? "row" : "Board"} returns with its Licenses. No XP or Macca is returned either way.</p>` : ""}`,
        ok: {label: "Remove", callback: (event, button) => ({strip: !!button.form.elements.strip?.checked})}, rejectClose: false});
      if (!input) return null;
      await actor.deleteEmbeddedDocuments("Item", [item.id, ...(input.strip ? held.map(entry => entry.id) : [])]);
      if (input.strip && rows.some(row => row.job === job)) await actor.update({[`flags.${SYSTEM_ID}.licenses22`]: rows.filter(row => row.job !== job)});
      return null;
    });
  },
  addEsoteric22() {
    return guard(this, async () => {
      const list = this.document.toObject().system.esoteric ?? [], norm = value => String(value ?? "").trim().toLowerCase();
      const input = await foundry.applications.api.DialogV2.prompt({classes: ["swords-fit-dialog"], window: {title: "Add Esoteric Cultivation"},
        content: `<label>Cultivation name <input type="text" name="name" placeholder="Demon Body" autofocus></label><p class="hint">The name cannot be changed afterwards; remove the row and add it again to correct it. Ingesting a Job's Barang adds its Cultivation for you.</p>`,
        ok: {label: "Add", callback: (event, button) => ({name: String(button.form.elements.name.value ?? "").trim()})}, rejectClose: false});
      if (!input) return null;
      if (!input.name) throw new Error("Give the Cultivation a name.");
      if (list.some(entry => norm(entry.name) === norm(input.name))) throw new Error(`${input.name} is already on the sheet.`);
      return this.document.update({"system.esoteric": [...list, {...LISTS.esoteric, name: input.name}]});
    });
  },
  setFlameMax21() {
    return guard(this, async () => {
      const source = this.document.toObject().system, max = flameMaximum21(source.sidhi);
      if (int(source.ardor?.burnt) + int(source.ardor?.installed) > max) throw new Error(`Burnt plus installed Flame (${int(source.ardor?.burnt) + int(source.ardor?.installed)}) is above ${max}. Recover or release Flame first.`);
      return this.document.update({"system.ardor.max": max});
    });
  },
  useConsumable21(event, target) { return guard(this, () => useConsumable21(this.document, this.document.items.get(target.dataset.itemId))); },
  abandonCast21() { return guard(this, () => breakCasting22(this.document, "choice")); },
  counter22() { return guard(this, () => countermagick22(this.document)); },
  releaseMagick22(event, target) { return guard(this, () => releaseTechnick21(this.document, this.document.items.get(target.dataset.itemId))); },
  damage21(event, target) { return guard(this, () => damagePart(this.document, target.dataset.part)); },
  stun21() { return guard(this, () => stunCheck(this.document)); },
  incap21() { return guard(this, () => incapacitationCheck(this.document)); },
  randomPart21() { return guard(this, () => randomPart(this.document)); },
  setPart21(event, target) {
    return guard(this, async () => {
      const key = target.dataset.part, value = int(target.dataset.value), part = this.document.system.r21?.parts?.[key];
      if (!PARTS[key] || !part) return null;
      const next = part.damage === value ? value - 1 : value;
      return this.document.update({[`system.parts.${key}.damage`]: Math.max(0, Math.min(part.max + cleaveDepth(part.max), next))});
    });
  },
  repairSoak21() {
    return guard(this, async () => {
      const ok = await foundry.applications.api.DialogV2.confirm({classes: ["swords-fit-dialog"], window: {title: "Repair armor"}, content: "<p>Restore all lost Soak? Repairing needs an expert with a relevant Cultivation at 2 Stars or more (2.2 p.336).</p>", rejectClose: false});
      if (ok) return this.document.update(Object.fromEntries(PART_KEYS.map(key => [`system.parts.${key}.soakLost`, 0])));
      return null;
    });
  },
  setMorale21(event, target) {
    return guard(this, () => {
      const value = int(target.dataset.value), current = int(this.document.toObject().system.morale?.value);
      return this.document.update({"system.morale.value": Math.max(0, current === value ? value - 1 : value)});
    });
  },
  addRow21(event, target) {
    return guard(this, () => {
      const list = target.dataset.list;
      if (!LISTS[list]) return null;
      return this.document.update({[`system.${list}`]: [...(this.document.toObject().system[list] ?? []), {...LISTS[list]}]});
    });
  },
  removeRow21(event, target) {
    return guard(this, () => {
      const list = target.dataset.list, index = int(target.dataset.index);
      if (!LISTS[list]) return null;
      return this.document.update({[`system.${list}`]: (this.document.toObject().system[list] ?? []).filter((_, i) => i !== index)});
    });
  },
  advance21(event, target) {
    return guard(this, async () => {
      const {kind, key} = target.dataset, source = this.document.toObject().system;
      const group = kind === "core" ? "cores" : "skills", table = kind === "core" ? CORES : CULTIVATIONS_21;
      if (!table[key]) return null;
      const {next, xp} = advancementCost(kind === "core" ? "core" : "cultivation", source[group][key]);
      if (source.xp < xp) throw new Error(`${table[key].label} ${next} costs ${xp} XP; you have ${source.xp}.`);
      const ok = await foundry.applications.api.DialogV2.confirm({classes: ["swords-fit-dialog"], window: {title: "Sidhi Progression"},
        content: `<p>Spend <strong>${xp} XP</strong> to raise ${escapeHTML(table[key].label)} to ${next}?</p><p class="hint">${kind === "core" ? "A new Core star costs 5 × the new rating." : "A new Cultivation star costs 3 × the new rating and must make sense in the fiction; otherwise it takes that many weeks of training."} (2.2 p.198)</p>`,
        rejectClose: false});
      if (!ok) return null;
      return this.document.update({[`system.${group}.${key}`]: next, ...spendXp22(source, xp)});
    });
  },
  openMeridian22(event, target) {
    return guard(this, async () => {
      const key = target.dataset.meridian, source = this.document.toObject().system;
      if (!CLOSED_MERIDIAN_KEYS_22.includes(key) || source.meridians22?.[key]) return null;
      if (int(source.xp) < OPEN_MERIDIAN_XP_22) throw new Error(`Opening the ${MERIDIANS_22[key].label} Meridian costs ${OPEN_MERIDIAN_XP_22} XP; you have ${int(source.xp)}.`);
      const ok = await foundry.applications.api.DialogV2.confirm({classes: ["swords-fit-dialog"], window: {title: "Open a Meridian"},
        content: `<p>Spend <strong>${OPEN_MERIDIAN_XP_22} XP</strong> to open the <strong>${escapeHTML(MERIDIANS_22[key].label)}</strong> Meridian?</p><p class="hint">${escapeHTML(MERIDIANS_22[key].text)}. Soul Surgery: a 1-day clinic or acupuncture session at a Refinery, 1,000♄ (2.2 p.198). The Macca is not taken off the sheet.</p>`, rejectClose: false});
      if (!ok) return null;
      return this.document.update({[`system.meridians22.${key}`]: true, ...spendXp22(source, OPEN_MERIDIAN_XP_22)});
    });
  },
  closeMeridian22(event, target) {
    return guard(this, async () => {
      const key = target.dataset.meridian;
      if (!CLOSED_MERIDIAN_KEYS_22.includes(key)) return null;
      const ok = await foundry.applications.api.DialogV2.confirm({classes: ["swords-fit-dialog"], window: {title: "Close a Meridian"}, content: `<p>Mark the <strong>${escapeHTML(MERIDIANS_22[key].label)}</strong> Meridian as closed again? This is for corrections: no XP is returned.</p>`, rejectClose: false});
      return ok ? this.document.update({[`system.meridians22.${key}`]: false}) : null;
    });
  },
  slotYantra22(event, target) {
    return guard(this, async () => {
      const item = this.document.items.get(target.dataset.itemId);
      if (!item) return null;
      const current = item.flags?.[SYSTEM_ID]?.meridian22 ?? "", open = new Set(meridianLayout22(this.document.toObject().system, []).open);
      const chosen = await foundry.applications.api.DialogV2.prompt({classes: ["swords-fit-dialog"], window: {title: `Meridian · ${item.name}`},
        content: `<label>Slot ${escapeHTML(item.name)} into<select name="meridian"><option value="">— no Meridian chosen</option>${Object.entries(MERIDIANS_22).map(([key, meridian]) => `<option value="${key}" ${key === current ? "selected" : ""}>${escapeHTML(meridian.label)}${open.has(key) ? "" : " (closed)"} — ${escapeHTML(meridian.text)}</option>`).join("")}</select></label>
          <p class="hint">A Yantra's entry names its Meridian. Swapping Yantras costs 0 XP and takes a day (500♄ if someone does it for you; 2.2 p.198).</p>`,
        ok: {label: "Slot", callback: (event, button) => button.form.elements.meridian.value}, rejectClose: false});
      if (chosen === null || chosen === undefined || chosen === current) return null;
      return item.update({[`flags.${SYSTEM_ID}.meridian22`]: MERIDIANS_22[chosen] ? chosen : ""});
    });
  },
  tempFlame22(event, target) {
    return guard(this, async () => {
      const source = this.document.toObject().system, gain = Math.max(1, int(target.dataset.amount) || 1);
      const next = gainTempFlame22(source.tempFlame, gain);
      await this.document.update({"system.tempFlame": next.temp, ...(next.scorch ? {"system.scorch": Math.max(0, int(source.scorch)) + next.scorch} : {})});
      if (next.scorch) {
        ui.notifications.warn(`${this.document.name} already holds ${TEMP_FLAME_MAX_22} Temp Flame: ${next.scorch} became Scorch (2.2 p.199).`);
        await deviationCheck21(this.document, Math.max(0, int(source.scorch)) + next.scorch);
      }
      return null;
    });
  },
  addBoard22(event, target) {
    return guard(this, async () => {
      const job = target.closest("[data-boards22]")?.querySelector("select[data-board-choice]")?.value ?? "";
      if (!JOB_BOARDS_22[job]) throw new Error("Choose a Job.");
      const rows = recorded22(this.document), row = rows.find(entry => entry.job === job) ?? rows[rows.push({job, owned: []}) - 1];
      row.shown = true;
      return this.document.update({[`flags.${SYSTEM_ID}.licenses22`]: rows});
    });
  },
  removeBoard22(event, target) {
    return guard(this, async () => {
      const job = target.dataset.job, rows = recorded22(this.document);
      for (const row of rows) if (row.job === job) delete row.shown;
      return this.document.update({[`flags.${SYSTEM_ID}.licenses22`]: rows.filter(row => row.owned.length || row.shown)});
    });
  },
  takeLicense22(event, target) {
    return guard(this, async () => {
      const job = target.dataset.job, pos = target.dataset.pos, board = JOB_BOARDS_22[job], tile = board?.tiles.find(entry => entry.pos === pos);
      if (!tile) return null;
      const actor = this.document, source = actor.toObject().system, isGM = !!game.user?.isGM, owned = held22(actor, job);
      const barang = actor.items.some(item => item.type === "barang" && item.system.ingested && item.system.sect === job);
      const state = boardState22(job, owned).tiles.find(entry => entry.pos === pos).state;
      if (state === "licensed") return null;
      const block = licenseBlock22(job, owned, pos, {xp: Infinity, barang});
      if (block && !isGM) throw new Error(block);
      const rating = namedRating21(actor.system, board.cultivation) ?? 0, mag = int(source.mag), kind = tile.kind === "Gear" ? "Gear" : "Yantra";
      const input = await foundry.applications.api.DialogV2.prompt({classes: ["swords-fit-dialog"], window: {title: `License · ${tile.name}`},
        content: `<p><strong>${escapeHTML(tile.name)}</strong> · ${escapeHTML(tile.kind)} · ${STAR_22(tile.stars)} · ${escapeHTML(job)} License Board ${pos}</p>
          ${block ? `<p class="capacity-warning">${escapeHTML(block)} As GM you may grant it anyway.</p>` : ""}
          ${rating < tile.stars ? `<p class="capacity-warning">${escapeHTML(board.cultivation)} is ${STAR_22(rating) || "not learned"}; this ${kind} is ${STAR_22(tile.stars)}. You can hold the License, but the sheet will not let you activate it until the Cultivation is there.</p>` : ""}
          <p>A new License costs <strong>${LICENSE_XP_22} XP</strong> and is yours for life (2.2 pp.106, 198). You have ${int(source.xp)} XP.</p>
          <label class="attack-option"><input type="checkbox" name="manual"> I have its Yantra Manual (half XP: ${licenseXp22({manual: true})})</label>
          ${isGM ? `<label class="attack-option"><input type="checkbox" name="free"> GM: grant it without spending XP</label>` : ""}
          <label class="attack-option"><input type="checkbox" name="buy" ${mag >= tile.price ? "checked" : ""}> Also buy the ${kind} now for ${int(tile.price).toLocaleString("en-US")}♄ (Carried Mag: ${mag.toLocaleString("en-US")}♄) and put it on the sheet</label>
          <p class="hint">The License only costs XP; the Macca price buys the ${kind} itself from the issuer (2.2 p.106). Leave the box clear to take only the License and get the ${kind} later.</p>`,
        ok: {label: "Take License", callback: (event, button) => { const f = button.form.elements; return {manual: f.manual.checked, free: !!f.free?.checked, buy: f.buy.checked}; }}, rejectClose: false});
      if (!input) return null;
      const cost = input.free && isGM ? 0 : licenseXp22({manual: input.manual});
      if (int(source.xp) < cost) throw new Error(`A new License costs ${cost} XP; you have ${int(source.xp)}.`);
      if (input.buy && mag < tile.price) throw new Error(`${tile.name} costs ${int(tile.price).toLocaleString("en-US")}♄; you carry ${mag.toLocaleString("en-US")}♄.`);
      const rows = recorded22(actor), row = rows.find(entry => entry.job === job) ?? rows[rows.push({job, owned: []}) - 1];
      if (!row.owned.includes(pos)) row.owned.push(pos);
      let data = null;
      if (input.buy) data = await licensedItems22(tile);
      await actor.update({[`flags.${SYSTEM_ID}.licenses22`]: rows, ...spendXp22(source, cost), ...(input.buy ? {"system.mag": mag - tile.price} : {})});
      if (data) await actor.createEmbeddedDocuments("Item", data);
      await getDocumentClass("ChatMessage").create({speaker: getDocumentClass("ChatMessage").getSpeaker({actor}),
        content: `<div class="r21-chat"><h3>${escapeHTML(actor.name)}: new License</h3><p><strong>${escapeHTML(tile.name)}</strong> (${escapeHTML(tile.kind)} · ${STAR_22(tile.stars)}) on the ${escapeHTML(job)} License Board, tile ${pos}.</p><p>${cost ? `${cost} XP spent${input.manual ? " (Yantra Manual)" : ""}` : "No XP spent (GM grant)"}${input.buy ? ` · ${int(tile.price).toLocaleString("en-US")}♄ paid for the ${kind}` : ` · the ${kind} is not bought yet`}.</p></div>`});
      return null;
    });
  },
  collectWage22(event, target) {
    return guard(this, async () => {
      const actor = this.document, info = jobInfo22(target.dataset.job);
      if (!info?.wage) throw new Error("That Job prints no daily wage.");
      if (!actor.items.some(item => item.type === "barang" && item.system.ingested && item.system.sect === info.job)) throw new Error(`Ingest the ${info.job} Barang to work this Job.`);
      const mag = int(actor.toObject().system.mag);
      const input = await foundry.applications.api.DialogV2.prompt({classes: ["swords-fit-dialog"], window: {title: `Wage · ${info.job}`},
        content: `<p><strong>${escapeHTML(info.job)}</strong>${info.status ? ` · ${escapeHTML(info.status)}` : ""} · ${escapeHTML(info.wageText)}</p>
          <label>Days worked <input type="number" name="days" min="1" step="1" value="1" autofocus></label>
          <p class="hint">Weekly Shift Pay is the daily wage × ${WEEK_SHIFT_DAYS_22}: ${info.wage * WEEK_SHIFT_DAYS_22}♄ (2.2 p.221).${info.extra ? ` The "+ ${escapeHTML(info.extra)}" is not counted here; add it by hand.` : ""}${info.bench ? ` Bench pay is ${info.bench}♄ a day when not on a contract; this pays the full ${info.wage}♄.` : ""} The pay goes to Carried Mag (${mag.toLocaleString("en-US")}♄).</p>`,
        ok: {label: "Collect wage", callback: (event, button) => ({days: Math.max(0, Math.trunc(Number(button.form.elements.days.value) || 0))})}, rejectClose: false});
      if (!input?.days) return null;
      const pay = info.wage * input.days;
      await actor.update({"system.mag": mag + pay});
      await getDocumentClass("ChatMessage").create({speaker: getDocumentClass("ChatMessage").getSpeaker({actor}),
        content: `<div class="r21-chat"><h3>${escapeHTML(actor.name)}: wage</h3><p>${input.days} day${input.days === 1 ? "" : "s"} as ${escapeHTML(info.job)} at ${info.wage}♄ a day: <strong>${pay.toLocaleString("en-US")}♄</strong>. Carried Mag ${mag.toLocaleString("en-US")}♄ → ${(mag + pay).toLocaleString("en-US")}♄.</p></div>`});
      return null;
    });
  },
  takeBasic22(event, target) {
    return guard(this, async () => {
      const actor = this.document, info = jobInfo22(target.dataset.job), isGM = !!game.user?.isGM;
      if (info?.kind !== "basic" || basicHeld22(actor, info.job)) return null;
      const source = actor.toObject().system, mag = int(source.mag);
      const barang = actor.items.some(item => item.type === "barang" && item.system.ingested && item.system.sect === info.job);
      if (!barang && !isGM) throw new Error(`Ingest the ${info.job} Barang first: a License can only be learned while its Barang is ingested (2.2 p.106).`);
      const input = await foundry.applications.api.DialogV2.prompt({classes: ["swords-fit-dialog"], window: {title: `License · ${info.yantra}`},
        content: `<p><strong>${escapeHTML(info.yantra)}</strong> (${info.cost}) · the ${escapeHTML(info.job)} Yantra · ${escapeHTML(info.status)} Job</p>
          ${barang ? "" : `<p class="capacity-warning">The ${escapeHTML(info.job)} Barang is not ingested. As GM you may grant it anyway.</p>`}
          <p>A Basic Yantra's License costs <strong>${BASIC_LICENSE_XP_22} XP</strong> and the Yantra takes 1 opened Meridian of your choice (2.2 p.110). You have ${int(source.xp)} XP.</p>
          <label class="attack-option"><input type="checkbox" name="manual"> I have its Yantra Manual (half XP, rounded up: ${licenseXp22({basic: true, manual: true})})</label>
          <label class="attack-option"><input type="checkbox" name="free"> No XP and no Macca: this is my starting Basic Job (Cultivator Discovery, 2.2 p.110)${isGM ? ", or a GM grant" : ""}</label>
          <label class="attack-option"><input type="checkbox" name="buy" ${mag >= info.price ? "checked" : ""}> Also buy the Yantra now for ${info.price}♄ (Carried Mag: ${mag.toLocaleString("en-US")}♄) and put it on the sheet</label>
          <p class="hint">Listed at 50♄: 0♄ for a State Job, 10♄ Registered or Unregistered, 35♄ Illegal. This Job is ${escapeHTML(info.status)}: ${info.price}♄.</p>`,
        ok: {label: "Take License", callback: (event, button) => { const f = button.form.elements; return {manual: f.manual.checked, free: f.free.checked, buy: f.buy.checked}; }}, rejectClose: false});
      if (!input) return null;
      const cost = input.free ? 0 : licenseXp22({basic: true, manual: input.manual}), price = input.free ? 0 : info.price, get = input.buy || input.free;
      if (int(source.xp) < cost) throw new Error(`This License costs ${cost} XP; you have ${int(source.xp)}.`);
      if (get && mag < price) throw new Error(`${info.yantra} costs ${price}♄; you carry ${mag.toLocaleString("en-US")}♄.`);
      const rows = recorded22(actor), row = rows.find(entry => entry.job === info.job) ?? rows[rows.push({job: info.job, owned: []}) - 1];
      if (!row.owned.includes("Y")) row.owned.push("Y");
      const data = get ? await licensedItemData22({pack: "sects-21", id: info.yantraId, name: info.yantra}) : null;
      await actor.update({[`flags.${SYSTEM_ID}.licenses22`]: rows, ...spendXp22(source, cost), ...(get ? {"system.mag": mag - price} : {})});
      if (data) await actor.createEmbeddedDocuments("Item", [data]);
      await getDocumentClass("ChatMessage").create({speaker: getDocumentClass("ChatMessage").getSpeaker({actor}),
        content: `<div class="r21-chat"><h3>${escapeHTML(actor.name)}: new License</h3><p><strong>${escapeHTML(info.yantra)}</strong>, the ${escapeHTML(info.job)} Yantra.</p><p>${input.free ? "Starting Job or grant: no XP, no Macca" : `${cost} XP spent${input.manual ? " (Yantra Manual)" : ""}${input.buy ? ` · ${price}♄ paid for the Yantra` : " · the Yantra is not bought yet"}`}.</p></div>`});
      return null;
    });
  },
  getBasic22(event, target) {
    return guard(this, async () => {
      const actor = this.document, info = jobInfo22(target.dataset.job), mag = int(actor.toObject().system.mag);
      if (info?.kind !== "basic" || !basicHeld22(actor, info.job) || basicYantra22(actor, info.job)) return null;
      const input = await foundry.applications.api.DialogV2.prompt({classes: ["swords-fit-dialog"], window: {title: `Get · ${info.yantra}`},
        content: `<p>Put <strong>${escapeHTML(info.yantra)}</strong> on the sheet.</p><label class="attack-option"><input type="checkbox" name="pay" ${mag >= info.price ? "checked" : ""}> Pay ${info.price}♄ from Carried Mag (${mag.toLocaleString("en-US")}♄)</label><p class="hint">Clear the box if it was given, issued or already paid for.</p>`,
        ok: {label: "Get Yantra", callback: (event, button) => ({pay: button.form.elements.pay.checked})}, rejectClose: false});
      if (!input) return null;
      if (input.pay && mag < info.price) throw new Error(`${info.yantra} costs ${info.price}♄; you carry ${mag.toLocaleString("en-US")}♄.`);
      const data = await licensedItemData22({pack: "sects-21", id: info.yantraId, name: info.yantra});
      if (input.pay && info.price) await actor.update({"system.mag": mag - info.price});
      await actor.createEmbeddedDocuments("Item", [data]);
      return null;
    });
  },
  revokeBasic22(event, target) {
    return guard(this, async () => {
      if (!game.user?.isGM) return null;
      const job = target.dataset.job, rows = recorded22(this.document), row = rows.find(entry => entry.job === job);
      if (!row?.owned.includes("Y")) return null;
      row.owned = row.owned.filter(entry => entry !== "Y");
      return this.document.update({[`flags.${SYSTEM_ID}.licenses22`]: rows.filter(entry => JOB_BOARDS_22[entry.job] || entry.owned.length)});
    });
  },
  getLicensed22(event, target) {
    return guard(this, async () => {
      const job = target.dataset.job, pos = target.dataset.pos, tile = JOB_BOARDS_22[job]?.tiles.find(entry => entry.pos === pos);
      if (!tile) return null;
      const actor = this.document, mag = int(actor.toObject().system.mag), kind = tile.kind === "Gear" ? "Gear" : "Yantra";
      if (!held22(actor, job).includes(pos)) throw new Error(`${tile.name} is not Licensed yet.`);
      if (tileItem22(actor, tile)) return null;
      const input = await foundry.applications.api.DialogV2.prompt({classes: ["swords-fit-dialog"], window: {title: `Get · ${tile.name}`},
        content: `<p>Put <strong>${escapeHTML(tile.name)}</strong> on the sheet.</p><label class="attack-option"><input type="checkbox" name="pay" ${mag >= tile.price ? "checked" : ""}> Pay ${int(tile.price).toLocaleString("en-US")}♄ from Carried Mag (${mag.toLocaleString("en-US")}♄)</label><p class="hint">Clear the box if it was given, issued or already paid for.</p>`,
        ok: {label: `Get ${kind}`, callback: (event, button) => ({pay: button.form.elements.pay.checked})}, rejectClose: false});
      if (!input) return null;
      if (input.pay && mag < tile.price) throw new Error(`${tile.name} costs ${int(tile.price).toLocaleString("en-US")}♄; you carry ${mag.toLocaleString("en-US")}♄.`);
      const data = await licensedItems22(tile);
      if (input.pay) await actor.update({"system.mag": mag - tile.price});
      await actor.createEmbeddedDocuments("Item", data);
      return null;
    });
  },
  revokeLicense22(event, target) {
    return guard(this, async () => {
      if (!game.user?.isGM) return null;
      const job = target.dataset.job, pos = target.dataset.pos, rows = recorded22(this.document), row = rows.find(entry => entry.job === job);
      if (!row?.owned.includes(pos)) return null;
      const ok = await foundry.applications.api.DialogV2.confirm({classes: ["swords-fit-dialog"], window: {title: "Remove a License"}, content: `<p>Remove the recorded License for tile ${escapeHTML(pos)} on the ${escapeHTML(job)} Board? This is a correction: no XP is returned, and a Yantra or Gear of that name still on the sheet keeps the tile Licensed until it is removed.</p>`, rejectClose: false});
      if (!ok) return null;
      row.owned = row.owned.filter(entry => entry !== pos);
      return this.document.update({[`flags.${SYSTEM_ID}.licenses22`]: rows});
    });
  },
  eat22() { return guard(this, () => eat22(this.document)); },
  startWeek22() { return guard(this, () => startWeek22(this.document)); },
  refine22() { return guard(this, () => refine22(this.document)); },
  ascend22() { return guard(this, () => ascend22(this.document)); },
  perversion22() { return guard(this, () => gainPerversion22(this.document)); },
  craft22() { return guard(this, () => craft22(this.document)); },
  newProject22() { return guard(this, () => newProjectDialog22(this.document)); },
  rollProject22(event, target) { if (projects22(this.document).find(p => p.id === target.dataset.id)?.kind === "conviction") return guard(this, () => changeGodsMind21(this.document, {projectId: target.dataset.id})); return guard(this, () => rollProject22(this.document, target.dataset.id, {onDone: (actor, project) => project.kind === "craft" ? finishCraft22(actor, project) : null})); },
  removeProject22(event, target) {
    return guard(this, async () => {
      const ok = await foundry.applications.api.DialogV2.confirm({classes: ["swords-fit-dialog"], window: {title: "Remove Project"}, content: "<p>Remove this Project from the sheet? Nothing paid is returned.</p>", rejectClose: false});
      return ok ? removeProject22(this.document, target.dataset.id) : null;
    });
  },
  labor22() { return guard(this, () => labor22(this.document)); },
  rest22() { return guard(this, () => rest22(this.document)); },
  clearFatigue22() { return guard(this, () => clearFatigue22(this.document)); },
  stayAwake22() { return guard(this, () => stayAwake22(this.document)); },
  drink22() { return guard(this, () => drink22(this.document)); },
  bender22() { return guard(this, () => bender22(this.document)); },
  setFatigue22(event, target) {
    if (!this.isEditable) return null;
    const value = Number(target.dataset.value), current = Math.trunc(Number(this.document.system.fatigue) || 0);
    return this.document.update({"system.fatigue": Math.max(0, current === value ? value - 1 : value)});
  },
  settlement22() { return guard(this, () => settlement22(this.document)); },
  cook22() { return guard(this, () => cook22(this.document)); },
  forage22() { return guard(this, () => forage22(this.document)); },
  endMeal22() { return guard(this, () => endMealNow22(this.document)); },
  spendBuff22(event, target) { return guard(this, () => spendBuff22(this.document, target.dataset.key)); },
  hygiene22(event, target) { return guard(this, () => hygiene22(this.document, target.dataset.what)); },
  sleep22() {
    return guard(this, async () => int(this.document.toObject().system.flashes) ? this.document.update({"system.flashes": 0}) : null);
  },
  endTempFlame22() {
    return guard(this, async () => {
      const source = this.document.toObject().system;
      if (int(source.tempInstalled) > 0) throw new Error(`${int(source.tempInstalled)} Temp Flame is powering Installed Yantras. Release them first, then end the Temp Flame.`);
      return int(source.tempFlame) ? this.document.update({"system.tempFlame": 0}) : null;
    });
  },
  recoverFlame22() {
    return guard(this, async () => {
      const source = this.document.toObject().system;
      if (int(source.ardor?.burnt) <= 0 && int(source.scorch) <= 0) throw new Error("There is no Burnt Flame or Scorch to recover.");
      const back = recoverFlame21(source.ardor ?? {}, source.scorch, {burnt: 1}); // Scorch clears first
      return this.document.update({"system.ardor.burnt": back.burnt, "system.scorch": back.scorch});
    });
  },
  advanceEso21(event, target) {
    return guard(this, async () => {
      const index = int(target.dataset.index), source = this.document.toObject().system;
      const list = source.esoteric ?? [], entry = list[index];
      if (!entry) return null;
      const {next, xp} = advancementCost("cultivation", int(entry.value));
      const label = entry.name || "Esoteric Cultivation";
      if (int(source.xp) < xp) throw new Error(`${label} ${next} costs ${xp} XP; you have ${int(source.xp)}.`);
      const ok = await foundry.applications.api.DialogV2.confirm({classes: ["swords-fit-dialog"], window: {title: "Sidhi Progression"},
        content: `<p>Spend <strong>${xp} XP</strong> to raise ${escapeHTML(label)} to ${next}?</p><p class="hint">A new Cultivation star costs 3 × the new rating and must make sense in the fiction; otherwise it takes that many weeks of training. (2.2 p.198)</p>`,
        rejectClose: false});
      if (!ok) return null;
      // The whole list is written: an update addressed to one entry of an array ("system.esoteric.0.value") makes Foundry rebuild every entry from that fragment, blanking the names.
      return this.document.update({"system.esoteric": list.map((row, at) => at === index ? {...row, value: next} : row), ...spendXp22(source, xp)});
    });
  }
};
