// What the inked Item sheet shows: a name for the kind, the figures that matter in play, and what it can do. Pure: no Foundry globals.
import {inkJob} from "./ink-view.mjs?v=0.4.0";

const int = value => Math.trunc(Number(value) || 0), money = value => `${int(value).toLocaleString("en-US")}♄`;
const signed = value => `${int(value) >= 0 ? "+" : "−"}${Math.abs(int(value))}`;
const KIND = {weapon: "Weapon", fashion: "Armor & Fashion", armor: "Armor", accessory: "Accessory", gear: "Gear", salvage: "Salvage", ammunition: "Ammunition", weaponMod: "Weapon Mod", technique: "Technick", magick: "Magick",
  trait: "Trait", gambit: "Gambit", asset: "Asset", barang: "Barang", job: "Class", license: "License"};
export const itemKind = type => KIND[type] ?? "Item";
const RARITY = {uncommon: "Uncommon", enhanced: "Enhanced", rare: "Rare", deluxe: "Deluxe", prestige: "Prestige"};
const AREA = {circle: "circle", cone: "cone", ray: "line"};

export const ITEM_TABS = Object.freeze([{key: "overview", label: "Read", tip: "What it is and what it does"}, {key: "details", label: "Details", tip: "Every value behind it, to change"}, {key: "effects", label: "Effects", tip: "Active Effects it carries"}]);

/** The printed tags as chips, without what the header already says. */
export function tagChips(system = {}, kind = "") {
  const said = new Set([kind, system.sect, system.rarity, RARITY[system.rarity]].filter(Boolean).map(text => String(text).toLowerCase()));
  return [...new Set(String(system.tags ?? "").split(",").map(tag => tag.trim()))].filter(tag => tag && !/^2\.\d$/.test(tag) && !said.has(tag.toLowerCase()));
}

/**
 * `profile` is weaponProfile21() for a weapon, `cast` castProfile22() for a 2.2 Magick, `owned` true when a character carries it (then the damage is that character's).
 * `coverage` and `mods` come from the sheet context.
 */
