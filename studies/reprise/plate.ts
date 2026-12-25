import { attempt, release, Trace } from "./motion";
import type { studio } from "./view";

export function plate(
  canvas: HTMLCanvasElement,
  draw: ReturnType<typeof studio>,
  embedded?: {
    main: HTMLElement;
    labels: Element;
    choose: (amount: number) => void;
  },
) {
  const labels = embedded?.labels ?? document.querySelector("#leaders");
  const main = embedded?.main ?? document.querySelector("main");
  const link = document.querySelector("a");
  if (!labels || !main) throw Error("Planche absente");
  const markers = labels;
  if (!embedded && link) {
    link.href = "./";
    link.textContent = "Essayer Do4 ↗";
  }
  main.className = "plate";
  main.innerHTML =
    '<div class="eyebrow">Do4 · Piano à queue · Deux pressions</div><h1>Quand le bâton <em>revient sous le rouleau</em></h1><p>Trois positions juste avant de réappuyer. La même mécanique est vue de profil puis à la loupe.</p><div class="switch"><button type="button">Insuffisant</button><button type="button">Partiel</button><button type="button">Complet</button></div><div class="cases"></div>';
  if (!embedded) document.body.append(canvas);
  canvas.classList.add("offscreen");
  function still(n: number, zoom: boolean) {
    draw(release(n), 0, zoom, true);
    return `<div class="still"><img alt="" src="${canvas.toDataURL()}"><svg viewBox="0 0 540 310" aria-hidden="true">${markers.innerHTML}</svg></div>`;
  }
  for (const [amount, title, hint] of [
    [
      0.1,
      "Retour insuffisant",
      "L’attrape est dégagée. Le bâton reste à côté du rouleau et la seconde pression échoue.",
    ],
    [
      0.45,
      "Retour partiel",
      "Le levier porte le rouleau. Le bâton est revenu dessous et peut relancer le marteau.",
    ],
    [
      1,
      "Retour complet",
      "La touche et le marteau sont au repos. Le bâton transmet de nouveau la poussée.",
    ],
  ] as const) {
    const trials = [new Trace(attempt()), new Trace(attempt(amount))];
    let count = 0;
    for (const t of trials) {
      while (!t.done) t.advance(Infinity);
      count += t.hits;
    }
    const hits = `${count} frappe${count === 2 ? "s" : ""}`;
    main
      .querySelector(".cases")
      ?.insertAdjacentHTML(
        "beforeend",
        `<article><label>Deux pressions <b>${hits}</b></label><h2>${title}</h2>${still(amount, false)}${still(amount, true)}<p>${hint}</p><a href="?retour=${amount * 100}">Essayer cette position →</a></article>`,
      );
  }
  if (embedded) {
    canvas.classList.remove("offscreen");
    for (const a of main.querySelectorAll<HTMLAnchorElement>("article a")) {
      const b = document.createElement("button");
      b.type = "button";
      b.textContent = a.textContent;
      const n = Number(new URL(a.href).searchParams.get("retour")) / 100;
      b.onclick = () => embedded.choose(n);
      a.replaceWith(b);
    }
  } else canvas.remove();
  const tabs = main.querySelectorAll<HTMLButtonElement>(".switch button");
  const cards = main.querySelectorAll("article");
  const select = (index: number) => {
    tabs.forEach((b, i) => {
      b.setAttribute("aria-pressed", String(index === i));
      cards[i].classList.toggle("current", index === i);
    });
  };
  tabs.forEach((button, index) => {
    button.onclick = () => select(index);
  });
  select(0);
  main.insertAdjacentHTML(
    "beforeend",
    "<footer>Loupe · Pointe du bâton en bordeaux, axe du rouleau en pointillé. <span>Positions illustratives, sans seuil universel. Le total inclut la première frappe.</span></footer>",
  );
}
