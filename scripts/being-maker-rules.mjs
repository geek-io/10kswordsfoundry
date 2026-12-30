// The World Being creator (Rules 2.2 and 2.1): what a draft is and how its numbers are kept. Pure: the rulebook's functions come in as `rules`.
import {escapeHTML} from "./resolution.mjs?v=0.4.0";

const SYSTEM = "10kswordsfoundry", int = value => Math.trunc(Number(value) || 0), clone = value => structuredClone(value), clamp = (value, low, high) => Math.max(low, Math.min(high, int(value)));
export const PARTS = Object.freeze(["head", "torso", "rarm", "larm", "rleg", "lleg"]);
export const CORE_KEYS = Object.freeze(["phy", "mot", "wit", "mnd", "spi", "voc"]); // in the stat block's own order
export const NUMBER_MAX = 99;

export function blankDraft(rules, folder = "") {
  return {name: "", img: "", genus: "", lore: "", doing: "", wants: "", drops: "", rest: "", from: "", fromUuid: "", folder, unique: false, disposition: -1, job: null, sect: null, items: [],
    system: {sidhi: 0, mag: 0, cores: Object.fromEntries(CORE_KEYS.map(key => [key, 1])), skills: {}, esoteric: [], parts: Object.fromEntries(PARTS.map(key => [key, {damage: 0, hpBonus: 0, soakBase: 0, soakLost: 0}])),
      ardor: {max: rules.flameMaximum21(0), burnt: 0, installed: 0}, moraleBonus: 0, moveBonus: 0}};
}

