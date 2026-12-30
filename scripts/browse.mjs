// What the Compendium Browser knows about an entry, and how it searches, filters and sorts (Rules 2.2 and 2.1). Pure: no Foundry globals.
import {heldTiles22, boardState22, licenseBlock22, LICENSE_XP_22, BASIC_LICENSE_XP_22} from "./licenses22.mjs?v=0.4.0";
import {INK_JOBS, inkJob} from "./ink-view.mjs?v=0.4.0";
import {itemKind} from "./ink-item-view.mjs?v=0.4.0";

const SYSTEM = "10kswordsfoundry", int = value => Math.trunc(Number(value) || 0), low = value => String(value ?? "").toLocaleLowerCase();
export const macca = value => `${int(value).toLocaleString("en-US")}♄`;

/** The shelves, in the order they are offered. `gm` shelves hold spoilers and are for the GM alone. */
export const SHELVES = Object.freeze({
  weapons: {label: "Weapons", tip: "Everything you can strike or shoot with", one: "Weapon"}, armor: {label: "Armor", tip: "What you wear to stay whole, and Fashion", one: "Armor"},
  technicks: {label: "Technicks", tip: "Yantras of the body, from every Job", one: "Technick"}, magicks: {label: "Magicks", tip: "Yantras that are cast, from every Job", one: "Magick"},
  barang: {label: "Barang", tip: "Ingest one to work its Job", one: "Barang"}, goods: {label: "Goods", tip: "Consumables, accessories, ammunition, tools, food and salvage", one: "Goods"},
  assets: {label: "Assets", tip: "What is materially true about you", one: "Asset"}, origins: {label: "Origins", tip: "Classes, Alignments, Cultures, Perversions and names", one: "Origin"},
  licenses: {label: "Licenses", tip: "License Items made for this world", one: "License"},
  beings: {label: "World Beings", tip: "Everyone else out there. Only the GM sees this shelf", one: "World Being", gm: true}, tables: {label: "Tables", tip: "Tables to roll on. Only the GM sees this shelf", one: "Table", gm: true}
});
const SHELF_OF = {weapon: "weapons", fashion: "armor", armor: "armor", technique: "technicks", magick: "magicks", barang: "barang", asset: "assets", job: "origins", trait: "origins", license: "licenses", gambit: "beings"};

/** What the list needs of every entry; the long texts are read afterwards. */
export const INDEX_FIELDS = Object.freeze({
  Item: ["type", "folder", "system.tags", "system.sect", "system.source", "system.rarity", "system.magCost", "system.sidhi", "system.prerequisites.sidhi", "system.rank", "system.cultivation", "system.r21.profile", `flags.${SYSTEM}`],
  Actor: ["type", "folder", "system.sidhi", `flags.${SYSTEM}`], RollTable: ["folder", "formula", `flags.${SYSTEM}`]
});
export const TEXT_FIELD = Object.freeze({Item: "system.description", Actor: "system.notes", RollTable: "description"});

const plain = html => String(html ?? "").replace(/<[^>]*>/g, " ").replace(/&nbsp;/g, " ").replace(/&amp;/g, "&").replace(/\s+/g, " ").trim();
export const addText = (entry, html) => { entry.text = plain(html); entry.lowText = low(entry.text); return entry; };

