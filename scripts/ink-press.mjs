/** A press may first end a field: what that field changes is drawn once the press is over, or the button under the pointer would be replaced and miss it.
 * Returns a function that runs a drawing now, or right after the press. */
export function afterPress(root) {
  let pressed = false, waiting = null;
  const over = () => setTimeout(() => { pressed = false; const draw = waiting; waiting = null; draw?.(); });
  root.addEventListener("pointerdown", () => { pressed = true; for (const name of ["pointerup", "pointercancel"]) window.addEventListener(name, over, {once: true}); }, true);
  return draw => { if (pressed) waiting = draw; else draw(); };
}