const plain = html => String(html ?? "").replace(/<[^>]*>/g, "").replace(/&nbsp;/g, " ").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&quot;/g, "\"").replace(/&#0?39;|&#x27;/g, "'").replace(/&amp;/g, "&").trim();
/** The parts of a Bestiary note: "Name ✦ genus · Sidhi n", the lore, the drops, and the rest. The printed line goes: its numbers are what gets changed. */
export function readNotes(html) {
  const out = {genus: "", lore: "", doing: "", wants: "", drops: "", rest: ""}, rest = [];
  for (const [whole, inner] of String(html ?? "").matchAll(/<p[^>]*>([\s\S]*?)<\/p>/g)) {
    const text = plain(inner), head = /✦\s*(.*?)\s*·\s*Sidhi\b/.exec(text), label = /^(Printed|Drops|Doing|Wants|Job)\b[^:]*:\s*([\s\S]*)$/.exec(text);
    if (!out.genus && head) out.genus = head[1]; else if (!out.lore && /^\s*<em>[\s\S]*<\/em>\s*$/.test(inner)) out.lore = text;
    else if (label) { if (!["Printed", "Job"].includes(label[1])) out[label[1].toLowerCase()] = label[2]; } else if (!/^Made from /.test(text)) rest.push(whole);
  }
  return {...out, rest: rest.join("")};
}

/** A clean copy of an Item for a new owner. */
export function itemCopy(source) {
  const item = clone(source); for (const key of ["_id", "folder", "sort", "ownership", "_stats"]) delete item[key];
  for (const effect of item.effects ?? []) { delete effect._id; delete effect.origin; }
  return item;
}
export const readies = item => item.type === "weapon" ? "readied" : ["fashion", "armor", "accessory", "gear"].includes(item.type) ? "worn" : "";

/** A draft that begins as another World Being. Wounds, spent Flame and lost Soak are not copied. */
export function draftFrom(source, rules, {uuid = "", folder = ""} = {}) {
  const draft = blankDraft(rules, folder), system = clone(source.system ?? {}), template = !!source.flags?.[SYSTEM]?.template22;
  for (const part of Object.values(system.parts ?? {})) Object.assign(part, {damage: 0, soakLost: 0, barrier: 0});
  Object.assign(system, {ardor: {max: int(system.ardor?.max), burnt: 0, installed: 0}, scorch: 0, tempFlame: 0, tempInstalled: 0, conditions21: {}, fatigue: 0});
  delete system.casting; delete system.meal22;
  const notes = readNotes(system.notes); delete system.notes;
  draft.system = foundryMerge(draft.system, system);
  return Object.assign(draft, template ? {} : notes, {name: "", from: source.name, fromUuid: uuid, img: /^icons\/svg\//.test(source.img ?? "") ? "" : source.img ?? "", unique: !!source.prototypeToken?.actorLink, disposition: source.prototypeToken?.disposition ?? -1, items: (source.items ?? []).map(itemCopy)});
}
function foundryMerge(base, over) { const out = {...base}; for (const [key, value] of Object.entries(over)) out[key] = value && typeof value === "object" && !Array.isArray(value) && base[key] && typeof base[key] === "object" ? foundryMerge(base[key], value) : value; return out; }

export const figures = (draft, rules) => rules.derive21(draft.system, draft.items);
/** Change what a figure adds up to: the difference is kept, so later changes of a Core or of Sidhi still count. */
export function setFigure(draft, what, value, rules) {
  const goal = clamp(value, 0, what === "mag" ? 1e9 : NUMBER_MAX), system = draft.system, now = figures(draft, rules);
  if (what === "sidhi") { const before = rules.flameMaximum21(system.sidhi); system.sidhi = clamp(value, 0, 6); system.ardor.max = Math.max(0, int(system.ardor.max) + rules.flameMaximum21(system.sidhi) - before); }
  else if (what === "flame") system.ardor.max = goal; else if (what === "mag") system.mag = goal;
  else if (what === "morale") system.moraleBonus = int(system.moraleBonus) + goal - now.moraleMax; else if (what === "move") system.moveBonus = int(system.moveBonus) + goal - now.movement.basic;
  else {
    const [kind, one] = what.split("."); // "hp", "soak", or one Part: "hp.head"
    for (const key of one ? [one] : PARTS) { const part = system.parts[key]; if (kind === "hp") part.hpBonus = int(part.hpBonus) + Math.max(1, goal) - now.parts[key].max; else part.soakBase = Math.max(0, int(part.soakBase) + goal - now.parts[key].soakMax); }
  }
  return draft;
}
export const setCore = (draft, key, value) => { draft.system.cores[key] = clamp(value, 0, 20); };
export const setSkill = (draft, key, value) => { const stars = clamp(value, 0, 10); if (stars) draft.system.skills[key] = stars; else delete draft.system.skills[key]; };

/** Rules 2.2 p.110: the Job's Yantra, and one more Star in its On-the-Job Training for the 5d / 7d pool. Another Job takes the first one's place. */
export function setJob(draft, job) {
  if (draft.job) { draft.items = draft.items.filter(item => !item.flags?.[SYSTEM]?.makerJob); setSkill(draft, draft.job.skill, int(draft.system.skills[draft.job.skill]) - 1); }
  draft.job = job ? {name: job.name, skill: job.skill} : null; if (!job) return draft;
  setSkill(draft, job.skill, int(draft.system.skills[job.skill]) + 1);
  for (const source of job.items) { const item = itemCopy(source); item.flags = {...item.flags, [SYSTEM]: {...item.flags?.[SYSTEM], makerJob: true, ...(item.type === "barang" ? {ojt22: true} : {})}}; draft.items.push(item); }
  return settleBarang(draft);
}

/** One Barang is ingested at a time: the Advanced Job's, else the Basic Job's. Without either, those it came with stay as they are. */
function settleBarang(draft) {
  const mark = draft.sect ? "makerBarang" : draft.job ? "makerJob" : ""; if (mark) for (const item of draft.items) if (item.type === "barang") item.system.ingested = !!item.flags?.[SYSTEM]?.[mark];
  return draft;
}
const marked = (source, marks) => { const item = itemCopy(source); item.flags = {...item.flags, [SYSTEM]: {...item.flags?.[SYSTEM], ...marks}}; return item; };
const esoteric = (draft, name) => draft.system.esoteric.find(row => row.name.trim().toLowerCase() === String(name).toLowerCase());
/** An Advanced Job (2.1: a Sect), at any Sidhi: its Barang and its Cultivation. A rating it already had is kept if it is higher. Another Job takes the first one's place, Licenses and all. */
export function setSect(draft, sect) {
  if (draft.sect) { draft.items = draft.items.filter(item => !item.flags?.[SYSTEM]?.makerSect); if (draft.sect.added) draft.system.esoteric = draft.system.esoteric.filter(row => row !== esoteric(draft, draft.sect.cultivation)); }
  draft.sect = null; if (!sect) return settleBarang(draft);
  const row = esoteric(draft, sect.cultivation); draft.sect = {name: sect.name, uuid: sect.uuid, job: sect.job, cultivation: sect.cultivation, added: !row};
  if (row) row.value = Math.max(int(row.value), int(sect.stars)); else draft.system.esoteric.push({name: sect.cultivation, value: int(sect.stars), core: "spi"});
  draft.items.push(marked(sect.barang, {makerSect: true, makerBarang: true})); return settleBarang(draft);
}
export const sectStars = draft => draft.sect ? int(esoteric(draft, draft.sect.cultivation)?.value) : 0;
export function setSectStars(draft, value) { if (!draft.sect) return; const row = esoteric(draft, draft.sect.cultivation); if (row) row.value = clamp(value, 0, 10); else { draft.system.esoteric.push({name: draft.sect.cultivation, value: clamp(value, 0, 10), core: "spi"}); draft.sect.added = true; } }
export const hasLicense = (draft, tile) => draft.items.some(item => item.name === tile.name && item.type === tile.type);
/** Take a tile (with the pieces its card brings along) or give it back. The GM may take any of them, whatever the Board's order. */
export function takeLicense(draft, tile, sources) { for (const source of sources) { const item = marked(source, {makerSect: true, makerTile: tile.uuid}); if (readies(item)) item.system.equipped = true; draft.items.push(item); } return draft; }
export function dropLicense(draft, tile) { draft.items = draft.items.filter(item => item.flags?.[SYSTEM]?.makerTile !== tile.uuid && !(item.name === tile.name && item.type === tile.type)); return draft; }
/** Taking the Job's Barang away leaves what it taught. */
export function forgetSect(draft) { draft.sect = null; for (const item of draft.items) if (item.flags?.[SYSTEM]) for (const mark of ["makerSect", "makerTile"]) delete item.flags[SYSTEM][mark]; return settleBarang(draft); }

/** What is worth a second look. Nothing here stops the World Being from being made. */
export function remarks(draft, rules) {
  const out = [], weak = draft.sect ? draft.items.filter(item => int(item.flags?.[SYSTEM]?.sect21?.stars) > sectStars(draft) && item.flags[SYSTEM].makerTile).map(item => item.name) : [], yantras = draft.items.filter(item => ["technique", "magick"].includes(item.type)).length, now = figures(draft, rules);
  if (!draft.items.some(item => item.type === "weapon")) out.push("No weapon: it fights with an Empty Hand.");
  if (yantras > now.meridians) out.push(`${yantras} Yantras for ${now.meridians} open Meridians.`);
  if (weak.length) out.push(`${weak.join(", ")}: needs more ${draft.sect.cultivation} to use.`);
  if (now.carriedKg > now.carryLimit) out.push(`It carries ${now.carriedKg} kg and can bear ${now.carryLimit}: slower, and fewer dice.`);
  return out;
}

export function notesOf(draft) {
  const line = (label, text) => text.trim() ? `<p><strong>${label}:</strong> ${escapeHTML(text.trim())}</p>` : "";
  return [`<p><strong>${escapeHTML(draft.name.trim())}</strong> ✦ ${escapeHTML(draft.genus.trim() || "world being")} · Sidhi ${int(draft.system.sidhi)}</p>`, draft.lore.trim() ? `<p><em>${escapeHTML(draft.lore.trim())}</em></p>` : "",
    line("Doing", draft.doing), line("Wants", draft.wants), line("Drops", draft.drops), draft.rest, draft.job || draft.sect ? line("Job", [draft.sect?.name, draft.job?.name].filter(Boolean).join(", ")) : "", draft.from ? `<p>Made from ${escapeHTML(draft.from)}.</p>` : ""].join("");
}
/** The Actor to create. Full Morale, full Flame, unhurt. */
export function beingSource(draft, rules) {
  const name = draft.name.trim(); if (!name) throw new Error("Give it a name first.");
  const system = clone(draft.system); system.esoteric = system.esoteric.filter(row => row.name.trim()); system.notes = notesOf(draft); system.morale = {value: figures(draft, rules).moraleMax};
  const items = draft.items.map(item => { const copy = itemCopy(item), flags = copy.flags?.[SYSTEM]; if (flags) for (const mark of ["makerJob", "makerSect", "makerBarang", "makerTile"]) delete flags[mark]; return copy; });
  return {name, type: "npc", ...(draft.img ? {img: draft.img} : {}), ...(draft.folder ? {folder: draft.folder} : {}), system, items, prototypeToken: {name, actorLink: !!draft.unique, disposition: int(draft.disposition), ...(draft.img ? {texture: {src: draft.img}} : {})}};
}

/** "Bandit (Sidhi 0)", "Bandit (Sidhi 3)": one row with its versions. */
export function families(entries) {
  const out = new Map();
  for (const entry of entries) { const [, name, at] = /^(.*?)(?: \(Sidhi (\d+)\))?$/.exec(entry.name), key = `${name}|${entry.origin}|${entry.kind}`; if (!out.has(key)) out.set(key, {name, kind: entry.kind, origin: entry.origin, versions: []}); out.get(key).versions.push({uuid: entry.uuid, sidhi: at === undefined ? entry.sidhi : int(at)}); }
  for (const row of out.values()) row.versions.sort((a, b) => a.sidhi - b.sidhi);
  return [...out.values()].sort((a, b) => a.name.localeCompare(b.name));
}
