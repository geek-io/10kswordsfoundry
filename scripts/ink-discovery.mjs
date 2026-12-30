// The Cultivator Discovery window, for Rules 2.2 and 2.1. The choices, dice and rules are in discovery21.mjs of each rulebook.
import {Inked} from "./ink-base.mjs?v=0.4.0";
import {afterPress} from "./ink-press.mjs?v=0.4.0";
import {stepCopy, stepPlace, soFar, inBoardOrder} from "./ink-discovery-view.mjs?v=0.4.0";

const at = name => `systems/10kswordsfoundry/templates/discovery/${name}.hbs`, int = value => Math.trunc(Number(value) || 0);
const STEPS = ["start", "class", "cores", "cultivations", "assets", "supply", "identity", "job", "sidhi", "review"];

export const InkDiscovery = Base => class extends Inked(Base) {
  static DEFAULT_OPTIONS = {classes: ["tenk", "tenk-sheet", "tenk-discovery"], window: {resizable: true, contentClasses: ["tenk-body"]}, position: {width: 1080, height: 800}};
  static PARTS = {mast: {template: at("mast")}, rail: {template: at("rail"), scrollable: [""]}, step: {template: at("step"), templates: [...STEPS, "picks", "tiles"].map(at), scrollable: [""]}, foot: {template: at("foot")}, you: {template: at("you"), scrollable: [""]}};

  #after = draw => draw(); #typed = null; #shownStep = null;

  /** Adds what the window shows around the choices of the current step. */
  dress(context, more) {
    const {draft, steps} = context, here = steps.findIndex(step => step.active), place = stepPlace(steps[here].label), [title, intro] = stepCopy(steps[here].key, {first: more.first, c: context});
    for (const step of steps) Object.assign(step, stepPlace(step.label), {todo: step.state === "todo", tip: step.state === "todo" ? `${step.badge} thing${step.badge === "1" ? "" : "s"} still to do here` : "Done"});
    if (context.sectChoices && (more.first || context.job?.advanced)) context.sectCards = context.sectChoices.filter(row => row.value).map(row => ({...row, label: row.value, line: row.label.slice(row.value.length).replace(/^ — /, "")}));
    for (const block of [context.sect, ...(context.extraSects ?? [])]) if (block?.rows) block.rows = inBoardOrder(block.rows);
    return Object.assign(context, {uid: this.id ?? "discovery", first: more.first, ink: {job: draft.sect}, title, intro, place, book: more.first ? "2.1" : "2.2", word: more.first ? "Sect" : "Job",
      previous: steps[here - 1] ?? null, next: steps[here + 1] ?? null, you: soFar(draft, {...more, className: context.className})});
  }

  async _onFirstRender(context, options) {
    await super._onFirstRender(context, options);
    const root = this.element;
    this.#after = afterPress(root);
    root.addEventListener("input", event => this.#onInput(event)); root.addEventListener("change", event => this.#onChange(event));
  }
  async _onRender(context, options) {
    await super._onRender(context, options);
    if (this.step !== this.#shownStep) { this.element.querySelector(".step")?.scrollTo(0, 0); this.#shownStep = this.step; }
  }
  _onPosition(position) { super._onPosition(position); this.element?.classList.toggle("narrow", (Number(position.width) || 1080) < 860); }
  _onClose(options) { super._onClose(options); clearTimeout(this.#typed); this.#shownStep = null; }

  #draw(options) { this.#after(() => { if (this.rendered) this.render(options); }); }
  #set(input, value) {
    const before = this.carryTier?.() ?? 0; this.setField(input.dataset.field, value); this.touch(); if (this.carryTier) this.warnCarry(before);
  }
  /** Typing changes the draft at once; the rail and "You, so far" follow a moment later, and the field itself is left alone. */
  #onInput(event) {
    const input = event.target, text = input.tagName === "TEXTAREA" || ["text", "search"].includes(input.type); if (!text) return;
    if (input.dataset.gmNote !== undefined) { this.gmNote = input.value; this.touch(); }
    else if (input.dataset.shop) { this.shop[input.dataset.shop] = input.value; clearTimeout(this.#typed); this.#typed = setTimeout(() => this.#draw({parts: ["step"]}), 180); return; }
    else if (input.dataset.field && !this.locked) this.#set(input, input.value); else return;
    clearTimeout(this.#typed); this.#typed = setTimeout(() => this.#draw({parts: ["rail", "foot", "you"]}), 250);
  }
  #onChange(event) {
    const input = event.target; if (input.tagName === "TEXTAREA" || ["text", "search"].includes(input.type)) return;
    const value = input.type === "checkbox" ? input.checked : input.dataset.number !== undefined ? int(input.value) : input.value;
    if (input.dataset.shop) this.shop[input.dataset.shop] = value;
    else if (input.dataset.assetPick !== undefined) this.assetPick = value;
    else if (input.dataset.field && !this.locked) this.#set(input, value); else return;
    this.#draw();
  }
};
