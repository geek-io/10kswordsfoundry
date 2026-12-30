// The World Being creator for GMs (Rules 2.2 and 2.1). The window; what a draft is and how its numbers work is in being-maker-rules.mjs.
import * as M from "./being-maker-rules.mjs?v=0.4.0";
import {SHELVES, emptyFilters, matches, sortEntries} from "./browse.mjs?v=0.4.0";
import {market, marketTexts} from "./ink-browser.mjs?v=0.4.0";
import {Inked} from "./ink-base.mjs?v=0.4.0";
import {inkJob, coreWord} from "./ink-view.mjs?v=0.4.0";
import {itemKind} from "./ink-item-view.mjs?v=0.4.0";
import {afterPress} from "./ink-press.mjs?v=0.4.0";
import {inBoardOrder} from "./ink-discovery-view.mjs?v=0.4.0";
import {BASIC_JOBS_22, JOB_BOARDS_22} from "./licenses22.mjs?v=0.4.0";
import {plays21, rulesLabel} from "./rules-version.mjs?v=0.4.0";
import {rulesNow} from "./ruleset.mjs?v=0.4.0";

const {ApplicationV2, HandlebarsApplicationMixin, DialogV2} = foundry.applications.api, SYSTEM = "10kswordsfoundry", ID = "tenk-being", ROWS = 40;
const at = name => `systems/${SYSTEM}/templates/${name}.hbs`, int = value => Math.trunc(Number(value) || 0), stars = value => "✦".repeat(Math.max(0, int(value)));
const STEPS = {start: ["Start from", "What is out there?"], who: ["Who", "Who, or what, is it?"], body: ["Body", "What does it take to stop it?"], skills: ["Cultivations", "What is it good at?"], arms: ["Arms & Yantras", "What does it bring to a fight?"]};
const INTRO = {start: "Begin with nothing, or with anyone from the Bestiary or this world, and change what you like. You can press Create at any moment.",
  who: "Only the name is needed. The rest goes into its notes, where only you can read it.", body: "Type what a figure should add up to. Speed, Dash and Step follow from the Cores.",
  skills: "Write the Stars beside what it knows. A Check rolls a Core and a Cultivation together.", arms: "Search below, or drop Items here from a sidebar or the Compendium Browser. Weapons arrive readied and armor worn."};
const FINDS = ["weapons", "armor", "technicks", "magicks", "barang", "assets", "goods"];
const option = (value, label, now) => ({value, label, selected: String(value) === String(now)});

