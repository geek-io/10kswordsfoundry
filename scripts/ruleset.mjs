// Which rulebook's rules run in this world. 2.2 and 2.1 share the data model, the sheets' frame, the importer and the item sheets;
// what differs lives in two sets of files: scripts/*21.mjs + *22.mjs (Rules 2.2) and scripts/r21/ (Rules 2.1, as printed before 2.2).
// Shared code asks here, at the moment it needs the answer, instead of importing one set directly.
import * as rules22 from "./rules21.mjs?v=0.4.0";
import * as rules21 from "./r21/rules21.mjs?v=0.4.0";
import {plays21} from "./rules-version.mjs?v=0.4.0";

/** The tables (Cores, Profiles, Assets, modifiers …) and pure rules of the rulebook this world plays. */
export const rulesNow = () => plays21() ? rules21 : rules22;
export const derive21 = (...args) => rulesNow().derive21(...args);
export const qualifiesForLicense21 = (...args) => rulesNow().qualifiesForLicense21(...args);
