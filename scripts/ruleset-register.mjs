// The tracker, chat cards, exchanges and Cultivator Discovery of the rulebook this world plays (see ruleset.mjs).
import * as chat22 from "./chat21.mjs?v=0.4.0";
import * as chat21 from "./r21/chat21.mjs?v=0.4.0";
import * as ticks22 from "./swords21.mjs?v=0.4.0";
import * as ticks21 from "./r21/swords21.mjs?v=0.4.0";
import * as exchange22 from "./exchange21.mjs?v=0.4.0";
import * as exchange21 from "./r21/exchange21.mjs?v=0.4.0";
import * as social22 from "./social21.mjs?v=0.4.0";
import * as social21 from "./r21/social21.mjs?v=0.4.0";
import * as discovery22 from "./discovery21.mjs?v=0.4.0";
import * as discovery21 from "./r21/discovery21.mjs?v=0.4.0";
import {registerSurvival22} from "./food22.mjs?v=0.4.0";
import {registerGlean22} from "./glean22.mjs?v=0.4.0";
import {plays21} from "./rules-version.mjs?v=0.4.0";

const pick = (now, before) => plays21() ? before : now;

export const openDiscovery21 = (...args) => pick(discovery22, discovery21).openDiscovery21(...args);

/** Run once, on init, after the Rules version setting is registered. Changing the setting asks for a reload, so one set is enough. */
export function registerRuleset() {
  pick(discovery22, discovery21).registerDiscovery21();
  pick(chat22, chat21).registerChat21();
  pick(ticks22, ticks21).registerTicks21();
  if (!plays21()) registerSurvival22();
  pick(exchange22, exchange21).registerExchange21();
  pick(social22, social21).registerSocial21();
  if (!plays21()) registerGlean22();
}
