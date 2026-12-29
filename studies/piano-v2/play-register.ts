// Adapt the studio's existing controls. The range, octave steps and note
// indicators stay bound to the same keyboard, including after a rotation.
export function installRegister() {
  function get(id: string) {
    const node = document.getElementById(id);
    if (!node) throw Error(`Commande de jeu manquante #${id}`);
    return node;
  }
  const panel = document.createElement("section");
  panel.id = "register-panel";
  panel.popover = "auto";
  panel.setAttribute("role", "dialog");
  panel.setAttribute("aria-labelledby", "register-title");
  panel.innerHTML = `
    <div class="row">
      <h2 id="register-title">Registre</h2>
      <output aria-live="off"></output>
      <button type="button" popovertarget="register-panel" popovertargetaction="hide" aria-label="Fermer le registre">×</button>
    </div>
    <div class="register-track"></div>
    <p>Glissez sur les 88 touches. Les boutons − et + changent d’octave.</p>`;
  get("lab").append(panel);

  const map = get("map");
  const span = get("span");
  const slider = get("range");
  const trigger = document.createElement("button");
  trigger.id = "register";
  trigger.type = "button";
  trigger.popoverTargetElement = panel;
  trigger.setAttribute("aria-haspopup", "dialog");
  trigger.setAttribute("aria-controls", panel.id);
  trigger.setAttribute("aria-keyshortcuts", "ArrowLeft ArrowRight");
  trigger.title = "Choisir le registre · ← et → changent d’octave";
  trigger.innerHTML = '<span class="register-label">Registre</span>';
  trigger.append(span);
  map.before(trigger);
  panel.querySelector(".register-track")?.append(map);

  const previous = get("prev"),
    next = get("next");
  previous.title = "Octave précédente";
  next.title = "Octave suivante";
  map.before(previous);
  map.after(next);
  trigger.onkeydown = (e) => {
    if (e.ctrlKey || e.altKey || e.metaKey || e.isComposing) return;
    if (e.key !== "ArrowLeft" && e.key !== "ArrowRight") return;
    e.preventDefault();
    (e.key === "ArrowLeft" ? previous : next).click();
  };
  const output = panel.querySelector("output");
  const sync = () => {
    if (output) output.textContent = span.textContent;
  };
  sync();
  new MutationObserver(sync).observe(span, { childList: true });
  panel.addEventListener("toggle", () => {
    if (panel.matches(":popover-open")) slider.focus({ preventScroll: true });
  });
  get("stop").title = "Tout arrêter";
}
