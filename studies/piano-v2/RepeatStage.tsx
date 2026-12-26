import { useFrame, useThree } from "@react-three/fiber";
import { useLayoutEffect, useRef } from "react";
import { mount } from "../reprise/controller";
import page from "../reprise/index.html?raw";
import css from "../reprise/style.css?inline";
import type { Visit } from "./visit";

// Keep Fiber's canvas and context. Only the controls belong to the shadow
// tree. A slot puts the existing canvas at the position of the study's view.
export default function RepeatStage({
  v,
  ready,
}: {
  v: Visit;
  ready: () => void;
}) {
  const gl = useThree((s) => s.gl);
  const setSize = useThree((s) => s.setSize);
  const controls = useRef<ReturnType<typeof mount> | null>(null);
  useFrame(() => controls.current?.render(), 1);
  useLayoutEffect(() => {
    const canvas = gl.domElement;
    const host = canvas.closest<HTMLDivElement>(".stage");
    if (!host) throw Error("Scène de la répétition absente");
    const root = host.shadowRoot ?? host.attachShadow({ mode: "open" });
    const template = new DOMParser().parseFromString(page, "text/html");
    const main = template.querySelector("main");
    if (!main) throw Error("Commandes du Do4 absentes");
    main.querySelector("canvas")?.replaceWith(document.createElement("slot"));
    main
      .querySelector("#rise")
      ?.setAttribute("aria-label", "Remontée de la touche Do4");
    const intro = main.querySelector(".intro > div");
    if (intro)
      intro.innerHTML =
        '<button type="button" id="back">← Le geste</button><button type="button" id="summary">Comparer les essais</button>';
    const limit = main.querySelector("footer span");
    if (limit)
      limit.textContent =
        "Modèle qualitatif · La remontée nécessaire varie selon le réglage.";
    main.insertAdjacentHTML(
      "beforeend",
      '<dialog id="plate" aria-label="Comparer les trois essais"><button id="dismiss" type="button">Fermer ×</button><div id="cases"></div></dialog>',
    );
    const style = document.createElement("style");
    style.textContent =
      css.replace(":root", ":host") +
      `
   :host {background:none; color:var(--ink);font:16px Geist,sans-serif}
   main{min-height:calc(100svh - var(--mast) - var(--foot) - 96px)}
   .stage{margin:0;min-height:300px}
   slot::slotted(div){position:absolute;inset:0}
   .intro{padding:0;text-align:left}
   #back,#summary{padding:0 12px;color:var(--red);border-radius:4px}
   #back{border:1px solid var(--line)}
   .desk{padding:15px 0;min-height:156px}
   footer{padding:9px 0}
   dialog{background:var(--paper);color:inherit;border:1px solid var(--line);max-height:92svh;width:min(1350px,96vw)}
   dialog::backdrop{background:#332a2388}
   dialog #dismiss{float:right;position:sticky;top:0;z-index:2;background:var(--red);color:white}
   dialog .plate{padding:0;min-height:0}
   article button{color:var(--red);padding:0}
   @media(max-width:850px){
   main{min-height:calc(100svh - var(--mast) - var(--foot) - 72px)}
   .stage{min-height:248px}
   .desk{padding:8px 0;gap:4px}
   #summary,#back{font-size:12px;padding:0 6px}
   .meter div{margin-bottom:3px}
   footer{padding:5px 0}
   }
   @media(max-width:370px){.stage{min-height:204px}.lesson{min-height:88px}#summary,#back{padding:0 3px}}
   @media(max-width:370px) and (max-height:680px){
   .stage{min-height:196px}
   .desk{padding:4px 0;gap:2px}
   .lesson{min-height:79px}
   .intro button{min-height:34px}
   }
   `;
    style.textContent += `
      :host([data-large-text=true]) main {overflow-wrap:anywhere;min-height:0}
      :host([data-large-text=true]) :is(.intro,.examples,.intro>div,nav,.actions div,label,footer) {flex-wrap:wrap;gap:6px;max-width:100%}
      :host([data-large-text=true]) .desk {display:block}
      :host([data-large-text=true]) :is(.actions,.lesson,.control) {height:auto;display:block;margin:12px 0}
      :host([data-large-text=true]) button {white-space:normal;height:auto;max-width:100%;padding-block:8px}
      :host([data-large-text=true]) .stage {margin:0;min-height:0;padding-top:260px}
      :host([data-large-text=true]) button#key {display:none}
      :host([data-large-text=true]) #parts button {position:static;transform:none}
      :host([data-large-text=true]) :is(nav,.comparison) {position:static;transform:none}
      :host([data-large-text=true]) slot::slotted(div) {height:255px!important}
      :host([data-large-text=true]) #leaders {display:none}
    `;
    root.replaceChildren(style, main);
    // Moving the slot changes the viewport before Fiber's resize observer runs.
    function syncViewport() {
      const rect = canvas.parentElement?.getBoundingClientRect();
      if (rect?.width && rect.height)
        setSize(rect.width, rect.height, rect.top, rect.left);
    }
    syncViewport();
    const back = root.getElementById("back");
    if (back)
      back.onclick = () => {
        const focus = v.fromGesture ? ".to-repeat" : ".heading .opener";
        v.chooseCourse(false);
        requestAnimationFrame(() =>
          (
            document.querySelector<HTMLButtonElement>(focus) ??
            document.querySelector<HTMLButtonElement>(".heading .opener")
          )?.focus(),
        );
      };
    controls.current = mount(root, canvas, {
      renderer: gl,
      initial: v.nav.preparation,
      reduced: v.clock.reduced,
      save: (preparation) => {
        if (v.nav.repeating && v.nav.preparation !== preparation)
          v.patch({ preparation });
      },
    });
    const update = () => controls.current?.felts(v.rendering.getState());
    update();
    const unsubscribe = v.rendering.subscribe(update);
    ready();
    return () => {
      unsubscribe();
      controls.current?.dispose();
      controls.current = null;
      root.replaceChildren(document.createElement("slot"));
      syncViewport();
    };
  }, [v, gl, ready, setSize]);
  return null;
}
