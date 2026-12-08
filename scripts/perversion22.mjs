// Rules 2.2 Perversions (pp.199, 206, 209): one for each Sidhi Stage, rolled on a d66 or chosen; the 36 entries are the
// "Perversions (d66)" folder of the 2.2 Cultivator Discovery compendium (options-21).
import {option21} from "./options21.mjs?v=0.3.25";
import {escapeHTML} from "./resolution.mjs?v=0.3.25";

const int = value => Math.trunc(Number(value) || 0);
const SYSTEM = "10kswordsfoundry";
export const PERVERSION_PACK_22 = "options-21";

/** A d66 code from two d6: tens then ones ("11" … "66"). */
export const d66Code22 = (tens, ones) => `${Math.min(6, Math.max(1, int(tens)))}${Math.min(6, Math.max(1, int(ones)))}`;
export const isPerversion22 = item => option21(item)?.kind === "perversion";
export const perversionCode22 = item => String(option21(item)?.codes?.[0] ?? "");
/** p.206: "Every Stage, the Cultivator gains a Perversion." Expected = Sidhi Stage; Proletarian Immortality (p.187) can add more. */
export function perversionCount22({sidhi = 0, held = 0} = {}) {
  const expected = Math.max(0, int(sidhi)), have = Math.max(0, int(held));
  return {expected, have, missing: Math.max(0, expected - have)};
}
/** The d66 result to use: a code already held is rolled again (the table has 36 entries). */
export function freshCode22(rolls = [], held = []) {
  const owned = new Set(held);
  return rolls.find(code => !owned.has(code)) ?? null;
}

// ---- Sheet ----
const Dialog = () => foundry.applications.api.DialogV2;

export function perversionContext22(actor) {
  const items = (actor.items?.contents ?? []).filter(isPerversion22);
  const count = perversionCount22({sidhi: (actor.toObject?.().system ?? actor.system).sidhi, held: items.length});
  return {...count, rows: items.map(item => ({id: item.id, name: item.name, code: perversionCode22(item),
    text: String(item.system?.description ?? "").match(/<p>(?!<strong>|<em>)(.*?)<\/p>/)?.[1]?.replace(/<[^>]+>/g, "") ?? ""}))};
}

async function perversionIndex() {
  const pack = game.packs.get(`${SYSTEM}.${PERVERSION_PACK_22}`);
  if (!pack) throw new Error("The 2.2 Cultivator Discovery compendium is not available.");
  const index = await pack.getIndex({fields: [`flags.${SYSTEM}.option21`, "system.description"]});
  return {pack, rows: [...index].filter(entry => entry.flags?.[SYSTEM]?.option21?.kind === "perversion")
    .map(entry => ({id: entry._id, name: entry.name, code: String(entry.flags[SYSTEM].option21.codes?.[0] ?? ""), text: String(entry.system?.description ?? "").match(/<p>(?!<strong>|<em>)(.*?)<\/p>/)?.[1]?.replace(/<[^>]+>/g, "") ?? ""}))
    .toSorted((a, b) => a.code.localeCompare(b.code))};
}

/** Roll a d66 or choose a Perversion (p.209), and add it to the character. */
export async function gainPerversion22(actor, {reason = ""} = {}) {
  const {pack, rows} = await perversionIndex();
  const held = (actor.items?.contents ?? []).filter(isPerversion22).map(perversionCode22);
  const free = rows.filter(row => !held.includes(row.code));
  if (!free.length) throw new Error("Every Perversion on the table is already on this character.");
  const input = await Dialog().prompt({classes: ["swords-fit-dialog"], window: {title: `Perversion · ${actor.name}`}, position: {width: 560},
    content: `${reason ? `<p>${escapeHTML(reason)}</p>` : ""}<p>Roll a d66 when you rise in Sidhi Stage, or choose (2.2 p.209). A result you already have is rolled again.</p>
      <label><input type="radio" name="how" value="roll" checked> Roll a d66</label>
      <label><input type="radio" name="how" value="choose"> Choose<select name="pick">${free.map(row => `<option value="${row.id}">${row.code[0]}.${row.code[1]} — ${escapeHTML(row.text.slice(0, 90))}${row.text.length > 90 ? "…" : ""}</option>`).join("")}</select></label>`,
    ok: {label: "Gain the Perversion", callback: (event, button) => ({how: button.form.elements.how.value, pick: button.form.elements.pick.value})}, rejectClose: false});
  if (!input) return null;
  let entry = rows.find(row => row.id === input.pick), rolls = [];
  if (input.how === "roll") {
    const codes = [];
    for (let i = 0; i < 50 && !freshCode22(codes, held); i++) {
      const roll = await new foundry.dice.Roll("2d6").evaluate();
      rolls.push(roll);
      const [tens, ones] = roll.dice[0].results.map(result => result.result);
      codes.push(d66Code22(tens, ones));
    }
    entry = rows.find(row => row.code === freshCode22(codes, held));
    if (!entry) throw new Error("No new Perversion came up; choose one instead.");
    rolls.codes = codes;
  }
  const document = await pack.getDocument(entry.id), data = game.items.fromCompendium(document, {clearFolder: true});
  const [created] = await actor.createEmbeddedDocuments("Item", [data]);
  const rolled = rolls.length ? `d66: ${rolls.codes.map(code => `${code[0]}.${code[1]}`).join(" → ")}${rolls.length > 1 ? " (already held results rolled again)" : ""}. ` : "Chosen. ";
  await foundry.documents.ChatMessage.create({speaker: foundry.documents.ChatMessage.getSpeaker({actor}), rolls,
    content: `<section class="r21-chat"><h3>${escapeHTML(actor.name)} · Perversion ${entry.code[0]}.${entry.code[1]}</h3><p>${rolled}${escapeHTML(entry.text)}</p><p class="hint">As Scorch builds, the Perversion exudes, intensifies and becomes more obvious (2.2 p.203).</p></section>`});
  return created;
}