/** One entry of the list. `path` is its folders from the top, `labels` the names of weapon Profiles, `origin` the compendium's label (empty for this world). */
export function describe(raw, {documentName = "Item", uuid = raw.uuid ?? "", path = [], origin = "", labels = {}, meridians = {}} = {}) {
  const system = raw.system ?? {}, flags = raw.flags?.[SYSTEM] ?? {}, card = flags.sect21 ?? {}, tags = String(system.tags ?? "").split(",").map(tag => tag.trim()).filter(tag => tag && !/^2\.\d$/.test(tag));
  const rulesNote = raw.type === "trait" && tags.includes("World Being");
  const shelf = documentName === "Actor" ? "beings" : documentName === "RollTable" ? "tables" : rulesNote ? "beings" : SHELF_OF[raw.type] ?? "goods", yantra = ["technicks", "magicks"].includes(shelf);
  const named = [card.job, system.sect, ...tags.slice(0, 2)].filter(Boolean), job = inkJob(named.map(sect => ({sect}))), cultivation = card.cultivation || system.cultivation || "";
  const starTag = tags.find(tag => /^✦+$/.test(tag)), stars = int(card.stars) || (starTag ? starTag.length : 0), price = int(card.price) || int(system.magCost), folder = path.at(-1) ?? "";
  const kind = yantra ? (card.basic ? "Basic Jobs" : job ? "Advanced Jobs" : folder) : shelf === "weapons" ? labels[system.r21?.profile] ?? folder : card.job && shelf !== "barang" ? "Job Gear" : shelf === "goods" && ["accessory", "ammunition"].includes(raw.type) ? `${itemKind(raw.type)}${raw.type === "accessory" ? "ies" : ""}`.replace("yies", "ies") : folder;
  const rarity = system.rarity && system.rarity !== "common" ? system.rarity[0].toUpperCase() + system.rarity.slice(1) : "", source = system.source || (flags.bestiary21?.page ? `Rules ${flags.bestiary21.rules ?? ""}, p.${flags.bestiary21.page}` : flags.table22?.page ? `Rules 2.2, ${flags.table22.page}` : "");
  const status = {
    technicks: [cultivation && `${cultivation} ${"✦".repeat(stars)}`, card.basic && `${card.job}, ${card.status}`, card.timing, meridians[card.meridian ?? flags.meridian22]], weapons: [kind, rarity, price && macca(price)], armor: [kind, rarity, price && macca(price)], goods: [kind, rarity, price && macca(price)],
    barang: [job || system.sect, cultivation], beings: documentName === "Actor" ? [`Sidhi ${int(system.sidhi)}`, folder] : ["Rules"], tables: [raw.formula, folder]
  };
  status.magicks = status.technicks;
  return {uuid, documentName, name: raw.name ?? "", type: raw.type ?? "", img: raw.img ?? "", shelf, kind, job, jobName: card.job || system.sect || "", basic: !!card.basic, board: card.board ?? "", cultivation, stars, price, rarity, tags, source, origin, world: !origin,
    sidhi: documentName === "Actor" ? int(system.sidhi) : system.sidhi ?? system.prerequisites?.sidhi ?? "", rank: system.rank ?? "", gm: !!SHELVES[shelf].gm,
    line: (status[shelf] ?? [kind]).filter(Boolean).join(" · "), letter: SHELVES[shelf].one[0], lowName: low(raw.name), low: low([raw.name, itemKind(raw.type), SHELVES[shelf].one, kind, job, card.job, system.sect, cultivation, rarity, source, ...tags].join(" ")), text: "", lowText: ""};
}

export const emptyFilters = () => ({words: "", shelf: "", job: "", kind: "", stars: [], place: "", within: false});
const KEYS = {tag: entry => low(entry.tags.join(",")), tags: entry => low(entry.tags.join(",")), sect: entry => low(`${entry.jobName} ${entry.job}`), job: entry => low(`${entry.jobName} ${entry.job}`), rank: entry => low(entry.rank), rarity: entry => low(entry.rarity || "common")};

/** Every word has to be somewhere: name, tags, Job or the text. `tag:`, `job:`, `rarity:`, `rank:`, `sidhi:` and `stars:` look in one place only. */
export function matchesWords(entry, words) {
  return low(words).trim().split(/\s+/).filter(Boolean).every(word => {
    const asked = word.match(/^(tag|tags|sect|job|rank|rarity|sidhi|siddhi|stars):(.+)$/);
    if (!asked) return entry.low.includes(word) || entry.lowText.includes(word);
    if (/^sid/.test(asked[1])) return String(entry.sidhi) === asked[2]; if (asked[1] === "stars") return entry.stars === (/^✦+$/.test(asked[2]) ? asked[2].length : int(asked[2]));
    return KEYS[asked[1]](entry).includes(asked[2]);
  });
}
/** Everything but the shelf and what belongs to one shelf: this is what the numbers on the shelves count. */
export const matchesCommon = (entry, filters, facts = null) => matchesWords(entry, filters.words) && (!filters.job || entry.job === filters.job) && (!filters.place || (filters.place === "world") === entry.world) && (!filters.within || !facts || within(entry, facts));
export const matches = (entry, filters, facts = null) => (!filters.shelf || entry.shelf === filters.shelf) && (!filters.kind || entry.kind === filters.kind) && (!filters.stars.length || filters.stars.includes(entry.stars)) && matchesCommon(entry, filters, facts);

