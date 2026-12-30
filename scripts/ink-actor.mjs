// The inked character and World Being sheet for Rules 2.2 and 2.1. Rules 2.0.3 keeps the sheet in sheets.mjs, which this one builds on.
import {SwordsActorSheet as SharedSheet} from "./sheets.mjs?v=0.4.0";
import {Inked} from "./ink-base.mjs?v=0.4.0";
import {inkContext} from "./ink-view.mjs?v=0.4.0";
import {enriched} from "./rich-text.mjs?v=0.4.0";
import {plays21, rulesLabel} from "./rules-version.mjs?v=0.4.0";

const at = name => `systems/10kswordsfoundry/templates/sheet/${name}.hbs`, SHARED = [at("why"), at("row")];
const page = name => ({template: at(name), templates: SHARED, scrollable: [""]});

// Same class name as the shared sheet: Foundry stores a chosen sheet as "10kswordsfoundry.SwordsActorSheet".
export class SwordsActorSheet extends Inked(SharedSheet) {
  static MOVED = {state: "combat", effects: "notes"};
  static DEFAULT_OPTIONS = {classes: ["tenk", "tenk-sheet"], position: {width: 800, height: 860}, window: {resizable: true, contentClasses: ["tenk-body"]}};
  static PARTS = {mast: {template: at("mast")}, tabs: {template: at("tabs")}, self: page("self"), violence: page("violence"), gear: page("gear"), licenses: page("licenses"), identity: page("identity"), downtime: page("downtime"), notes: page("notes")};

  #tips = new Map();

  _configureRenderParts(options) {
    const parts = super._configureRenderParts(options);
    if (plays21()) delete parts.downtime;
    return parts;
  }

  async _prepareContext(options) {
    const context = await super._prepareContext(options), first = plays21(), document = this.document, yantras = document.items.filter(item => ["technique", "magick"].includes(item.type));
    const texts = Object.fromEntries(await Promise.all(yantras.map(async item => [item.id, await this.#tip(item)])));
    let engine = "strikes"; try { engine = game.settings.get("10kswordsfoundry", "ktbEngine21"); } catch { /* not registered in tests */ }
    return Object.assign(context, {book21: first, rulesLabel: rulesLabel(), editable: this.isEditable, ink: inkContext(context, {first, being: document.type === "npc", sects: yantras.map(item => item.system.sect), stored: document.toObject().system, texts, engine})});
  }

  /** An item's description, enriched once and again only when its text changes. */
  async #tip(item) {
    const text = item.system?.description ?? "", known = this.#tips.get(item.id);
    if (known?.text === text) return known.html;
    const html = await enriched(text, item); this.#tips.set(item.id, {text, html}); return html;
  }

  /** Item rows: draggable, with the item's text as their tooltip. */
  async _dressRow(row, item) {
    row.draggable = this.isEditable;
    if (row.matches(".yantra")) return; // its text is on the card
    row.dataset.tooltip = await this.#tip(item); row.dataset.tooltipClass = "tenk-tip";
  }
}
