// The Black Market: the Compendium Browser of Rules 2.2 and 2.1. The window only; what it knows and how it searches is in browse.mjs.
import * as B from "./browse.mjs?v=0.4.0";
import {itemFacts} from "./ink-item.mjs?v=0.4.0";
import {actorJob} from "./ink-skin.mjs?v=0.4.0";
import {enriched} from "./rich-text.mjs?v=0.4.0";
import {hiddenPack, isItem20, plays21, rulesLabel, rulesItems} from "./rules-version.mjs?v=0.4.0";
import {rulesNow} from "./ruleset.mjs?v=0.4.0";

const {ApplicationV2, HandlebarsApplicationMixin} = foundry.applications.api, SYSTEM = "10kswordsfoundry", ID = "tenk-browser", STEP = 80;
const at = name => `systems/${SYSTEM}/templates/browser/${name}.hbs`, WORLD = {Item: () => game.items, Actor: () => game.actors, RollTable: () => game.tables};

/** What was read of each compendium, by its id. */
const packs = new Map();
const folders = folder => { const names = []; for (let at = folder; at; at = at.folder) names.unshift(at.name); return names; };
const words = () => { const rules = rulesNow(); return {labels: Object.fromEntries(Object.entries(rules.PROFILES).map(([key, profile]) => [key, profile.label])), meridians: Object.fromEntries(Object.entries(rules.MERIDIANS_22 ?? {}).map(([key, entry]) => [key, entry.label]))}; };
/** World Beings and Tables are the GM's: they hold spoilers. */
const openPacks = () => game.packs.filter(pack => pack.visible && pack.documentName in WORLD && (pack.documentName === "Item" || game.user.isGM) && !hiddenPack(pack));

async function readPack(pack) {
  const index = await pack.getIndex({fields: [...B.INDEX_FIELDS[pack.documentName]]}), known = words();
  return {full: false, entries: [...index].map(raw => B.describe(raw, {documentName: pack.documentName, uuid: raw.uuid ?? pack.getUuid(raw._id), path: folders(pack.folders?.get(raw.folder)), origin: pack.metadata.label, ...known}))};
}
/** The long part, read once the list is up. */
async function readTexts(pack, held) {
  const field = B.TEXT_FIELD[pack.documentName], index = await pack.getIndex({fields: [...B.INDEX_FIELDS[pack.documentName], field]});
  const texts = new Map([...index].map(raw => [raw.uuid ?? pack.getUuid(raw._id), foundry.utils.getProperty(raw, field)]));
  for (const entry of held.entries) B.addText(entry, texts.get(entry.uuid));
  held.full = true;
}
function readWorld() {
  const known = words(), out = [];
  for (const [documentName, collection] of Object.entries(WORLD)) {
    if (documentName !== "Item" && !game.user.isGM) continue;
    for (const doc of documentName === "Item" ? rulesItems(game) : collection()) if (doc.testUserPermission(game.user, "OBSERVER")) out.push(B.addText(B.describe(doc._source, {documentName, uuid: doc.uuid, path: folders(doc.folder), ...known}), foundry.utils.getProperty(doc._source, B.TEXT_FIELD[documentName])));
  }
  return out;
}

/** Reads the compendiums not read yet; the labels of those that could not be. */
async function readIndexes() {
  const failures = [];
  await Promise.all(openPacks().filter(pack => !packs.has(pack.collection)).map(async pack => { try { packs.set(pack.collection, await readPack(pack)); } catch (error) { failures.push(pack.metadata.label); console.warn(`10,000 Swords | Could not read ${pack.collection}.`, error); } }));
  return failures;
}
const everything = () => [...openPacks().flatMap(pack => packs.get(pack.collection)?.entries ?? []), ...readWorld()].filter(entry => game.user.isGM || !entry.gm);
/** Every entry this user may see, for other windows that offer things to pick. */
export async function market() { await readIndexes(); return everything(); }
/** Reads the long texts still missing, so a search finds words in them. The entries `market` gave are filled in where they are. */
export async function marketTexts() { await Promise.all(openPacks().map(async pack => { const held = packs.get(pack.collection); if (held && !held.full) try { await readTexts(pack, held); } catch (error) { console.warn(`10,000 Swords | Could not read the texts in ${pack.collection}.`, error); } })); }

