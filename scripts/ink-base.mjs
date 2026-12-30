// What the inked windows for characters, World Beings and Items share: one part per tab, redrawn only when it changed.
/** Buttons that change nothing: they stay alive for someone who may only look. */
const FREE = new Set(["sheetPanel", "editItem", "editEffect", "openCompendium"]);

export const Inked = Base => class extends Base {
  /** Tabs that moved or were renamed; a remembered or requested one lands where its content went. */
  static MOVED = {};

  /** The HTML each part was last drawn from, so a part that did not change is left alone. */
  #drawn = new Map();

  _initializeApplicationOptions(options) {
    const ready = super._initializeApplicationOptions(options);
    ready.classes = ready.classes.filter(name => name !== "swords"); // the 2.0.3 look hangs on that class
    return ready;
  }

  _replaceHTML(result, content, options) {
    for (const [id, element] of Object.entries(result)) {
      const html = element.outerHTML, now = content.querySelector(`[data-application-part="${id}"]`);
      if (now && !options.isFirstRender && this.#drawn.get(id) === html && [...now.querySelectorAll("input, select, textarea")].every(asDrawn)) delete result[id];
      else this.#drawn.set(id, html);
    }
    super._replaceHTML(result, content, options);
  }

  async _onRender(context, options) {
    this.element.dataset.job = context.ink?.job ?? "";
    await super._onRender(context, options);
  }

  _onClose(options) { super._onClose(options); this.#drawn.clear(); }

  /** Called by the shared tab switch (sheet-navigation.mjs). Nothing is redrawn. */
  _showPanel(panel) {
    const tabs = [...this.element.querySelectorAll('[data-action="sheetPanel"]')], wanted = this.constructor.MOVED[panel] ?? panel, key = tabs.some(tab => tab.dataset.panel === wanted) ? wanted : "overview";
    this._swordsPanel = key;
    for (const tab of tabs) { const on = tab.dataset.panel === key; tab.classList.toggle("on", on); tab.setAttribute("aria-pressed", String(on)); }
    for (const node of this.element.querySelectorAll("[data-tab]")) node.hidden = node.dataset.tab !== key;
  }

  _toggleDisabled(disabled) {
    super._toggleDisabled(disabled);
    if (disabled) for (const button of this.element.querySelectorAll(".tenk-body button")) if (button.classList.contains("why") || FREE.has(button.dataset.action)) button.disabled = false;
  }
};

/** A control still shows what it was drawn with; a value typed and then refused has to be drawn again. */
function asDrawn(control) {
  if (control.matches("[type=checkbox], [type=radio]")) return control.checked === control.defaultChecked;
  if (control.tagName === "SELECT") return control.matches("[data-board-choice]") || [...control.options].every(option => option.selected === option.defaultSelected) || ![...control.options].some(option => option.defaultSelected);
  return control.value === control.defaultValue;
}
