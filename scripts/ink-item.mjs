// The inked Item sheet for Rules 2.2 and 2.1. Rules 2.0.3 keeps the sheet in sheets.mjs, which this one builds on.
import {SwordsItemSheet as SharedSheet} from "./sheets.mjs?v=0.4.0";
import {Inked} from "./ink-base.mjs?v=0.4.0";
import {itemInk} from "./ink-item-view.mjs?v=0.4.0";
import {castProfile22} from "./casting22.mjs?v=0.4.0";
import {rulesNow} from "./ruleset.mjs?v=0.4.0";
import {plays21} from "./rules-version.mjs?v=0.4.0";

const at = name => `systems/10kswordsfoundry/templates/item-sheet/${name}.hbs`, page = name => ({template: at(name), scrollable: [""]});

/** The figures, tags and lines of an Item, for its own sheet and for the Compendium Browser. `bearer` is the Actor who carries it, if any. */
export function itemFacts(item, {bearer = null, system = item.system} = {}) {
  const first = plays21(), rules = rulesNow(), items = bearer?.items?.contents ?? [], cores = bearer?.system?.cores ?? null, wearable = ["fashion", "accessory", "gear", "armor", "salvage"].includes(item.type);
  const profile = item.type === "weapon" ? rules.weaponProfile21(system, {cores, core: cores ? rules.bestWeaponCore21(system, cores) : null}) : null;
  const coverage = wearable ? ["head", "torso", "rarm", "larm", "rleg", "lleg"].map(key => ({key, label: rules.PARTS[key].label, value: system.r21?.coverage?.[key] ?? 0})) : [];
  return itemInk({type: item.type, system, first, profile, cast: item.type === "magick" && !first ? castProfile22(item) : null, owned: !!cores, coverage,
    barang: items.filter(entry => entry.type === "barang").map(entry => ({sect: entry.system.sect, ingested: entry.system.ingested})), sects: items.filter(entry => ["technique", "magick"].includes(entry.type)).map(entry => entry.system.sect)});
}

// Same class name as the shared sheet: Foundry stores a chosen sheet as "10kswordsfoundry.SwordsItemSheet".
export class SwordsItemSheet extends Inked(SharedSheet) {
  static MOVED = {combat: "details", notes: "overview"};
  static DEFAULT_OPTIONS = {classes: ["tenk", "tenk-sheet", "tenk-item"], position: {width: 560, height: 640}, window: {resizable: true, contentClasses: ["tenk-body"]}};
  static PARTS = {mast: {template: at("mast")}, tabs: {template: "systems/10kswordsfoundry/templates/sheet/tabs.hbs"}, read: page("read"), details: page("details"), effects: page("effects")};

  async _prepareContext(options) {
    const context = await super._prepareContext(options), item = this.document, system = context.system, head = ["head", "torso", "rarm", "larm", "rleg", "lleg"]; context.coverage21.sort((a, b) => head.indexOf(a.key) - head.indexOf(b.key));
    return Object.assign(context, {editable: this.isEditable, isGoods: !["technique", "magick", "trait", "gambit", "asset", "barang", "job", "license", "weaponMod", "ammunition"].includes(item.type), soaks: context.coverage21.some(part => Number(part.value) > 0), wears: ["fashion", "armor"].includes(item.type),
      looseAmmo: !!system.ammo?.type || Number(system.ammo?.quantity) > 0, ink: itemFacts(item, {system, bearer: item.parent?.documentName === "Actor" ? item.parent : null})});
  }
}