export class InkBrowser extends HandlebarsApplicationMixin(ApplicationV2) {
  static DEFAULT_OPTIONS = {id: ID, classes: ["tenk", "tenk-sheet", "tenk-browser"], window: {title: "Compendium Browser", resizable: true, contentClasses: ["tenk-body"]}, position: {width: 1040, height: 780},
    actions: {shelf: InkBrowser.#onShelf, job: InkBrowser.#onJob, star: InkBrowser.#onStar, clear: InkBrowser.#onClear, everywhere: InkBrowser.#onEverywhere, choose: InkBrowser.#onChoose, more: InkBrowser.#onMore, open: InkBrowser.#onOpen, give: InkBrowser.#onGive, copy: InkBrowser.#onCopy, roll: InkBrowser.#onRoll, retry: InkBrowser.#onRetry}};
  static PARTS = {mast: {template: at("mast")}, rail: {template: at("rail"), scrollable: [""]}, bar: {template: at("bar")}, list: {template: at("list"), scrollable: [".hits"]}, card: {template: at("card"), scrollable: [".found"]}};

  /** Open the one browser window. `ask` may name a `shelf`, `words`, a `job`, and the `actor` whose sheet asked. */
  static open(ask = null) {
    const app = foundry.applications.instances.get(ID) ?? new this();
    if (ask) { app.#actor = ask.actor?.uuid ?? app.#actor; app.#filters = {...B.emptyFilters(), shelf: ask.shelf ?? "", words: ask.words ?? "", job: ask.job ?? "", within: false}; app.#shown = STEP; }
    app.render({force: true}); return app;
  }
  /** Read again what changed, if the window is open. */
  static refresh = foundry.utils.debounce(() => foundry.applications.instances.get(ID)?.reload(), 400);

  #filters = B.emptyFilters(); #sort = "name"; #shown = STEP; #actor = null; #chosen = null; #entries = []; #failures = []; #reading = false;

  async #read() {
    this.#failures = await readIndexes(); this.#gather();
  }
  #gather() { this.#entries = everything(); }
  async #readTexts() {
    const waiting = openPacks().map(pack => [pack, packs.get(pack.collection)]).filter(([, held]) => held && !held.full); if (!waiting.length || this.#reading) return;
    this.#reading = true;
    await Promise.all(waiting.map(async ([pack, held]) => { try { await readTexts(pack, held); } catch (error) { held.full = true; console.warn(`10,000 Swords | Could not read the texts in ${pack.collection}.`, error); } }));
    this.#reading = false; if (this.rendered && this.#filters.words) this.render({parts: ["rail", "list"]});
  }
  async reload() { await this.#read(); if (!this.rendered) return; await this.render({parts: ["rail", "list", "card"]}); this.#readTexts(); }

  /** Who things are handed to: the sheet that opened this, else the chosen token, else the player's own character. */
  get #receiver() {
    const actor = (this.#actor && foundry.utils.fromUuidSync(this.#actor)) || canvas?.tokens?.controlled?.[0]?.actor || game.user.character;
    return actor?.isOwner && !actor.pack ? actor : null;
  }
  #facts(actor) {
    const source = actor.toObject().system; // the numbers as stored, not as effects show them
    return B.reachFacts({name: actor.name, xp: source.xp, mag: source.mag, licenses: actor.flags?.[SYSTEM]?.licenses22, esoteric: source.esoteric, items: actor.items.contents.map(item => ({type: item.type, name: item.name, sect: item.system.sect, ingested: item.system.ingested}))}, {first: plays21()});
  }

  async _prepareContext(options) {
    if (options.isFirstRender) await this.#read();
    const actor = this.#receiver, facts = actor ? this.#facts(actor) : null, f = this.#filters; if (!facts) f.within = false;
    const shelf = this.#entries.filter(entry => !f.shelf || entry.shelf === f.shelf), offer = B.offers(shelf);
    if (f.kind && !offer.kinds.some(([kind]) => kind === f.kind)) f.kind = ""; f.stars = f.stars.filter(star => offer.stars.includes(star)); if (f.job && !offer.jobs.has(f.job)) f.job = "";
    return {f, facts, offer, actor, rulesLabel: rulesLabel(), any: this.#entries.length > 0, isGM: game.user.isGM};
  }
  async _preparePartContext(id, context, options) {
    context = await super._preparePartContext(id, context, options);
    const make = {rail: this.#rail, bar: this.#bar, list: this.#list, card: this.#card}[id]; return make ? {...context, ...await make.call(this, context)} : context;
  }

  /** The number on a shelf counts what the search finds there. */
  #rail({f, facts, offer, actor}) {
    const count = {}, held = new Set(this.#entries.map(entry => entry.shelf)); let total = 0;
    for (const entry of this.#entries) if (B.matchesCommon(entry, f, facts)) { count[entry.shelf] = (count[entry.shelf] ?? 0) + 1; total++; }
    const shelves = [{key: "", label: "Everything", tip: "Every shelf at once", n: total, on: !f.shelf}, ...Object.entries(B.SHELVES).filter(([key]) => held.has(key)).map(([key, shelf]) => ({key, label: shelf.label, tip: shelf.tip, n: count[key] ?? 0, on: f.shelf === key, gm: shelf.gm}))];
    return {shelves, jobs: B.jobsInOrder(offer.jobs).map(job => ({job, on: f.job === job})), stars: f.shelf && offer.stars.length > 1 ? offer.stars.map(star => ({star, label: "✦".repeat(star), on: f.stars.includes(star)})) : [],
      kinds: f.shelf && offer.kinds.length > 1 ? Object.fromEntries([["", "All kinds"], ...offer.kinds.map(([kind, n]) => [kind, `${kind} (${n})`])]) : null, places: this.#entries.some(entry => entry.world) ? {"": "Everywhere", packs: "Compendiums", world: "This world"} : null,
      who: actor?.name ?? "", job: actor ? actorJob(actor) : "", anyFilter: !!(f.job || f.kind || f.stars.length || f.place || f.within)};
  }
  #bar() { return {sort: this.#sort, sorts: {name: "By name", stars: "By Stars", price: "By price"}}; }
  #list({f, facts}) {
    const found = B.sortEntries(this.#entries.filter(entry => B.matches(entry, f, facts)), this.#sort, f.words), rows = found.slice(0, this.#shown), elsewhere = f.shelf && !found.length ? this.#entries.filter(entry => B.matchesCommon(entry, f, facts)).length : 0;
    return {count: found.length === 1 ? "1 found" : `${found.length} found`, more: found.length - rows.length, elsewhere, empty: !found.length, failures: this.#failures.join(", "),
      rows: rows.map(entry => ({...entry, on: entry.uuid === this.#chosen, picture: entry.img && !/^(systems\/10kswordsfoundry\/assets\/icons|icons\/svg)\//.test(entry.img) ? entry.img : "", note: B.snippet(entry, f.words), one: f.shelf ? "" : B.SHELVES[entry.shelf].one, type: entry.documentName, icon: entry.img}))};
  }
  async #card({f, facts, actor, isGM}) {
    const entry = this.#entries.find(row => row.uuid === this.#chosen); if (!entry) return {card: null};
    const doc = await foundry.utils.fromUuid(entry.uuid); if (!doc) return {card: null, gone: true};
    const card = {...entry, one: B.SHELVES[entry.shelf].one, from: [entry.source, entry.world ? "this world" : entry.origin].filter(Boolean).join(" · "), figures: [], chips: [], lines: []};
    if (doc.documentName === "Item") { const {figures, chips, lines, kind} = itemFacts(doc); Object.assign(card, {figures, chips, lines, one: kind, html: await enriched(doc.system.description ?? "", doc)}); }
    if (doc.documentName === "Actor") Object.assign(card, being(doc), {html: await enriched(doc.system.notes ?? "", doc)});
    if (doc.documentName === "RollTable") Object.assign(card, {figures: [{label: "Dice", value: doc.formula, tip: "What to roll"}, {label: "Results", value: doc.results.size, tip: "How many lines it has"}], html: await enriched(doc.description ?? "", doc),
      results: await Promise.all(doc.results.contents.toSorted((a, b) => a.range[0] - b.range[0]).map(async result => ({on: result.range[0] === result.range[1] ? result.range[0] : `${result.range[0]}–${result.range[1]}`, name: result.name, html: await enriched(result.description ?? "", doc)})))});
    const item = doc.documentName === "Item", block = item && facts ? B.reachBlock(entry, facts) : "";
    return {card, give: item && actor ? actor.name : "", block, noReceiver: item && !actor, canCopy: !!doc.pack && isGM, copyLabel: item ? "Copy to Items" : "Bring into the world", canRoll: doc.documentName === "RollTable"};
  }

  async _onFirstRender(context, options) {
    await super._onFirstRender(context, options);
    const root = this.element, typed = foundry.utils.debounce(() => this.#show(["rail", "list"]), 150);
    root.addEventListener("input", event => { if (event.target.name === "words") { this.#filters.words = event.target.value; typed(); } });
    root.addEventListener("change", event => {
      const {name, value, checked} = event.target;
      if (name === "sort") { this.#sort = value; this.#show(["list"]); } else if (["kind", "place"].includes(name)) { this.#filters[name] = value; this.#show(); } else if (name === "within") { this.#filters.within = checked; this.#show(); }
    });
    root.addEventListener("dragstart", event => { const row = event.target.closest?.("[data-uuid]"); if (row) event.dataTransfer.setData("text/plain", JSON.stringify({type: row.dataset.type, uuid: row.dataset.uuid})); });
    root.addEventListener("dblclick", event => { if (event.target.closest(".hits [data-uuid]")) this.#openChosen(); });
    root.addEventListener("keydown", event => this.#onKey(event));
    root.querySelector("[name=words]")?.focus(); this.#readTexts();
  }
  async _onRender(context, options) { await super._onRender(context, options); this.element.dataset.job = this.#filters.job; }

  /** A narrow window puts the chosen entry under the list. */
  _onPosition(position) { super._onPosition(position); this.element?.classList.toggle("narrow", (Number(position.width) || 1040) < 840); }

  /** Up and down walk through the list, also straight from the search line. Enter there takes the first hit. */
  #onKey(event) {
    const list = [...this.element.querySelectorAll(".hits [data-action=choose]")], here = list.indexOf(document.activeElement), searching = event.target.name === "words"; if (!list.length || !(here >= 0 || searching)) return;
    const next = {ArrowDown: here + 1, ArrowUp: here - 1, ...(searching ? {Enter: 0} : {})}[event.key]; if (next === undefined) return;
    event.preventDefault(); if (next < 0) return this.element.querySelector("[name=words]").focus();
    const button = list[Math.min(next, list.length - 1)]; button.focus(); this.#choose(button.dataset.uuid);
  }
  /** Show the list from its top again, with whatever else a filter touches. */
  async #show(parts = ["rail", "list", "card"]) { this.#shown = STEP; await this.render({parts}); this.element?.querySelector(".hits")?.scrollTo(0, 0); }
  /** Mark the row without drawing the list again, so a double click and a drag still find it there. */
  #choose(uuid) {
    if (this.#chosen === uuid) return; this.#chosen = uuid;
    for (const row of this.element.querySelectorAll(".hits [data-uuid]")) { const on = row.dataset.uuid === uuid; row.classList.toggle("on", on); row.setAttribute("aria-pressed", String(on)); }
    return this.render({parts: ["card"]});
  }
  async #openChosen() { const doc = this.#chosen ? await foundry.utils.fromUuid(this.#chosen) : null; if (doc) return doc.sheet.render({force: true}); ui.notifications.warn("This entry is no longer available."); }

  static #onShelf(event, target) { this.#filters = {...this.#filters, shelf: target.dataset.shelf, kind: "", stars: []}; return this.#show(); }
  static #onJob(event, target) { this.#filters.job = this.#filters.job === target.dataset.pick ? "" : target.dataset.pick; return this.#show(); }
  static #onStar(event, target) { const star = Number(target.dataset.star), now = this.#filters.stars; this.#filters.stars = now.includes(star) ? now.filter(entry => entry !== star) : [...now, star]; return this.#show(); }
  static #onClear() { this.#filters = {...B.emptyFilters(), shelf: this.#filters.shelf}; return this.#show(["rail", "bar", "list", "card"]); }
  static #onEverywhere() { this.#filters = {...this.#filters, shelf: "", kind: "", stars: []}; return this.#show(); }
  static #onChoose(event, target) { return this.#choose(target.dataset.uuid); }
  static #onMore() { this.#shown += STEP; return this.render({parts: ["list"]}); }
  static #onOpen() { return this.#openChosen(); }
  static async #onRetry() { packs.clear(); await this.reload(); }
  /** Handed over as if it had been dropped on the sheet, so the sheet's own rules apply. */
  static async #onGive(event, target) {
    const actor = this.#receiver, item = await foundry.utils.fromUuid(this.#chosen); if (!actor || !item) return this.render({parts: ["card"]});
    target.disabled = true;
    try { if (await actor.sheet._onDropItem(new DragEvent("drop"), item)) { ui.notifications.info(`${item.name} added to ${actor.name}.`); await this.render({parts: ["rail", "list", "card"]}); } }
    catch (error) { ui.notifications.warn(error.message); }
    finally { target.disabled = false; }
  }
  static async #onCopy(event, target) {
    const doc = await foundry.utils.fromUuid(this.#chosen); if (!doc?.pack) return; target.disabled = true;
    try { const made = await WORLD[doc.documentName]().importFromCompendium(game.packs.get(doc.pack), doc.id); if (made) ui.notifications.info(`${made.name} is now in the sidebar.`); }
    catch (error) { ui.notifications.warn(error.message); } finally { target.disabled = false; }
  }
  static async #onRoll(event, target) { const table = await foundry.utils.fromUuid(this.#chosen); target.disabled = true; try { await table?.draw(); } catch (error) { ui.notifications.warn(error.message); } finally { target.disabled = false; } }
}

/** The figures of a World Being, as its own sheet works them out. */
function being(actor) {
  const system = actor.system, rules = rulesNow(), derived = system.r21 ?? rules.derive21(system, actor.items.contents), hp = Object.values(derived.parts ?? {}).map(part => part.max), names = type => actor.items.filter(item => type.includes(item.type)).map(item => item.name).join(", ");
  const lines = [["Fights with", ["weapon"]], ["Wears", ["fashion", "armor"]], ["Yantras", ["technique", "magick"]], ["Assets and Traits", ["asset", "trait", "gambit"]]].map(([label, type]) => [label, names(type)]).filter(([, text]) => text).map(([label, text]) => `${label}: ${text}`);
  return {figures: [{label: "Sidhi", value: system.sidhi ?? 0, tip: "Its Sidhi Stage: roughly how dangerous it is"}, {label: "HP a Part", value: hp.length ? (Math.min(...hp) === Math.max(...hp) ? hp[0] : `${Math.min(...hp)}–${Math.max(...hp)}`) : "–", tip: "What each Part of its Body can take"},
    {label: "Flame", value: system.ardor?.max ?? derived.flameMax ?? 0, tip: "Fuel for its Technicks and Magicks"}, {label: "Morale", value: derived.moraleMax ?? "–", tip: "How much it takes to break its will"}, {label: "Move", value: `${derived.movement?.basic ?? 0} m`, tip: "Metres each Tick"}],
    chips: Object.entries(rules.CORES).map(([key, core]) => `${core.abbr} ${system.cores?.[key] ?? 1}`), lines};
}

/** Call once in init: what changes in the world or a compendium is read again. */
export function registerInkBrowser() {
  Hooks.on("updateCompendium", pack => { packs.delete(pack.collection); InkBrowser.refresh(); });
  const changed = doc => { if (!doc.pack && !doc.parent && !isItem20(doc)) InkBrowser.refresh(); };
  for (const kind of Object.keys(WORLD)) for (const what of ["create", "update", "delete"]) Hooks.on(`${what}${kind}`, changed);
  Hooks.on("controlToken", foundry.utils.debounce(() => { const app = foundry.applications.instances.get(ID); if (app?.rendered) app.render({parts: ["rail", "list", "card"]}); }, 100));
}