export class BeingMaker extends Inked(HandlebarsApplicationMixin(ApplicationV2)) {
  static DEFAULT_OPTIONS = {id: ID, classes: ["tenk", "tenk-sheet", "tenk-discovery", "tenk-being"], window: {title: "World Being creator", resizable: true, contentClasses: ["tenk-body"]}, position: {width: 1080, height: 800},
    actions: {goto: BeingMaker.#onGoto, base: BeingMaker.#onBase, blank: BeingMaker.#onBlank, anyone: BeingMaker.#onAnyone, picture: BeingMaker.#onPicture, rollTable: BeingMaker.#onRollTable, addEsoteric: BeingMaker.#onAddEsoteric, removeEsoteric: BeingMaker.#onRemoveEsoteric,
      rollJob: BeingMaker.#onRollJob, toggleLicense: BeingMaker.#onToggleLicense, addItem: BeingMaker.#onAddItem, removeItem: BeingMaker.#onRemoveItem, addTrait: BeingMaker.#onAddTrait, inspect: BeingMaker.#onInspect, create: BeingMaker.#onCreate}};
  static PARTS = {mast: {template: at("being/mast")}, rail: {template: at("discovery/rail"), scrollable: [""]}, step: {template: at("being/step"), templates: [...Object.keys(STEPS).map(step => at(`being/${step}`)), at("discovery/picks"), at("discovery/tiles")], scrollable: [""]}, foot: {template: at("discovery/foot")}, you: {template: at("being/it"), scrollable: [""]}};

  /** One window, and one draft that stays while the world is open. */
  static open() {
    if (!game.user.isGM) return ui.notifications.warn("Only a GM can make World Beings here.");
    const app = foundry.applications.instances.get(ID) ?? this.#kept ?? (this.#kept = new this()); return app.render({force: true});
  }
  static #kept = null;

  step = "start"; draft = M.blankDraft(rulesNow()); touched = false; made = null;
  find = {base: "", stage: "", words: "", shelf: "weapons"}; trait = {name: "", text: ""};
  #entries = []; #tables = []; #after = draw => draw(); #typed = null; #shown = null; #busy = false;

  async _prepareContext(options) {
    if (options?.isFirstRender || !this.#entries.length) { this.#entries = await market(); this.#tables = this.#entries.filter(entry => entry.documentName === "RollTable"); }
    const rules = rulesNow(), {draft} = this, keys = Object.keys(STEPS), here = keys.indexOf(this.step), [name, title] = STEPS[this.step];
    const actor = this.#preview(), row = (key, index) => ({key, number: String(index + 1), name: STEPS[key][0], active: key === this.step, todo: false, tip: key === "who" && !draft.name.trim() ? "it still needs a name" : "open this page"});
    const context = {uid: ID, railLabel: "Pages", book: rulesLabel(), first: plays21(), title, intro: INTRO[this.step], place: `${here + 1} of ${keys.length} · ${name}`, is: {[this.step]: true}, steps: keys.map(row), previous: keys[here - 1] ? row(keys[here - 1], here - 1) : null, next: keys[here + 1] ? row(keys[here + 1], here + 1) : null,
      notes: this.step === "arms" ? M.remarks(draft, rules) : [], draft, it: this.#statBlock(actor, rules), made: this.made, ink: {job: this.#job()}};
    return Object.assign(context, this[`_${this.step}`](rules, actor));
  }
  #job() { return inkJob(this.draft.items.filter(item => item.type === "barang").map(item => ({sect: item.system.sect, ingested: item.system.ingested})), this.draft.items.filter(item => ["technique", "magick"].includes(item.type)).map(item => item.system.sect)); }
  /** The draft as an Actor that is never saved, so every figure shown is the one its sheet will show. */
  #preview() {
    const source = M.beingSource({...this.draft, name: this.draft.name.trim() || "Unnamed"}, rulesNow());
    return new (foundry.utils.getDocumentClass("Actor"))({...source, items: source.items.map(item => ({...item, _id: foundry.utils.randomID()}))});
  }
  #statBlock(actor, rules) {
    const system = actor.system, r = system.r21 ?? rules.derive21(system, actor.items.contents), hp = M.PARTS.map(key => r.parts[key].max), soak = M.PARTS.map(key => r.parts[key].soakMax), span = list => Math.min(...list) === Math.max(...list) ? String(list[0]) : `${Math.min(...list)}–${Math.max(...list)}`;
    const speed = Math.max(3, int(r.ticks?.speed)) || 4, named = type => actor.items.filter(item => type.includes(item.type)).map(item => item.name).join(", ");
    const skills = [...Object.entries(system.skills ?? {}).filter(([key, value]) => int(value) && rules.CULTIVATIONS_21[key]).map(([key, value]) => [rules.CULTIVATIONS_21[key].label, int(value)]), ...(system.esoteric ?? []).filter(row => row.name).map(row => [row.name, int(row.value)])].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]));
    return {name: this.draft.name.trim() || "Unnamed", unnamed: !this.draft.name.trim(), genus: this.draft.genus.trim(), sidhi: system.sidhi, img: this.draft.img,
      figures: [["HP a Part", span(hp), "What each Part can take"], ["Soak", span(soak), "What armor and hide take off a hit"], ["Flame", system.ardor.max, "Fuel for its Yantras"], ["Morale", r.moraleMax, "How much it takes to break its will"], ["Speed", speed, "Ticks between its Acts: lower is faster"], ["Move", `${r.movement.basic} m`, `Dash ${r.movement.dash} m, Step ${r.movement.step} m`]].map(([label, value, tip]) => ({label, value, tip})),
      cores: M.CORE_KEYS.map(key => ({label: rules.CORES[key].abbr, value: int(system.cores[key])})), skills: skills.slice(0, 8).map(([label, value]) => ({label, value: stars(value)})), more: Math.max(0, skills.length - 8),
      weapons: actor.items.filter(item => item.type === "weapon").map(item => this.#weapon(item, system, rules)), yantras: named(["technique", "magick"]), wears: named(["fashion", "armor"]), traits: named(["trait", "asset", "gambit"])};
  }
  #weapon(item, system, rules) {
    const core = rules.bestWeaponCore21(item.system, system.cores), profile = rules.weaponProfile21(item.system, {cores: system.cores, core}), base = rules.PROFILES[item.system.r21?.profile] ?? {};
    return {name: item.name, line: `${int(system.cores[core]) + int(system.skills?.[base.skill])}d · ${profile.damage} damage${profile.range ? ` · ${profile.range} m` : ""}`};
  }