export function itemInk({type = "gear", system = {}, barang = [], sects = [], profile = null, cast = null, owned = false, coverage = [], first = false} = {}) {
  const r21 = system.r21 ?? {}, kind = itemKind(type), figures = [], lines = [];
  const add = (label, value, tip, small = "") => { if (value !== "" && value !== null && value !== undefined) figures.push({label, value: String(value), small, tip}); };
  const page = (now, before) => first ? before ? ` (2.1 ${before})` : "" : now ? ` (2.2 ${now})` : "";
  if (type === "weapon" && profile) {
    add("Damage", owned ? profile.damage : profile.damageText, `Damage of one landed hit, before Soak: ${profile.damageText}${owned ? ", with its bearer's Cores" : ""}${page("p.326", "p.192")}.`, owned ? profile.damageText : "");
    add(profile.ranged ? "Range" : "Reach", `${profile.range} m`, profile.ranged ? "How far it shoots. Past that, dice are lost with distance." : "How far away a foe can stand and still be struck.");
    if (profile.ranged) { add("Rate", profile.rate, "Shots it can loose in one attack."); if (int(r21.capacity)) add("Capacity", int(r21.capacity), "Rounds it holds before a reload."); }
    if (int(profile.spd)) add("Speed", signed(profile.spd), "Added to Recovery: how many more Ticks until its bearer is READY again after attacking with it.");
    if (profile.bonus) add("Dice", signed(profile.bonus), "Extra dice on attacks with it.");
    if (int(r21.shield)) add("Shield", int(r21.shield), "Soak it gives while held.");
    lines.push(...(profile.notes ?? []));
  }
  if (["technique", "magick"].includes(type)) {
    add("Burn", int(system.burnArdor), "✹ Flame spent when it is used. Burnt Flame returns 1 per week.");
    add("Install", int(system.installArdor), "❂ Flame set aside while it is active. It comes back when you Release it.");
    if (type === "magick") {
      if (first) { add("Potency", int(r21.potency) || 1, "Charges needed before the Magick unleashes. Each Strike on the Casting Check is one (2.1 p.98)."); add("Cast Time", r21.castTime || "—", "How long it takes to cast."); }
      else if (cast) { add("Cast Time", cast.castTime ?? (r21.castTime || "—"), "Ticks from declaring the Magick to the Cast Tick (2.2 p.281)."); add("Check", cast.opposed ? `vs ${cast.versus}` : `Demand ${cast.demand}`, "What the Casting Check has to beat (2.2 p.281)."); }
      if (system.mantra) lines.push(`Mantra: ${system.mantra}`);
      if (system.mudra) lines.push(`Mudra: ${system.mudra}, ${int(system.mudraHands) === 2 ? "both hands" : "one hand"}`);
    }
    if (AREA[system.areaShape] && int(system.areaSize)) add("Area", `${int(system.areaSize)} m`, `The size of its ${AREA[system.areaShape]}.`, AREA[system.areaShape]);
  }
  const covered = coverage.filter(part => int(part.value) > 0);
  if (covered.length) { const same = covered.every(part => int(part.value) === int(covered[0].value)); add("Soak", same ? int(covered[0].value) : `${Math.min(...covered.map(part => int(part.value)))}–${Math.max(...covered.map(part => int(part.value)))}`, "Damage each covered Part ignores before it loses HP. Soak is worn down as it absorbs.");
    lines.push(`Covers ${covered.map(part => `${part.label} ${int(part.value)}`).join(", ")}.`); }
  if (int(system.ardor) && type === "fashion") add("Flame", signed(system.ardor), "Added to its wearer's maximum Flame.");
  if (int(r21.morale)) add("Morale", signed(r21.morale), "Added to its wearer's maximum Morale.");
  if (type === "asset") { add("Stars", int(system.stars), "How strongly it holds true, from 1 to 5."); if (system.detail) lines.push(system.detail); }
  if (type === "barang") { if (system.cultivation) add("Cultivation", system.cultivation, "The Job Cultivation it lets you learn."); if (system.weapons) lines.push(`Used with ${system.weapons}.`); lines.push(system.ingested ? "Ingested." : "Not ingested."); }
  if (type === "trait" && int(system.level) > 1) add("Level", int(system.level), "How many times it was taken.");
  if (type === "ammunition") add("Rounds", int(system.quantity), "What is left in this stack. Attacks use it up.");
  else if (int(system.quantity) > 1 || system.quantity === 0) add("Quantity", int(system.quantity), "How many you have.");
  if (Number(r21.weight)) add("Weight", `${Number(r21.weight)} kg`, "Weight of one. It counts toward what you can carry.");
  if (int(system.magCost)) add("Price", money(system.magCost), "What one costs, in Macca.");
  const use = system.consumable;
  if (use?.enabled) {
    const does = [use.allHealth ? "heals all HP" : int(use.health) ? `heals ${int(use.health)} HP` : "", use.allBurntArdor ? "returns all burnt Flame" : int(use.burntArdor) ? `returns ${int(use.burntArdor)} burnt Flame` : "", !first && int(use.tempFlame) ? `gives ${int(use.tempFlame)} Temp Flame` : "", int(use.morale) ? `returns ${int(use.morale)} Morale` : "", !first && use.flashReset ? "refreshes Flash" : ""].filter(Boolean);
    lines.push(`Using it consumes one${does.length ? ` and ${does.join(", ")}` : ""}.`);
  }
  const own = [system.sect, ...String(system.tags ?? "").split(",").map(tag => tag.trim())], job = inkJob(own.filter(Boolean).slice(0, 2).map(sect => ({sect}))) || inkJob(barang, sects);
  return {job, kind, rarity: RARITY[system.rarity] ?? "", line: [system.sect, system.source].filter(Boolean).join(" · "), chips: tagChips(system, kind), figures, lines: lines.filter(Boolean), tabs: ITEM_TABS};
}
