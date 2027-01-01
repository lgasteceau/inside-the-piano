import { composition, icon } from "./parts.mjs";

// Both layouts share the same programme and navigation controls.
export function installNavigation(lab) {
  lab.querySelector(".lenses").insertAdjacentHTML(
    "beforebegin",
    `
    <button id="programme" title="Retour au programme">${icon("left")}Programme</button>
    <div id="bookmark"></div>
  `,
  );
  const approach = lab.querySelector("#approach");
  approach.add(new Option("Programme", "programme"));
  approach.setAttribute(
    "aria-label",
    "Mode d’observation ou retour au programme",
  );
}

const entrances = `
  <div class="entrances" role="group" aria-label="Explorer l’exercice">
    <button data-enter="contemplation">
      ${icon("eye")}<span>Contemplation<small>Observer le piano entier</small></span>${icon("right")}
    </button>
    <button data-enter="analyse">
      ${icon("grid")}<span>Analyse<small>Examiner la mécanique</small></span>${icon("right")}
    </button>
  </div>`;

export function layout(page, state) {
  page.innerHTML = composition(state.variant);
  page.querySelector(".work h1").textContent = state.cursor.clock.score.label;
  if (state.landing) {
    page.querySelector(".work h1").textContent = "Au programme";
    const choice = document.createElement("select");
    choice.id = "exercise";
    choice.setAttribute(
      "aria-label",
      "Choisir un exercice synthétique original",
    );
    choice.add(new Option("Accords et pédale", "accords"));
    choice.add(new Option("Répétitions", "repetitions"));
    choice.value = state.cursor.id;
    const hint = document.createElement("p");
    hint.className = "exercise-hint";
    hint.textContent =
      state.cursor.id === "accords"
        ? "Observez les cinq touches remonter pendant que la pédale prolonge le son."
        : "Suivez le retour du marteau entre les douze frappes du do central.";
    page.querySelector(".opus").replaceWith(choice, hint);
    page.querySelector(".transport").remove();
    page.querySelector(".study").remove();
    page.querySelector(".cameras").remove();
    page.insertAdjacentHTML("beforeend", entrances);
  } else if (state.analysis) {
    bindIndex(page.querySelector(".index"));
  }
  page.setAttribute(
    "aria-label",
    `Répertoire · ${state.landing ? "Programme" : state.analysis ? "Analyse" : "Contemplation"}`,
  );
}

// One Tab stop for the whole index. Arrows inspect, Enter or Space selects.
function bindIndex(index) {
  const cells = Array.from(index.querySelectorAll("[data-measure]"));
  const strip = index.querySelector(".numbers");
  index.setAttribute(
    "aria-description",
    "Se déplacer avec les flèches. Début rejoint la levée, Fin la dernière mesure. Entrée ou Espace sélectionne la mesure.",
  );
  index.addEventListener("keydown", (event) => {
    if (
      event.altKey ||
      event.metaKey ||
      event.ctrlKey ||
      !event.target.matches("[data-measure]")
    )
      return;
    const n = Number(event.target.dataset.measure);
    const stride = getComputedStyle(strip).display === "grid" ? 5 : 1;
    const moves = {
      ArrowLeft: n - 1,
      ArrowRight: n + 1,
      ArrowUp: n - stride,
      ArrowDown: n + stride,
      Home: 0,
      End: cells.length - 1,
    };
    if (!Object.hasOwn(moves, event.key)) return;
    event.preventDefault();
    const next =
      cells[Math.max(0, Math.min(moves[event.key], cells.length - 1))];
    event.target.tabIndex = -1;
    next.tabIndex = 0;
    next.focus();
  });
  index.addEventListener("focusout", (event) => {
    if (index.contains(event.relatedTarget)) return;
    for (const cell of cells)
      cell.tabIndex = cell.hasAttribute("aria-current") ? 0 : -1;
  });
}

export function updateIndex(cursor) {
  const index = document.querySelector(".index");
  const focus = index.contains(document.activeElement)
    ? document.activeElement
    : null;
  for (const cell of index.querySelectorAll("[data-measure]")) {
    const n = Number(cell.dataset.measure);
    cell.toggleAttribute(
      "data-range",
      !cursor.whole && n >= cursor.first && n <= cursor.last,
    );
    const active = n === cursor.at;
    if (active) cell.setAttribute("aria-current", "step");
    else cell.removeAttribute("aria-current");
    cell.tabIndex = (focus ? cell === focus : active) ? 0 : -1;
    const strip = cell.parentElement;
    if (
      active &&
      (!focus || cell === focus) &&
      strip.classList.contains("numbers") &&
      strip.scrollWidth > strip.clientWidth
    ) {
      strip.scrollLeft =
        cell.offsetLeft - (strip.clientWidth - cell.offsetWidth) / 2;
    }
  }
  index.querySelector("#extent").textContent =
    cursor.whole && !cursor.loop ? "Levée et 25 mesures" : rangeLabel(cursor);
}

export function bounds(cursor) {
  const first = cursor.first || "L";
  const end = cursor.last || "L";
  return first === end ? String(first) : first + "–" + end;
}
export function rangeLabel(cursor) {
  return (
    (cursor.loop ? "Boucle " : "Passage ") +
    bounds(cursor).replace(/^L/, "Levée")
  );
}
export function marker(cursor) {
  const pos = cursor.at ? `Mesure ${cursor.at}` : "Levée";
  const parts = [pos];
  if (!cursor.whole || cursor.loop) {
    parts.push(rangeLabel(cursor));
    if (cursor.loop) parts.push("Tour " + cursor.turn);
  }
  if (cursor.rate !== 1)
    parts.push(`${String(cursor.rate).replace(".", ",")}×`);
  return parts.length === 1 && !cursor.at
    ? "Levée et 25 mesures"
    : parts.join(" · ");
}