/** What the rail can offer for the entries on a shelf. */
export function offers(entries) {
  const count = pick => { const out = new Map(); for (const entry of entries) { const value = pick(entry); if (value) out.set(value, (out.get(value) ?? 0) + 1); } return out; };
  return {kinds: [...count(entry => entry.kind)].sort((a, b) => a[0].localeCompare(b[0])), stars: [...count(entry => entry.stars).keys()].sort(), jobs: new Set(count(entry => entry.job).keys())};
}
export const jobsInOrder = held => INK_JOBS.filter(job => held.has(job));

/** By name, Stars or price; with words typed, names that begin with them come first. */
export function sortEntries(entries, by = "name", words = "") {
  const typed = low(words).trim(), near = entry => !typed ? 0 : entry.lowName.startsWith(typed) ? 0 : entry.lowName.includes(typed) ? 1 : entry.low.includes(typed) ? 2 : 3, name = (a, b) => a.name.localeCompare(b.name);
  const value = by === "stars" ? entry => entry.stars || 99 : by === "price" ? entry => entry.price || Infinity : null;
  return [...entries].sort(value ? (a, b) => (value(a) === value(b) ? 0 : value(a) < value(b) ? -1 : 1) || name(a, b) : (a, b) => near(a) - near(b) || name(a, b));
}

/** The words around a hit in the text, when the name and tags do not explain it. */
export function snippet(entry, words) {
  const word = low(words).trim().split(/\s+/).find(part => part && !part.includes(":") && !entry.low.includes(part)); if (!word) return "";
  const at = entry.lowText.indexOf(word); if (at < 0) return "";
  const from = Math.max(0, at - 30), to = Math.min(entry.text.length, at + word.length + 45);
  return `${from ? "…" : ""}${entry.text.slice(from, to).trim()}${to < entry.text.length ? "…" : ""}`;
}

/** What a character brings to the market. `actor` is a plain object: {name, xp, mag, licenses, items: [{type, name, sect, ingested}], esoteric: [{name, value}]}. */
export function reachFacts(actor, {first = false} = {}) {
  const items = actor.items ?? [], barang = items.filter(item => item.type === "barang" && item.ingested).map(item => item.sect), names = items.map(item => item.name);
  return {first, name: actor.name ?? "", xp: int(actor.xp), mag: int(actor.mag), barang: new Set(barang), names: new Set(names.map(low)), rows: actor.licenses ?? [], list: names, esoteric: new Map((actor.esoteric ?? []).map(entry => [low(entry.name), int(entry.value)]))};
}
/** Why this character cannot have an entry now, or "" when nothing stands in the way. */
export function reachBlock(entry, facts) {
  const recorded = facts.rows.find(row => row.job === (entry.jobName || entry.job))?.owned ?? [];
  if (["technicks", "magicks"].includes(entry.shelf) && facts.names.has(entry.lowName)) return "";
  if (!facts.first && entry.board && boardState22(entry.job, [])) {
    const held = heldTiles22(entry.job, recorded, facts.list);
    return held.includes(entry.board) ? short(entry, facts) : licenseBlock22(entry.job, held, entry.board, {xp: facts.xp, barang: facts.barang.has(entry.job)});
  }
  if (!facts.first && entry.basic) return recorded.length ? "" : !facts.barang.has(entry.jobName) ? `Ingest the ${entry.jobName} Barang first (2.2 p.106).` : facts.xp < BASIC_LICENSE_XP_22 ? `Its License costs ${BASIC_LICENSE_XP_22} XP; you have ${facts.xp}.` : "";
  if (facts.first && entry.cultivation && entry.stars) { const have = facts.esoteric.get(low(entry.cultivation)) ?? 0; if (have < entry.stars) return `Needs ${entry.cultivation} ${"✦".repeat(entry.stars)}; you have ${have ? "✦".repeat(have) : "none"}.`; return ""; }
  return short(entry, facts);
}
const short = (entry, facts) => entry.price > facts.mag ? `Costs ${macca(entry.price)}; you carry ${macca(facts.mag)}.` : "";
export const within = (entry, facts) => !entry.gm && !reachBlock(entry, facts);
export {LICENSE_XP_22};