  // ---- What each page needs --------------------------------------------------------------------------------------------------------------
  _start() {
    const words = this.find.base.toLocaleLowerCase().split(/\s+/).filter(Boolean), all = M.families(this.#entries.filter(entry => entry.documentName === "Actor" && entry.type === "npc"));
    const found = all.filter(row => words.every(word => `${row.name} ${row.kind} ${row.origin}`.toLocaleLowerCase().includes(word)) && (!this.find.stage || row.versions.some(version => String(version.sidhi) === this.find.stage)));
    return {find: this.find, stages: {"": "Any Sidhi", ...Object.fromEntries([0, 1, 2, 3, 4, 5, 6].map(n => [n, `Sidhi ${n}`]))}, isBlank: !this.draft.from, families: found.map(row => ({...row, where: row.origin ? row.kind : `This world${row.kind ? `, ${row.kind}` : ""}`, versions: row.versions.map(version => ({...version, on: version.uuid === this.draft.fromUuid})), on: row.versions.some(version => version.uuid === this.draft.fromUuid)})), none: !found.length};
  }
  _who() {
    const {draft} = this, D = CONST.TOKEN_DISPOSITIONS;
    return {canRollDoing: !!this.#table("What Is It Doing?"), canRollWants: !!this.#table("What Does It Want?"), moods: [option(D.HOSTILE, "Hostile", draft.disposition), option(D.NEUTRAL, "Neutral", draft.disposition), option(D.FRIENDLY, "Friendly", draft.disposition)],
      folders: {"": "No folder", ...Object.fromEntries(game.folders.filter(folder => folder.type === "Actor").sort((a, b) => a.name.localeCompare(b.name)).map(folder => [folder.id, folder.name]))}};
  }
  _body(rules, actor) {
    const system = actor.system, r = system.r21 ?? rules.derive21(system, actor.items.contents), own = M.figures(this.draft, rules), parts = M.PARTS.map(key => ({key, label: rules.PARTS[key].label, hp: r.parts[key].max, soak: r.parts[key].soakMax})), same = field => parts.every(part => part[field] === parts[0][field]) ? parts[0][field] : "";
    return {sidhis: [0, 1, 2, 3, 4, 5, 6].map(n => option(n, String(n), system.sidhi)), coreRows: M.CORE_KEYS.map(key => ({key, label: rules.CORES[key].label, value: int(system.cores[key]), word: coreWord(system.cores[key])})), parts, allHp: same("hp"), allSoak: same("soak"),
      totals: [["flame", "Max Flame", system.ardor.max, `This rulebook gives ${rules.flameMaximum21(system.sidhi)} at Sidhi ${system.sidhi}`], ["morale", "Morale", own.moraleMax, "1 + Heart + Stillness, unless you set it"], ["move", "Move, metres a Tick", own.movement.basic, "Motorics, unless you set it"], ["mag", "Macca carried", system.mag, "What can be taken off it"]].map(([key, label, value, tip]) => ({key, label, value: int(value), tip}))};
  }
  _skills(rules) {
    const {system} = this.draft;
    return {skillRows: Object.entries(rules.CULTIVATIONS_21).map(([key, skill]) => ({key, label: skill.label, text: skill.text ?? skill.label, core: rules.CORES[skill.core]?.abbr ?? "", value: int(system.skills[key])})), esoteric: system.esoteric.map((row, index) => ({...row, index, cores: Object.fromEntries(M.CORE_KEYS.map(key => [key, rules.CORES[key].abbr]))}))};
  }
  _arms(rules, actor) {
    const filters = {...emptyFilters(), words: this.find.words, shelf: this.find.shelf}, found = sortEntries(this.#entries.filter(entry => entry.documentName === "Item" && matches(entry, filters)), "name", this.find.words), weapons = actor.items.contents;
    return {...this.#board(), find: this.find, trait: this.trait, finds: FINDS.map(key => ({value: key, label: SHELVES[key].label, selected: key === this.find.shelf})), rows: found.slice(0, ROWS), more: Math.max(0, found.length - ROWS), one: SHELVES[this.find.shelf].one,
      jobs: plays21() ? null : [option("", "No Basic Job", this.draft.job?.name ?? ""), ...Object.entries(BASIC_JOBS_22).map(([job, row]) => option(job, `[${row.code[0]}][${row.code[1]}] ${job}, ${row.status}`, this.draft.job?.name))],
      carried: this.draft.items.map((item, index) => { const word = M.readies(item); return {index, name: item.name, kind: itemKind(item.type), line: item.type === "weapon" ? this.#weapon(weapons[index], actor.system, rules).line : "", word, on: !!item.system.equipped}; })};
  }

  /** The Advanced Jobs (2.1: Sects) on offer, and the Licenses of the one chosen: its Board, or its list where the rulebook prints none. */
  #board() {
    const {draft} = this, first = plays21(), word = first ? "Sect" : "Advanced Job", sect = draft.sect, stars = M.sectStars(draft);
    const jobs = this.#entries.filter(entry => entry.shelf === "barang" && entry.job && !entry.world).sort((a, b) => a.jobName.localeCompare(b.jobName));
    return {word, sects: [option("", `No ${word}`, sect?.uuid ?? ""), ...jobs.map(entry => option(entry.uuid, `${entry.jobName}, ${entry.cultivation}`, sect?.uuid))], sect: sect ? {...sect, stars: [1, 2, 3, 4, 5].map(n => option(n, "✦".repeat(n), stars)),
      rows: this.#tiles().map(tile => ({cultivation: sect.cultivation, uuid: tile.uuid, name: tile.name, pos: tile.board, start: JOB_BOARDS_22[sect.job]?.tiles.some(row => row.pos === tile.board && row.start), typeLabel: itemKind(tile.type), starText: "✦".repeat(tile.stars), description: foundry.utils.escapeHTML(tile.text), chosen: M.hasLicense(draft, tile), weak: tile.stars > stars}))} : null};
  }
  #tiles() {
    const job = this.draft.sect?.job, list = this.#entries.filter(entry => job && entry.documentName === "Item" && entry.job === job && !entry.world && !entry.basic && entry.cultivation && !["barang", "origins"].includes(entry.shelf) && (plays21() || entry.board));
    return inBoardOrder(list.map(entry => ({...entry, pos: entry.board})).sort((a, b) => a.stars - b.stars || a.name.localeCompare(b.name)));
  }

  // ---- Fields ---------------------------------------------------------------------------------------------------------------------------
  async _onFirstRender(context, options) {
    await super._onFirstRender(context, options);
    const root = this.element, wait = afterPress(root); this.#after = draw => wait(() => { if (this.rendered) draw(); });
    root.addEventListener("input", event => this.#onField(event, true)); root.addEventListener("change", event => this.#onField(event, false));
    marketTexts().then(() => this.#after(() => this.render({parts: ["step"]})));
    root.addEventListener("dragover", event => event.preventDefault()); root.addEventListener("drop", event => this.#onDrop(event));
  }
  async _onRender(context, options) {
    await super._onRender(context, options);
    if (this.step !== this.#shown) { this.element.querySelector(".step")?.scrollTo(0, 0); this.#shown = this.step; }
  }
  _onPosition(position) { super._onPosition(position); this.element?.classList.toggle("narrow", (Number(position.width) || 1080) < 860); }
  _onClose(options) { super._onClose(options); clearTimeout(this.#typed); this.#shown = null; }

  #onField(event, typing) {
    const input = event.target, text = input.tagName === "TEXTAREA" || ["text", "search"].includes(input.type); if (text !== typing) return;
    const {find, trait, field} = input.dataset, value = input.type === "checkbox" ? input.checked : input.value; let parts;
    if (find) { this.find[find] = value; parts = ["step"]; } else if (trait) { this.trait[trait] = value; return; } else if (field) { this.#set(field, value); parts = typing ? ["rail", "you"] : ["mast", "rail", "step", "foot", "you"]; } else return;
    clearTimeout(this.#typed); if (typing) this.#typed = setTimeout(() => this.#after(() => this.render({parts})), find ? 180 : 250); else this.#after(() => this.render({parts}));
  }
  #set(path, value) {
    const {draft} = this, rules = rulesNow(), [area, one, two] = path.split("."); this.touched = true; this.made = null;
    if (area === "core") M.setCore(draft, one, value); else if (area === "skill") M.setSkill(draft, one, value); else if (area === "figure") { if (value !== "") M.setFigure(draft, two ? `${one}.${two}` : one, value, rules); }
    else if (area === "esoteric") draft.system.esoteric[one][two] = two === "value" ? Math.max(0, Math.min(10, int(value))) : value;
    else if (area === "ready") draft.items[one].system.equipped = value; else if (area === "job") return this.#takeJob(value); else if (area === "sect") return this.#takeSect(value); else if (area === "sectStars") M.setSectStars(draft, value); else if (area === "disposition") draft.disposition = int(value); else if (area in draft) draft[area] = value;
  }

  // ---- Buttons --------------------------------------------------------------------------------------------------------------------------
  static #onGoto(event, target) { this.step = target.dataset.step; return this.render(); }
  async #replaceable() { return !this.touched || await DialogV2.confirm({window: {title: "Start again from this?"}, content: "<p>What you changed so far is replaced.</p>", rejectClose: false}); }
  async #begin(uuid) {
    const actor = await foundry.utils.fromUuid(uuid); if (actor?.documentName !== "Actor" || actor.type !== "npc") return ui.notifications.warn("Only a World Being can be the starting point.");
    if (!await this.#replaceable()) return;
    this.draft = M.draftFrom(actor.toObject(), rulesNow(), {uuid, folder: this.draft.folder}); this.touched = false; this.made = null; return this.render();
  }
  static #onBase(event, target) { return this.#begin(target.dataset.uuid); }
  static async #onBlank() { if (!await this.#replaceable()) return; this.draft = M.blankDraft(rulesNow(), this.draft.folder); this.touched = false; this.made = null; return this.render(); }
  static #onAnyone() { const all = this._start().families.flatMap(row => row.versions.filter(version => !this.find.stage || String(version.sidhi) === this.find.stage)); return all.length ? this.#begin(all[Math.floor(Math.random() * all.length)].uuid) : undefined; }
  static #onPicture() { return new foundry.applications.apps.FilePicker.implementation({type: "image", current: this.draft.img, callback: path => { this.draft.img = path; this.touched = true; this.render(); }}).render({force: true}); }

  #table(name) { return this.#tables.find(entry => entry.name.startsWith(name)); }
  static async #onRollTable(event, target) {
    const doing = target.dataset.field === "doing", table = await foundry.utils.fromUuid(this.#table(doing ? "What Is It Doing?" : "What Does It Want?")?.uuid ?? ""); if (!table) return;
    const {results} = await table.roll(), text = document.createElement("div"); text.innerHTML = results.map(result => result.description || result.name).join(" "); this.draft[doing ? "doing" : "wants"] = text.textContent.trim(); this.touched = true; this.made = null; return this.render();
  }
  static #onAddEsoteric() { this.draft.system.esoteric.push({name: "", value: 1, core: "spi"}); this.touched = true; return this.render(); }
  static #onRemoveEsoteric(event, target) { this.draft.system.esoteric.splice(int(target.dataset.index), 1); this.touched = true; return this.render(); }

  async #takeJob(name) {
    const rules = rulesNow(), row = BASIC_JOBS_22[name], load = async (pack, id) => (await foundry.utils.fromUuid(`Compendium.${SYSTEM}.${pack}.Item.${id}`))?.toObject();
    const skill = row && Object.keys(rules.CULTIVATIONS_21).find(key => rules.CULTIVATIONS_21[key].label.toLowerCase() === row.ojt.toLowerCase()), items = row ? (await Promise.all([load("barang-21", row.barangId), load("sects-21", row.yantraId)])).filter(Boolean) : [];
    M.setJob(this.draft, row ? {name, skill, items} : null); this.touched = true; this.made = null; return this.render();
  }
  static async #onRollJob() { const roll = await new Roll("1d6*10+1d6").evaluate(), code = String(roll.total), job = Object.keys(BASIC_JOBS_22).find(key => String(BASIC_JOBS_22[key].code) === code || [...BASIC_JOBS_22[key].code].join("") === code); return this.#takeJob(job); }

  async #takeSect(uuid) {
    const entry = this.#entries.find(row => row.uuid === uuid), barang = entry && (await foundry.utils.fromUuid(uuid))?.toObject(); this.touched = true; this.made = null;
    M.setSect(this.draft, barang ? {name: entry.jobName, uuid, job: entry.job, cultivation: entry.cultivation, stars: plays21() ? 2 : 1, barang} : null);
    const start = barang && JOB_BOARDS_22[entry.job]?.tiles.find(tile => tile.start)?.pos, tile = !plays21() && start ? this.#tiles().find(row => row.board === start) : null; if (tile && !M.hasLicense(this.draft, tile)) await this.#learn(tile);
    return this.render();
  }
  async #learn(tile) {
    const item = await foundry.utils.fromUuid(tile.uuid); if (!item) return;
    const pieces = await Promise.all((rulesNow().companions22?.(item) ?? []).map(piece => foundry.utils.fromUuid(`Compendium.${SYSTEM}.${piece.pack}.Item.${piece.id}`)));
    M.takeLicense(this.draft, tile, [item, ...pieces.filter(Boolean)].map(doc => doc.toObject()));
  }
  static async #onToggleLicense(event, target) { const tile = this.#tiles().find(row => row.uuid === target.dataset.uuid); if (!tile) return; if (M.hasLicense(this.draft, tile)) M.dropLicense(this.draft, tile); else await this.#learn(tile); this.touched = true; this.made = null; return this.render(); }

  async #add(uuid) {
    const item = await foundry.utils.fromUuid(uuid); if (item?.documentName !== "Item") return;
    const copy = M.itemCopy(item.toObject()); if (M.readies(copy)) copy.system.equipped = true; for (const key of ["paidCarry", "paidMeridians", "paidArdor"]) if (key in copy.system) copy.system[key] = 0;
    this.draft.items.push(copy); this.touched = true; this.made = null; return this.render();
  }
  static #onAddItem(event, target) { return this.#add(target.dataset.uuid); }
  static #onRemoveItem(event, target) { const [gone] = this.draft.items.splice(int(target.dataset.index), 1); if (gone?.flags?.[SYSTEM]?.makerJob && !this.draft.items.some(item => item.flags?.[SYSTEM]?.makerJob)) M.setJob(this.draft, null); if (gone?.flags?.[SYSTEM]?.makerBarang) M.forgetSect(this.draft); this.touched = true; this.made = null; return this.render(); }
  static #onAddTrait() {
    const name = this.trait.name.trim(); if (!name) return ui.notifications.warn("Give the Trait a name first.");
    const text = document.createElement("p"); text.textContent = this.trait.text.trim();
    this.draft.items.push({name, type: "trait", system: {description: text.outerHTML, source: "World Being creator", tags: `${rulesLabel()}, World Being, Trait`, level: 1, active: true}}); this.trait = {name: "", text: ""}; this.touched = true; this.made = null; return this.render();
  }
  static async #onInspect(event, target) { return (await foundry.utils.fromUuid(target.dataset.uuid))?.sheet.render({force: true}); }
  async #onDrop(event) {
    let data; try { data = JSON.parse(event.dataTransfer.getData("text/plain")); } catch { return; }
    event.preventDefault(); if (data.type === "Item") { this.step = "arms"; return this.#add(data.uuid); } if (data.type === "Actor") return this.#begin(data.uuid);
  }

  static async #onCreate() {
    if (this.#busy) return; this.#busy = true;
    try {
      if (!this.draft.name.trim()) { this.step = "who"; await this.render(); this.element.querySelector("[data-field=name]")?.focus(); return void ui.notifications.warn("Give it a name first."); }
      const source = M.beingSource(this.draft, rulesNow()); if (source.folder && !game.folders.get(source.folder)) delete source.folder;
      source.system = new CONFIG.Actor.dataModels.npc(source.system, {strict: true}).toObject();
      const actor = await foundry.utils.getDocumentClass("Actor").create(source); if (!actor) throw new Error("It was not created. Nothing here is lost.");
      this.made = {name: actor.name, uuid: actor.uuid}; this.touched = false; await this.render(); actor.sheet.render({force: true}); ui.notifications.info(`${actor.name} is in the Actors tab.`);
    } catch (error) { ui.notifications.error(error.message); } finally { this.#busy = false; }
  }
}
