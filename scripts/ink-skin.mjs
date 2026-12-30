// Chat cards and dialogs in the inked look (Rules 2.2 and 2.1). They keep the markup their own code writes; this only hangs the look and the Job's colours on them.
import {inkJob} from "./ink-view.mjs?v=0.4.0";
import {dialogTip, BUTTON_TIPS} from "./ink-tips.mjs?v=0.4.0";
import {usesRules21} from "./rules-version.mjs?v=0.4.0";

const OURS = ["swords-fit-dialog", "swords-attack-dialog"];
let pressed = ""; // the Job whose sheet or card was pressed last: a dialog wears the colours of what opened it

/** The Job colours of an Actor, as its own sheet picks them. */
export function actorJob(actor) {
  const items = actor?.items?.contents ?? [];
  return inkJob(items.filter(item => item.type === "barang").map(item => ({sect: item.system.sect, ingested: item.system.ingested})), items.filter(item => ["technique", "magick"].includes(item.type)).map(item => item.system.sect));
}

export function inkCard(message, html) {
  const cards = [...html.querySelectorAll(".r21-chat")]; if (!cards.length) return;
  const speaker = message.speaker ?? {}, actor = globalThis.game?.actors?.get?.(speaker.actor) ?? null, job = actorJob(actor);
  html.classList.add("tenk-message");
  for (const card of cards) { card.classList.add("tenk", "tenk-chat"); card.dataset.job = job; }
}

export function inkDialog(app, element) {
  if (!OURS.some(name => app.options?.classes?.includes(name))) return;
  element.classList.remove("swords-attack-dialog", "swords"); // the 2.0.3 look hangs on these
  element.classList.add("tenk", "tenk-dialog"); element.dataset.job = pressed;
  for (const field of element.querySelectorAll(".dialog-content :is(input, select, textarea)")) {
    const host = field.closest("label") ?? field; if (host.dataset.tooltip || host.closest("[data-tooltip]")) continue;
    const tip = dialogTip(field.name, field.matches("[type=checkbox], [type=radio]")) || host.getAttribute("title"); if (tip) { host.dataset.tooltip = tip; host.removeAttribute("title"); }
  }
  for (const button of element.querySelectorAll(".form-footer button")) if (!button.dataset.tooltip && BUTTON_TIPS[button.dataset.action]) button.dataset.tooltip = BUTTON_TIPS[button.dataset.action];
}

export function registerInkSkin() {
  if (!usesRules21()) return;
  document.addEventListener("click", event => { const from = event.target.closest?.(".tenk[data-job]"); pressed = from?.dataset.job ?? ""; }, {capture: true});
  Hooks.on("renderChatMessageHTML", inkCard);
  Hooks.on("renderDialogV2", inkDialog);
  import("./ink-browser.mjs?v=0.4.0").then(({registerInkBrowser}) => registerInkBrowser());
}
