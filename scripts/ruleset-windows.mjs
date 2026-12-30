// The character sheet, Classes and Assets of the rulebook this world plays (see ruleset.mjs).
import * as sheet22 from "./sheet21.mjs?v=0.4.0";
import * as sheet21 from "./r21/sheet21.mjs?v=0.4.0";
import * as options22 from "./options21.mjs?v=0.4.0";
import * as options21 from "./r21/options21.mjs?v=0.4.0";
import * as assets22 from "./assets21.mjs?v=0.4.0";
import * as assets21 from "./r21/assets21.mjs?v=0.4.0";
import {plays21} from "./rules-version.mjs?v=0.4.0";

const pick = (now, before) => plays21() ? before : now;

/** Sheet buttons of both rulebooks. A sheet's button list is fixed when the class is made, so each entry looks up its rulebook when pressed. */
export const ACTIONS_21 = Object.fromEntries([...new Set([...Object.keys(sheet22.ACTIONS_21), ...Object.keys(sheet21.ACTIONS_21)])]
  .map(name => [name, function (...args) { return pick(sheet22, sheet21).ACTIONS_21[name]?.apply(this, args); }]));
export const prepareActor21 = (...args) => pick(sheet22, sheet21).prepareActor21(...args);
export const normalizeLists21 = (...args) => pick(sheet22, sheet21).normalizeLists21(...args);
export const assetChoices = (...args) => pick(sheet22, sheet21).assetChoices(...args);
export const applyClass21 = (...args) => pick(options22, options21).applyClass21(...args);
export const recordOption21 = (...args) => pick(options22, options21).recordOption21(...args);
export const migrateAssets21 = (...args) => pick(assets22, assets21).migrateAssets21(...args);
export const licenseBarangWarning21 = (...args) => pick(assets22, assets21).licenseBarangWarning21(...args);
