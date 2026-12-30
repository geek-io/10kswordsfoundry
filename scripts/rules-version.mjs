// From 0.3.0 the "2.1" ruleset is Rules 2.2: 2.2 is a mandatory update built on 2.1, so the stored value, file names and
// `...21` identifiers keep the 2.1 name while the rules and the labels shown to people are 2.2.
// From 0.3.28 Rules 2.1 is a choice of its own again, stored as "2.1-book"; worlds that stored "2.1" keep playing 2.2.
// GM-selected rules version. From 0.2.50 new worlds start on 2.1; 2.0.3 stays selectable and its sheets and data are unchanged.
// A world that already has characters and never chose a version was running 2.0.3 by default: it is kept on 2.0.3 (pinExistingWorld20).
import {RULES_SETTING, RULES_CHOICES} from "./rules21.mjs?v=0.4.0";

const SYSTEM = "10kswordsfoundry";

/** What this world stored for the Rules version; "" when it never chose one. Read before the setting is registered, so straight from the storage. */
function storedRules() {
  const key = `${SYSTEM}.${RULES_SETTING}`, world = globalThis.game?.settings?.storage?.get?.("world");
  const stored = world?.getSetting?.(key) ?? world?.find?.(setting => setting.key === key);
  return String(stored?._source?.value ?? stored?.value ?? "").replace(/^"|"$/g, "");
}

/** The versions a GM may pick. 2.0.3 is retired: it is listed only with its module on, or where a world plays it (or has yet to be pinned to it). */
export function rulesChoices() {
  let keep20 = true;
  try {
    const stored = storedRules(), data = game.data ?? {}, documents = Array.isArray(data.actors) && Array.isArray(data.items) ? data.actors.length + data.items.length : 1;
    keep20 = !!game.modules?.get(MODULE_203)?.active || stored === "2.0" || (!stored && documents > 0);
  } catch { /* offer everything rather than lock a world out of its own rules */ }
  return Object.fromEntries(Object.entries(RULES_CHOICES).filter(([key]) => key !== "2.0" || keep20));
}

export function registerRulesSetting() {
  game.settings.register(SYSTEM, RULES_SETTING, {
    name: "Rules version",
    hint: "Which 10,000 Swords Against Heaven rulebook this world plays: sheets, rolls, the Ticks tracker, Cultivator Discovery and the compendiums all follow it. 2.2 is the current rulebook and the default. 2.1 is the rulebook before it. The two share their characters and items, so a world can switch between them; nothing is converted or deleted. 2.0.3 is offered only with its module turned on, or in a world that already plays it.",
    scope: "world", config: true, restricted: true, requiresReload: true, type: String, choices: rulesChoices(), default: "2.1",
    onChange: () => {
      // The Compendium tab lists only the packs of the chosen rulebook.
      try { globalThis.ui?.compendium?.render?.(); } catch { /* the sidebar may not be up yet */ }
      for (const app of foundry.applications.instances?.values?.() ?? []) {
        const name = app.document?.documentName;
        if ((name === "Actor" || name === "Item") && app.rendered) app.render();
      }
    }
  });
}

/** True when a world should be kept on 2.0.3: it never stored a rules version (so it ran the old 2.0.3 default) and already has Actors or Items. */
export const keepsRules20 = (hasStoredChoice, documents) => !hasStoredChoice && Number(documents) > 0;

/** Run once per load by the active GM, before anything else reads the setting for long: stops the 2.1 default from switching an existing 2.0.3 world. */
export async function pinExistingWorld20() {
  try {
    if (!game.user?.isGM || game.users?.activeGM?.id !== game.user.id) return false;
    const key = `${SYSTEM}.${RULES_SETTING}`, world = game.settings.storage?.get?.("world");
    const stored = world?.getSetting?.(key) ?? world?.find?.(setting => setting.key === key);
    if (!keepsRules20(!!stored, (game.actors?.size ?? 0) + (game.items?.size ?? 0))) return false;
    await game.settings.set(SYSTEM, RULES_SETTING, "2.0");
    ui.notifications?.info("10,000 Swords: this world was already running Rules 2.0.3 and stays on it. New worlds now start on Rules 2.2; change it under Configure Settings → System → Rules version.", {permanent: true});
    return true;
  } catch (error) { console.warn("10,000 Swords | The rules version of this world could not be checked.", error); return false; }
}

