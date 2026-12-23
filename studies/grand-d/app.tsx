import { PerspectiveCamera as Lens, OrbitControls } from "@react-three/drei";
import { Canvas, createPortal, useFrame, useThree } from "@react-three/fiber";
import {
  Aperture,
  ArrowUpRight,
  BookOpen,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronUp,
  Columns3,
  LampDesk,
  Layers,
  Minus,
  Pause,
  Play,
  Plus,
  RotateCcw,
  X,
} from "lucide-react";
import {
  Component,
  type ComponentRef,
  Fragment,
  type ReactNode,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { createRoot } from "react-dom/client";
import {
  type OrthographicCamera,
  type PerspectiveCamera,
  Scene,
  Spherical,
  TOUCH,
} from "three";
import { Studio as Witness } from "../grand/Studio";
import {
  interior,
  isMacro,
  isPlate,
  magnified,
  plates,
  preset,
  type View,
  views,
} from "./camera";
import { antialias } from "./filter";
import { Studio } from "./Studio";
import "./style.css";

const versions = { C: "Témoin", D: "Candidat" };
type Version = keyof typeof versions;
const query = new URLSearchParams(location.search);
const captures = query.has("capture");
const turn = Number(query.get("tour")) || 0;
const labels = (Object.keys(views) as View[]).filter(
  (v) => !isPlate(v) && !isMacro(v),
);
const options = Object.keys(versions) as Version[];
const params = {
  view: query.get("vue") as View,
  version: query.get("v") as Version,
};
type Command = "left" | "right" | "in" | "out" | "up" | "down" | "reset";
type Rig = { move?: (action: Command) => void };
const touches = { ONE: TOUCH.ROTATE, TWO: TOUCH.DOLLY_PAN };
type Probe = {
  before?: () => void;
  after?: () => void;
  read: () => unknown;
  orbit: (radians: number) => void;
  select: (view: View, open: boolean, v: Version) => void;
};
declare global {
  interface Window {
    study?: Probe;
  }
}

function Camera({
  view,
  open,
  rig,
  select,
  playing,
  pause,
}: {
  view: View;
  open: boolean;
  rig: Rig;
  select: Probe["select"];
  playing: boolean;
  pause: () => void;
}) {
  const ref = useRef<ComponentRef<typeof OrbitControls>>(null);
  const {
    size: { width, height },
    camera: cam,
    invalidate,
    gl,
  } = useThree();
  const camera = cam as OrthographicCamera | PerspectiveCamera;
  useLayoutEffect(() => {
    const controls = ref.current;
    if (!controls) return;
    const pose = preset(view, open);
    const distance =
      "isPerspectiveCamera" in camera
        ? (pose.range ?? Math.max(0.68, pose.height * 2.33))
        : 5;
    const position = (
      theta: number,
      phi: number,
      r = controls.getDistance(),
    ) => {
      camera.position
        .setFromSpherical(new Spherical(r, phi, theta))
        .add(controls.target);
      controls.update();
      invalidate();
    };
    // Shift only the optical centre as the raised lid goes from front to back.
    // This common correction leaves the orbit point, pan and manual zoom intact.
    const recenter = () => {
      if (!controls || view !== "ensemble") return;
      const theta = controls.getAzimuthalAngle(),
        phi = controls.getPolarAngle();
      const elevation = Math.min(0.3, Math.cos(phi));
      const sweep =
        0.028 * Math.sin(phi) +
        (0.225 * Math.sin(theta) + 0.144 * Math.cos(theta)) * elevation;
      const shift =
        "isPerspectiveCamera" in camera
          ? open
            ? Math.max(0.009, sweep)
            : 0.35 * elevation
          : open
            ? sweep
            : 0;
      camera.setViewOffset(
        width,
        height,
        0,
        shift * Math.min(width / pose.width, height / pose.height),
        width,
        height,
      );
    };
    controls.addEventListener("change", recenter);
    function reset() {
      if (!controls) return;
      camera.clearViewOffset();
      controls.minZoom = Math.min(width, height) / 3.7;
      controls.maxZoom = Math.min(width, height) / 0.065;
      const px =
        Math.min(width / pose.width, height / pose.height) /
        ("isPerspectiveCamera" in camera &&
        ["ensemble", "profil", "dessus"].includes(view)
          ? 1.125
          : 1);
      if ("isPerspectiveCamera" in camera) {
        controls.minDistance = 0.19;
        controls.maxDistance = 8;
        camera.fov = (360 / Math.PI) * Math.atan(height / (2 * distance * px));
        camera.zoom = 1;
      } else camera.zoom = px;
      camera.updateProjectionMatrix();
      controls.target.set(...pose.target);
      const delta = view === params.view && Number.isFinite(turn) ? turn : 0;
      position(pose.az + delta, Math.PI / 2 - pose.el, distance);
      recenter();
    }
    reset();
    rig.move = (action) => {
      if (action === "reset") return reset();
      if (action === "in" || action === "out") {
        if ("isPerspectiveCamera" in camera) {
          position(
            controls.getAzimuthalAngle(),
            controls.getPolarAngle(),
            controls.getDistance() * (action === "in" ? 1 / 1.2 : 1.2),
          );
          return;
        }
        camera.zoom = Math.min(
          controls.maxZoom,
          Math.max(
            controls.minZoom,
            camera.zoom * (action === "in" ? 1.24 : 1 / 1.24),
          ),
        );
        camera.updateProjectionMatrix();
        invalidate();
        return;
      }
      position(
        controls.getAzimuthalAngle() +
          (action === "right" ? 0.2 : action === "left" ? -0.2 : 0),
        controls.getPolarAngle() +
          (action === "up" ? -0.14 : action === "down" ? 0.14 : 0),
      );
    };
    if (query.has("inspect"))
      window.study = {
        select,
        orbit: (r) => position(pose.az + r, Math.PI / 2 - pose.el),
        read: () => ({
          orientation: camera.quaternion.toArray(),
          target: controls.target.toArray(),
          position: camera.position.toArray(),
          projection: camera.projectionMatrix.toArray(),
          zoom: camera.zoom,
          draws: gl.info.render.calls,
          triangles: gl.info.render.triangles,
          frame: gl.info.render.frame,
          memory: { ...gl.info.memory },
        }),
      };
    return () => {
      controls.removeEventListener("change", recenter);
      delete rig.move;
      delete window.study;
    };
  }, [camera, gl, view, open, width, height, invalidate, select, rig]);
  useFrame(() => {
    gl.info.autoReset = false;
    gl.info.reset();
    window.study?.before?.();
  }, -100);
  useEffect(() => {
    if (playing) invalidate();
  }, [playing, invalidate]);
  useFrame((_, dt) => {
    const controls = ref.current;
    if (!controls) return;
    if (isPlate(view)) {
      camera.lookAt(controls.target);
      camera.rotateZ((plates[view].fit[6] * Math.PI) / 180);
      camera.updateMatrixWorld();
    }
    if (!playing) return;
    controls.setAzimuthalAngle(
      controls.getAzimuthalAngle() + Math.min(dt, 0.05) * 0.235,
    );
    invalidate();
  });
  return (
    <OrbitControls
      ref={ref}
      onStart={pause}
      touches={touches}
      minPolarAngle={0.001}
      maxPolarAngle={Math.PI / 2 - 0.012}
      enableDamping={false}
    />
  );
}

// One renderer and camera, with independent light environments. Keep a scene
// only after its first visit so repeated switches reuse GPU allocations.
function Piano({
  v,
  covered,
  room,
  open,
  exposed,
}: {
  v: Version;
  covered: boolean;
  room: boolean;
  open: boolean;
  exposed: boolean;
}) {
  // Portals can keep the camera present when they first mounted. Use the
  // root camera for the reflected views as well as the visible scene.
  const camera = useThree((s) => s.camera);
  const [scenes] = useState(() => ({
    C: new Scene(),
    D: new Scene(),
  }));
  const filter = useMemo(antialias, []);
  useEffect(() => () => filter.dispose(), [filter]);
  const [visited, setVisited] = useState<Version[]>([v]);
  const visible = useMemo(
    () => (visited.includes(v) ? visited : [...visited, v]),
    [visited, v],
  );
  useLayoutEffect(() => {
    if (visible !== visited) setVisited(visible);
  }, [visible, visited]);
  useFrame(({ gl, camera }) => {
    if (v === "D") filter.draw(gl, scenes.D, camera);
    else gl.render(scenes[v], camera);
    window.study?.after?.();
  }, 1);
  return (
    <>
      {visible.map((id) => (
        <Fragment key={id}>
          {createPortal(
            id === "C" ? (
              <Witness
                camera={camera}
                active={v === "C"}
                open={open}
                exposed={exposed}
              />
            ) : (
              <Studio
                room={room}
                covered={covered}
                camera={camera}
                active={v === "D"}
                open={open}
                exposed={exposed}
              />
            ),
            scenes[id],
          )}
        </Fragment>
      ))}
    </>
  );
}

const sources = [
  [
    "Toyo Piano · 2013",
    "GB1K J3049585 · sept clichés",
    "https://toyo-piano.com/used/gb1k/",
  ],
  [
    "Yamaha · GB1K",
    "Enveloppe et finition",
    "https://europe.yamaha.com/en/musical-instruments/pianos/products/grand-pianos/gb1k/",
  ],
  [
    "Yamaha · fiche technique",
    "Cotes du meuble fermé",
    "https://europe.yamaha.com/en/musical-instruments/pianos/products/grand-pianos/gb1k/specs.html",
  ],
  [
    "Yun’s Piano Tuning & Repair",
    "Taille des chevalets en érable",
    "https://www.yunspianoservice.com/shop-notes/bridge-notching-practice",
  ],
  [
    "Yamaha · Innovation Road",
    "Silhouette de 2011",
    "https://www.yamaha.com/en/about/experience/innovation-road/collection/detail/1026/",
  ],
  [
    "Thompson Pianos",
    "Clavier, pupitre et lyre",
    "https://thompsonpianos.co.uk/products/yamaha-gb1k-baby-grand-piano",
  ],
  [
    "Brock Family Music",
    "Chevilles, cordes et cadre",
    "https://brockfamilymusic.com/product/yamaha-gb1k/",
  ],
  [
    "Alamo Piano Galleries",
    "Reflets de la ceinture",
    "https://alamopianogalleries.com/products/yamaha-gb1k-grand-piano-polished-ebony-sn-kj3366057-used",
  ],
  [
    "Belfast Pianos",
    "Hauteur ouverte · variante Silent",
    "https://belfastpianos.com/product/yamaha-silent-gb1k-serial-no-j284-c-2011-polished-ebony-finish-belfast-pianos/",
  ],
  [
    "Piano Technician Tuner",
    "Couvercle abaissé · indicatif",
    "https://pianotechniciantuner.com/blog/yamaha-gb1k-baby-grand-piano-review",
  ],
];
function Info({ pause, view }: { pause: () => void; view: View }) {
  const ref = useRef<HTMLDialogElement>(null);
  return (
    <>
      <div className="references">
        {import.meta.env.VITE_REVIEW === "1" && (
          <a
            href={
              isPlate(view)
                ? `/review/planche.html?vue=${view}`
                : isMacro(view)
                  ? `/review/comparaison.html?vue=${view}`
                  : "/review/planche.html"
            }
            className="board"
            aria-label="Planche comparative"
            title="Planche comparative"
            target="_blank"
            rel="noreferrer"
          >
            <Columns3 size={18} />
            <span>Planche</span>
          </a>
        )}
        <button
          type="button"
          className="source"
          onClick={() => {
            pause();
            ref.current?.showModal();
            ref.current?.scrollTo(0, 0);
          }}
          aria-label="Sources et protocole"
        >
          <BookOpen size={18} />
          <span>Sources</span>
        </button>
      </div>
      <dialog ref={ref} aria-label="Sources et protocole">
        <button
          type="button"
          className="close"
          onClick={() => ref.current?.close()}
          aria-label="Fermer les sources"
        >
          <X size={20} />
        </button>
        <small>Étude de facture</small>
        <h2>Le GB1K sous sept angles</h2>
        <p>
          C est le témoin conservé dans la première campagne. D reprend le
          galbe, les pieds, la lyre, le clavier et la fonte à partir des vues du
          même instrument. Les touches C et D figent la rotation à la même
          caméra.
        </p>
        <p>
          L’enveloppe fermée fait 146 × 99 × 151 cm. Les vues GB1K reprennent la
          perspective estimée des clichés de Toyo Piano. La focale, la hauteur
          du couvercle et les cotes intérieures sont estimées. La lampe active
          la salle procédurale de D. C conserve son studio. Les images du
          vendeur restent sur son site. L’intérieur 304 donne un repère de
          matière et de disposition. Le plan de cordes suit la mécanique du
          laboratoire.
        </p>
        {import.meta.env.VITE_REVIEW === "1" && (
          <a
            target="_blank"
            rel="noreferrer"
            href="http://127.0.0.1:5611/?a=photoc&b=photod&vue=photoopen&part=50"
          >
            Timeline <span>Superposer C et D · vue ouverte</span>
            <ArrowUpRight size={16} />
          </a>
        )}
        {sources.map(([name, detail, url]) => (
          <a key={url} target="_blank" rel="noreferrer" href={url}>
            {name}
            <span>{detail}</span>
            <ArrowUpRight size={16} />
          </a>
        ))}
        <p>
          Les vues intérieures du studio et Dessus ouvert activent Atelier. Le
          couvercle, la béquille et le pupitre sont déposés sur les deux
          versions. Le diaphragme bascule entre projection orthographique et
          perspective.
        </p>
        <p>
          Glisser pour tourner, clic droit pour déplacer, molette pour zoomer. À
          deux doigts, déplacer ou pincer. R rétablit le cadrage. Les lettres C
          et D changent le rendu.
        </p>
      </dialog>
    </>
  );
}
class SceneBoundary extends Component<{
  children: ReactNode;
  fallback: ReactNode;
}> {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  render() {
    return this.state.failed ? this.props.fallback : this.props.children;
  }
}
function App() {
  const [v, setVersion] = useState<Version>(
    options.includes(params.version) ? params.version : "D",
  );
  const [open, setOpen] = useState(
    query.has("etat")
      ? query.get("etat") !== "ferme"
      : isPlate(params.view)
        ? plates[params.view].open
        : true,
  );
  const [view, setView] = useState<View>(
    Object.hasOwn(views, params.view) ? params.view : "ensemble",
  );
  const [lens, setLens] = useState(
    query.has("optique")
      ? query.get("optique") === "photo"
      : isPlate(params.view),
  );
  const [exposed, setExposed] = useState(
    query.get("etat") === "atelier" ||
      (!query.has("etat") &&
        (interior(params.view) || params.view === "dessus")),
  );
  const [light, setLight] = useState(query.get("lumiere"));
  const room = light ? light === "salle" : isPlate(view);
  const [lost, setLost] = useState(false);
  const [playing, setPlaying] = useState(false);
  const pause = () => setPlaying(false);
  const rig = useMemo<Rig>(() => ({}), []);
  const select = useMemo<Probe["select"]>(
    () => (view, open, v) => {
      if (!Object.hasOwn(views, view) || !options.includes(v))
        throw Error("Cadrage ou version inconnus");
      setView(view);
      setExposed(open && (interior(view) || view === "dessus"));
      setOpen(open);
      setVersion(v);
    },
    [],
  );
  function choose(next: View) {
    pause();
    if (view === next) rig.move?.("reset");
    setView(next);
    setLight(null);
    if (isPlate(next)) {
      setLens(true);
      setExposed(false);
      setOpen(plates[next].open);
      return;
    }
    const inside = interior(next);
    setExposed(inside || (next === "dessus" && open));
    if (inside) setOpen(true);
  }
  useEffect(() => {
    const url = new URL(location.href);
    url.searchParams.set("vue", view);
    url.searchParams.set("v", v);
    url.searchParams.set(
      "etat",
      exposed ? "atelier" : open ? "ouvert" : "ferme",
    );
    url.searchParams.set("optique", lens ? "photo" : "plan");
    if (view === params.view && turn && Number.isFinite(turn))
      url.searchParams.set("tour", String(turn));
    else url.searchParams.delete("tour");
    if (light) url.searchParams.set("lumiere", light);
    else url.searchParams.delete("lumiere");
    history.replaceState(null, "", url);
  }, [view, open, v, exposed, lens, light]);
  useEffect(() => {
    const keys: Record<string, Command> = {
      ArrowLeft: "left",
      ArrowRight: "right",
      ArrowUp: "up",
      ArrowDown: "down",
      "+": "in",
      "=": "in",
      "-": "out",
      r: "reset",
      R: "reset",
    };
    function key(e: KeyboardEvent) {
      if (
        e.ctrlKey ||
        e.altKey ||
        e.metaKey ||
        (e.target instanceof HTMLSelectElement && e.key.startsWith("Arrow")) ||
        document.querySelector("dialog[open]")
      )
        return;
      const version = e.key.toUpperCase() as Version;
      if (options.includes(version)) {
        setPlaying(false);
        setVersion(version);
      }
      if (keys[e.key]) {
        setPlaying(false);
        e.preventDefault();
        rig.move?.(keys[e.key]);
      }
    }
    addEventListener("keydown", key);
    return () => removeEventListener("keydown", key);
  }, [rig]);
  const fallback = (
    <p role="alert">
      Rendu WebGL indisponible.{" "}
      {import.meta.env.VITE_REVIEW === "1" && (
        <a href="/review/planche.html">Voir les vues sur la planche.</a>
      )}
      <button type="button" onClick={() => location.reload()}>
        Réessayer
      </button>
    </p>
  );
  const detail = !(["ensemble", "profil", "dessus"] as View[]).includes(view);
  return (
    <div
      className={captures ? "page capture" : detail ? "page detail" : "page"}
      data-version={v}
      data-view={view}
      data-open={open}
      data-exposed={exposed}
      data-match={isPlate(view)}
      data-room={v === "D" && room}
    >
      {!captures && (
        <header>
          <div>
            <small>
              Inside the Piano <i>/</i> Étude D
            </small>
            <h1>Piano à queue</h1>
          </div>
          <nav aria-label="Rendu">
            {options.map((id) => (
              <button
                type="button"
                key={id}
                aria-pressed={id === v}
                onClick={() => {
                  pause();
                  setVersion(id);
                }}
              >
                <b>{id}</b> {versions[id]}
              </button>
            ))}
          </nav>
          <select
            className="match"
            aria-label="Angles du GB1K et gros plans"
            value={isPlate(view) || isMacro(view) ? view : ""}
            onChange={(event) =>
              choose((event.currentTarget.value || "ensemble") as View)
            }
          >
            <option value="">Vues GB1K</option>
            <optgroup label="Photos · GB1K">
              {Object.entries(plates).map(([id, plate]) => (
                <option key={id} value={id}>
                  {id.slice(2)} · {plate.name}
                </option>
              ))}
            </optgroup>
            <optgroup label="Gros plans">
              {Object.entries(magnified).map(([id, m]) => (
                <option key={id} value={id}>
                  {m.name}
                </option>
              ))}
            </optgroup>
          </select>
          <Info pause={pause} view={view} />
        </header>
      )}
      <main>
        <div className="stage">
          {lost ? (
            fallback
          ) : (
            <SceneBoundary fallback={fallback}>
              <Canvas
                orthographic
                shadows="percentage"
                frameloop="demand"
                dpr={[1, 1.5]}
                style={{ touchAction: "none" }}
                camera={{ near: 0.012, far: 20, position: [3, 3, 4] }}
                gl={{
                  alpha: true,
                  antialias: true,
                  powerPreference: "low-power",
                }}
                fallback={fallback}
                onCreated={({ gl }) =>
                  gl.domElement.addEventListener(
                    "webglcontextlost",
                    () => setLost(true),
                    { once: true },
                  )
                }
                aria-label="Piano à queue en 3D"
              >
                {lens && (
                  <Lens
                    makeDefault
                    near={0.012}
                    far={20}
                    position={[3, 3, 4]}
                  />
                )}
                <Piano
                  v={v}
                  room={room}
                  covered={!open && isPlate(view)}
                  open={open}
                  exposed={exposed}
                />
                <Camera
                  view={view}
                  open={open}
                  rig={rig}
                  select={select}
                  playing={playing}
                  pause={pause}
                />
              </Canvas>
            </SceneBoundary>
          )}
        </div>
        {!captures && (
          <div className="tools">
            <button
              type="button"
              onClick={() => {
                pause();
                setVersion("D");
                setLight(room && v === "D" ? "studio" : "salle");
              }}
              aria-label="Salle de référence"
              title="Salle de référence · D"
              aria-pressed={room && v === "D"}
            >
              <LampDesk size={18} />
            </button>
            <button
              type="button"
              aria-label={
                playing ? "Arrêter la rotation" : "Rotation automatique"
              }
              title={playing ? "Arrêter la rotation" : "Rotation automatique"}
              aria-pressed={playing}
              onClick={() => setPlaying(!playing)}
            >
              {playing ? <Pause size={18} /> : <Play size={18} />}
            </button>
            {(
              [
                ["in", "Zoom avant", Plus],
                ["out", "Zoom arrière", Minus],
                ["left", "Rotation gauche", ChevronLeft],
                ["right", "Rotation droite", ChevronRight],
                ["reset", "Réinitialiser la vue", RotateCcw],
              ] as const
            ).map(([id, title, Icon]) => (
              <button
                type="button"
                key={id}
                title={title}
                aria-label={title}
                onClick={() => {
                  pause();
                  rig.move?.(id);
                }}
              >
                <Icon size={18} />
              </button>
            ))}
            <button
              type="button"
              onClick={() => {
                pause();
                setLens(!lens);
              }}
              aria-pressed={lens}
              title="Perspective photographique"
              aria-label="Perspective photographique"
            >
              <Aperture size={18} />
            </button>
          </div>
        )}
      </main>
      {!captures && (
        <footer>
          <nav aria-label="Cadrage">
            {labels.map((id) => (
              <button
                type="button"
                key={id}
                aria-pressed={view === id}
                onClick={() => choose(id)}
              >
                {views[id].name}
              </button>
            ))}
          </nav>
          <div className="presentation">
            <button
              type="button"
              aria-label="Déposer le couvercle et le pupitre"
              title="Déposer le couvercle et le pupitre"
              aria-pressed={exposed}
              onClick={() => {
                pause();
                setOpen(true);
                if (exposed && interior(view)) setView("ensemble");
                setExposed(!exposed);
              }}
            >
              <Layers size={17} />
              <span>Atelier</span>
            </button>
            <button
              type="button"
              className="lid"
              onClick={() => {
                pause();
                setOpen(!open);
                setExposed(false);
                if (open && interior(view)) setView("ensemble");
              }}
            >
              {open ? <ChevronDown size={16} /> : <ChevronUp size={16} />}
              {open ? "Fermer" : "Ouvrir"} le couvercle
            </button>
          </div>
        </footer>
      )}
    </div>
  );
}
const root = document.getElementById("root");
if (root) createRoot(root).render(<App />);
