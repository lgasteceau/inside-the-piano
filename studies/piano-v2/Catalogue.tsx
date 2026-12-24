import { createPortal } from "react-dom";
import { ArrowRight, Check, ChevronDown, Grid2x2, X } from "lucide-react";
import {
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type KeyboardEvent,
} from "react";
import type { Desk } from "./Controls";
import { lesson, six, variant } from "./discovery";
import geste from "./geste.webp";
import apres from "./apres.webp";
import pedale from "./pedale.webp";
import "./catalogue.css";

const courses = [
  {
    id: "geste",
    name: "Le geste",
    question: "Comment la touche lance-t-elle le marteau ?",
    image: geste,
  },
  {
    id: "apres",
    name: "Après la frappe",
    question: "Comment la vibration arrive-t-elle à l’oreille ?",
    image: apres,
  },
  {
    id: "pedale",
    name: "Pédale forte",
    question: "Pourquoi le son dure-t-il quand on relève le doigt ?",
    image: pedale,
  },
];
const examples = [
  ["Le registre grave", "Pourquoi les cordes graves sont-elles filées ?"],
  ["La pédale douce", "Comment le marteau change-t-il de timbre ?"],
  ["La répétition", "Comment rejouer avant le retour de la touche ?"],
];
const folio = (i: number) => String(i + 1).padStart(2, "0");
const illustrated = variant === "d3";
function move(e: KeyboardEvent<HTMLElement>) {
  const options = Array.from(
    e.currentTarget.parentElement?.querySelectorAll<HTMLButtonElement>(
      "button:not(:disabled)",
    ) ?? [],
  );
  const i = options.indexOf(e.target as HTMLButtonElement);
  const steps: Record<string, number> = {
    ArrowDown: i + 1,
    ArrowRight: i + 1,
    ArrowUp: i - 1,
    ArrowLeft: i - 1,
    Home: 0,
    End: options.length - 1,
  };
  if (i >= 0 && Object.hasOwn(steps, e.key)) {
    e.preventDefault();
    e.stopPropagation();
    options[(steps[e.key] + options.length) % options.length].focus();
  }
}
type ListProps = {
  active?: string;
  choose: (id: string) => void;
  pictures: boolean;
};
function List({ active, choose, pictures }: ListProps) {
  return (
    <>
      <div className="lesson-list">
        {courses.map(({ id, name, question, image }, i) => (
          <button
            type="button"
            key={id}
            data-lesson={id}
            onKeyDown={move}
            aria-current={active === id}
            onClick={() => choose(id)}
          >
            {pictures && (
              // biome-ignore lint/performance/noImgElement: Local thumbnails in the Vite study.
              <img src={image} alt="" width="800" height="400" />
            )}
            <span className="number">{folio(i)}</span>
            <strong>{name}</strong>
            {active === id ? <Check /> : <ArrowRight />}
            {pictures && <span className="question">{question}</span>}
          </button>
        ))}
      </div>
      {six && (
        <section className="examples">
          <p>Simulation · Exemples fictifs, non jouables</p>
          <div>
            {examples.map(([name, question], i) => (
              <div key={name}>
                <span className="number">{folio(i + courses.length)}</span>
                <strong>{name}</strong>
                {pictures && <span className="question">{question}</span>}
              </div>
            ))}
          </div>
        </section>
      )}
    </>
  );
}
function quiet(v: Desk["v"]) {
  if (v.nav.sustain) v.clock.reset();
  else if (v.clock.live || v.clock.sounding) v.clock.stop();
}
function select(v: Desk["v"], id: string) {
  quiet(v);
  if (id === "pedale") v.choosePedal();
  else v.chooseCourse(id === "apres");
}
export function Welcome({ v, start }: { v: Desk["v"]; start: () => void }) {
  const title = useRef<HTMLHeadingElement>(null);
  useEffect(() => {
    title.current?.focus({ preventScroll: true });
  }, []);
  return (
    <main className="discovery catalogue">
      <div className="intro">
        <span>Comprendre · Do4</span>
        <h1 ref={title} tabIndex={-1}>
          Du geste au son
        </h1>
        <p>Choisissez une question à explorer sur le piano à queue.</p>
      </div>
      <List
        pictures
        choose={(id) => {
          select(v, id);
          start();
        }}
      />
    </main>
  );
}
export function Picker({ v, n, footer = false }: Desk & { footer?: boolean }) {
  const trigger = useRef<HTMLButtonElement>(null),
    pop = useRef<HTMLElement>(null),
    dialog = useRef<HTMLDialogElement>(null);
  const [menu, setMenu] = useState(false),
    [album, setAlbum] = useState(false);
  const id = lesson(v),
    i = courses.findIndex((entry) => entry.id === id);
  const active = n.mode === "comprendre" ? id : undefined;
  function close() {
    if (pop.current?.matches(":popover-open")) pop.current.hidePopover();
    setMenu(false);
    if (dialog.current?.open) dialog.current.close();
    setAlbum(false);
    trigger.current?.focus({ preventScroll: true });
  }
  function all() {
    quiet(v);
    if (pop.current?.matches(":popover-open")) pop.current.hidePopover();
    setMenu(false);
    setAlbum(true);
  }
  function choose(target: string) {
    close();
    select(v, target);
    if (footer)
      requestAnimationFrame(() =>
        document.querySelector<HTMLButtonElement>(".heading .opener")?.focus(),
      );
  }
  useLayoutEffect(() => {
    const box = pop.current,
      anchor = trigger.current;
    if (!box || !menu || !anchor) return;
    const place = () => {
      const r = anchor.getBoundingClientRect();
      const below = innerHeight - r.bottom - 8,
        above = r.top - 8;
      const down = below >= box.scrollHeight || below >= above;
      box.style.maxHeight = `${Math.max(120, down ? below : above)}px`;
      box.style.left = `${Math.max(8, Math.min(innerWidth - box.offsetWidth - 8, r.left))}px`;
      box.style.top = `${Math.max(8, down ? r.bottom : r.top - box.offsetHeight)}px`;
    };
    box.showPopover();
    place();

    const current = box.querySelector<HTMLButtonElement>("[aria-current=true]");
    (current ?? box.querySelector("button"))?.focus({ preventScroll: true });
    const hide = () => {
      if (box.matches(":popover-open")) box.hidePopover();
      setMenu(false);
    };
    const toggle = () => {
      if (!box.matches(":popover-open")) setMenu(false);
    };
    box.addEventListener("toggle", toggle);
    window.addEventListener("resize", place);
    window.addEventListener("scroll", hide);
    return () => {
      box.removeEventListener("toggle", toggle);
      window.removeEventListener("resize", place);
      window.removeEventListener("scroll", hide);
    };
  }, [menu]);
  useLayoutEffect(() => {
    if (!album) return;
    const el = dialog.current;
    el?.showModal();
    el?.querySelector<HTMLButtonElement>("[aria-current=true]")?.focus({
      preventScroll: true,
    });
  }, [album]);
  const dismiss = useRef(false);
  const button = (
    <button
      type="button"
      className={footer ? "catalogue-link" : "opener"}
      aria-expanded={menu || album}
      ref={trigger}
      onPointerDown={() => {
        dismiss.current = menu;
      }}
      onClick={(e) => {
        if (e.detail && dismiss.current) {
          dismiss.current = false;
          close();
          return;
        }
        if (footer && !illustrated) all();
        else {
          quiet(v);
          setMenu(!menu);
        }
      }}
    >
      {footer ? (
        <>
          <Grid2x2 />
          Parcours
        </>
      ) : (
        <>
          <span>
            Parcours <span className="number">{folio(i)}</span>
          </span>
          <strong>{courses[i].name}</strong>
          <ChevronDown />
        </>
      )}
    </button>
  );
  return (
    <>
      {footer ? button : <div className="courses switcher">{button}</div>}
      {menu &&
        createPortal(
          <nav
            className={
              illustrated ? "catalogue flyout illustrated" : "catalogue flyout"
            }
            popover="auto"
            ref={pop}
            aria-label="Choisir un parcours"
            onBlur={(e) => {
              if (
                e.relatedTarget &&
                !e.currentTarget.contains(e.relatedTarget)
              ) {
                if (pop.current?.matches(":popover-open"))
                  pop.current.hidePopover();
                setMenu(false);
              }
            }}
            onKeyDown={(e) => {
              e.stopPropagation();
              if (e.key === "Escape") {
                e.preventDefault();
                close();
              }
            }}
          >
            <List active={active} choose={choose} pictures={illustrated} />
            {!illustrated && (
              <button type="button" className="all" onClick={all}>
                <Grid2x2 />
                Tous les parcours
              </button>
            )}
          </nav>,
          document.body,
        )}
      {album &&
        createPortal(
          <dialog
            className="catalogue album"
            ref={dialog}
            aria-label="Tous les parcours"
            onKeyDown={(e) => e.stopPropagation()}
            onCancel={(e) => {
              e.preventDefault();
              close();
            }}
            onClick={(e) => {
              const r = e.currentTarget.getBoundingClientRect();
              if (
                e.target === e.currentTarget &&
                (e.clientX < r.left ||
                  e.clientX > r.right ||
                  e.clientY < r.top ||
                  e.clientY > r.bottom)
              )
                close();
            }}
          >
            <div className="album-title">
              <h2>Parcours du Do4</h2>
              <button type="button" aria-label="Fermer" onClick={close}>
                <X />
              </button>
            </div>
            <List active={active} choose={choose} pictures />
          </dialog>,
          document.body,
        )}
    </>
  );
}