/** From 0.3.27 the 2.0.3 compendia live in their own module, which only worlds playing Rules 2.0.3 need. */
export const MODULE_203 = "10kswords-203";
export const MANIFEST_203 = "https://github.com/geek-io/10kswordsfoundry/releases/latest/download/module.json";

/** The 2.0.3 compendia: this system's (before 0.3.27) or the module's packs whose label ends "Rules 2.0.3". Hidden while the world runs 2.2, even with the module on. */
export const isLegacyPack20 = pack => [SYSTEM, MODULE_203].includes(pack?.metadata?.packageName) && /Rules 2\.0\.3\s*$/.test(String(pack?.metadata?.label ?? ""));

export function rulesVersion() {
  try { return STORED[globalThis.game?.settings?.get(SYSTEM, RULES_SETTING)] ?? "2.0"; }
  catch { return "2.0"; }
}
/** The stored values, by the rulebook they stand for. "2.1" has meant Rules 2.2 since 0.3.0 and cannot change without switching people's worlds. */
const STORED = Object.freeze({"2.1": "2.2", "2.1-book": "2.1", "2.0": "2.0"});

/** True under Rules 2.2 and Rules 2.1: they share the sheet frame, the data and the importer. */
export const usesRules21 = () => rulesVersion() !== "2.0";
/** True only under Rules 2.1. ruleset.mjs and ruleset-windows.mjs use it to choose the rules files. */
export const plays21 = () => rulesVersion() === "2.1";
/** The rulebook's number, for labels. */
export const rulesLabel = () => ({"2.2": "2.2", "2.1": "2.1", "2.0": "2.0.3"})[rulesVersion()];

/** The rulebook one of our compendiums belongs to ("2.0", "2.1" or "2.2"), or "" for any other pack. */
export function packRules(pack) {
  if (isLegacyPack20(pack)) return "2.0";
  if (pack?.metadata?.packageName !== SYSTEM) return "";
  return String(pack.metadata.label ?? "").match(/^(2\.[12]) /)?.[1] ?? "";
}
/** Compendiums of a rulebook this world does not play are not listed, searched or offered. A 2.0.3 world lists the 2.2 ones too, as it always has. */
export function hiddenPack(pack) {
  const book = packRules(pack), now = rulesVersion();
  return !!book && (now === "2.0" ? book === "2.1" : book !== now);
}

/** An Item made from Rules 2.0.3 material: every entry of the 2.0.3 compendia, and every item the 2.0.3 importer reads, names that rulebook as its source. */
export const isItem20 = item => /\b2\.0\.3\b/.test(String(item?.system?.source ?? ""));
/** True for a 2.0.3 Item in a world that runs 2.2: it is kept, but not shown, counted or applied. Switching the world to 2.0.3 brings it back. */
export const hiddenItem20 = item => usesRules21() && isItem20(item);
/** A document's Items as the world's ruleset sees them. */
export const rulesItems = document => { const items = document?.items?.contents ?? []; return usesRules21() ? items.filter(item => !isItem20(item)) : items; };

/** A 2.0.3 world without the module has no 2.0.3 compendia: tell its GM once per load where they went. */
export function notice203() {
  if (!game.user?.isGM || usesRules21() || game.modules?.get(MODULE_203)?.active) return false;
  const installed = !!game.modules?.get(MODULE_203);
  ui.notifications?.warn(installed ? "10,000 Swords: turn on the module “10,000 Swords Against Heaven · Rules 2.0.3 Compendiums” under Manage Modules to see the 2.0.3 compendiums."
    : `10,000 Swords: the Rules 2.0.3 compendiums are now a separate module. Install it from Foundry's setup screen with this manifest: ${MANIFEST_203}`, {permanent: true});
  return true;
}
