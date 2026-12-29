import { createPortal } from "react-dom";
import {
  ArrowDown,
  ArrowRight,
  Check,
  ChevronDown,
  Grid2x2,
  X,
} from "lucide-react";
import {
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type KeyboardEvent,
} from "react";
import type { Desk } from "./Controls";
import type { PedalView } from "./visit";
import { currentCourse, courses, type Course } from "./discovery";
import geste from "./geste.webp";
import apres from "./apres.webp";
import pedale from "./pedale.webp";
import registres from "./registres.webp";
import repetition from "./repetition.webp";
import "./catalogue.css";

const images: Record<Course["id"], string> = {
  geste,
  apres,
  pedale,
  registres,
  repetition,
};
const variant = new URLSearchParams(location.search).get("galerie");
export const gallery = variant && /^[abc]$/.test(variant) ? variant : undefined;
const folio = (i: number) => String(i + 1).padStart(2, "0");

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
    if (
      e.currentTarget.closest("[data-gallery]") &&
      (e.key === "ArrowDown" || e.key === "ArrowUp")
    ) {
      // Rows may contain three, two or a single full-width card.
      const rows = [...new Set(options.map((el) => el.offsetTop))];
      const row = rows.indexOf(options[i].offsetTop);
      const next =
        rows[
          (row + (e.key === "ArrowDown" ? 1 : -1) + rows.length) % rows.length
        ];
      const center = (el: HTMLElement) => el.offsetLeft + el.offsetWidth / 2;
      const gap = (el: HTMLElement) =>
        Math.abs(center(el) - center(options[i]));
      options
        .filter((el) => el.offsetTop === next)
        .sort((a, b) => gap(a) - gap(b))[0]
        ?.focus();
      return;
    }
    options[(steps[e.key] + options.length) % options.length].focus();
  }
}
type ListProps = {
  active?: Course["id"];
  choose: (course: Course) => void;
  pictures: boolean;
};
// Three 238px cards and two 11px gutters. The dialog and the landing
// page have different insets, even at the same viewport width.
const gridWidth = 736;
function List({ active, choose, pictures }: ListProps) {
  const list = useRef<HTMLDivElement>(null);
  const [layout, setLayout] = useState("c");
  useLayoutEffect(() => {
    const el = list.current;
    if (!el || !pictures || gallery) return;
    const updateLayout = (width: number) =>
      setLayout(width >= gridWidth ? "a" : "c");
    updateLayout(el.getBoundingClientRect().width);
    const observer = new ResizeObserver(([entry]) =>
      updateLayout(entry.contentRect.width),
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, [pictures]);
  return (
    <div
      className="lesson-list"
      ref={list}
      data-gallery={pictures ? (gallery ?? layout) : undefined}
      data-count={courses.length}
    >
      {courses.map((course, i) => (
        <button
          type="button"
          key={course.id}
          data-lesson={course.id}
          onKeyDown={move}
          aria-current={active === course.id}
          onClick={() => choose(course)}
        >
          {pictures && (
            <span className="still">
              {/* biome-ignore lint/performance/noImgElement: Local thumbnails in the Vite study. */}
              <img src={images[course.id]} alt="" width="800" height="400" />
              {course.id === "pedale" && (
                <>
                  <span className="pedal-mark left-pedal" aria-hidden="true">
                    <ArrowDown />
                  </span>
                  <span className="pedal-mark middle-pedal" aria-hidden="true">
                    <ArrowDown />
                  </span>
                  <span className="pedal-mark" aria-hidden="true">
                    <ArrowDown />
                  </span>
                </>
              )}
            </span>
          )}
          <span className="number">{folio(i)}</span>
          <strong>{course.name}</strong>
          {active === course.id ? <Check /> : <ArrowRight />}
          {pictures && <span className="question">{course.question}</span>}
        </button>
      ))}
    </div>
  );
}
function quiet(v: Desk["v"]) {
  if (v.nav.registers || v.nav.repeating)
    window.dispatchEvent(new Event("piano:quiet"));
  if (v.nav.sustain) v.clock.reset();
  else if (v.clock.live || v.clock.sounding) v.clock.stop();
}
// The heading can be replaced when a lesson or a diagram loads.
// Restore the focus after that change, even if the old opener survived.
export function focusLesson(target = ".heading .opener") {
  requestAnimationFrame(() => {
    window.scrollTo(0, 0);
    document
      .querySelector<HTMLButtonElement>(target)
      ?.focus({ preventScroll: true });
  });
}
export function openPedal(v: Desk["v"], view: PedalView) {
  v.choosePedal(view);
  focusLesson(".pedal-choice [aria-pressed=true]");
}
function select(v: Desk["v"], course: Course) {
  quiet(v);
  course.open(v);
}
export function Welcome({ v, start }: { v: Desk["v"]; start: () => void }) {
  const title = useRef<HTMLHeadingElement>(null);
  useEffect(() => {
    title.current?.focus({ preventScroll: true });
  }, []);
  return (
    <main className="discovery catalogue">
      <div className="intro">
        <span>Comprendre · {courses.length} parcours</span>
        <h1 ref={title} tabIndex={-1}>
          Du geste au son
        </h1>
        <p>Commencez par la question de votre choix.</p>
      </div>
      <List
        pictures
        choose={(course) => {
          select(v, course);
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
  const id = currentCourse(v).id,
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
  function choose(target: Course) {
    close();
    select(v, target);
    focusLesson();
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
      aria-label={
        footer
          ? "Tous les parcours"
          : `${folio(i)} ${courses[i].name} · Changer de parcours · ${i + 1} sur ${courses.length}`
      }
      title={footer ? "Tous les parcours" : "Changer de parcours"}
      aria-expanded={menu || album}
      aria-haspopup={footer ? "dialog" : undefined}
      data-course={id}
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
        if (footer) all();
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
          <Grid2x2 aria-hidden="true" />
          <span className="number">{folio(i)}</span>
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
            className="catalogue flyout"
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
            <List active={active} choose={choose} pictures={false} />

            <button
              type="button"
              className="all"
              aria-haspopup="dialog"
              onClick={all}
            >
              <Grid2x2 />
              Tous les parcours
            </button>
          </nav>,
          document.body,
        )}
      {album &&
        createPortal(
          <dialog
            className="catalogue album"
            data-motion={n.setup !== "still"}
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
              <h2>Tous les parcours</h2>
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
