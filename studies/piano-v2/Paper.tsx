import { useId, useSyncExternalStore } from "react";
import {
  balance,
  capstan,
  centre,
  checkPoint,
  course,
  keyTail,
  tangent,
  turn,
  underlever,
  wippen,
  type ZY,
} from "../grand-key/motion";
import { lesson, stepIndex } from "./course";
import { button, damperStop, oscillation } from "./regulation";
import type { Visit } from "./visit";

const ox = 788,
  oy = 952;
const angle = (a: number) => (a * 180) / Math.PI;
const rotate = (axis: ZY, a: number) =>
  `rotate(${angle(a)} ${axis[0]} ${axis[1]})`;
const accent = "#95332e",
  dark = "#352d25",
  wood = "#ecdbc1",
  brass = "#b89051";
const fixed = (xy: ZY, r = 2.7) => (
  <g transform={`translate(${xy})`}>
    <circle r={r} fill={brass} />
    <circle r={r * 0.37} fill={dark} stroke="none" />
  </g>
);
function Face({
  to: [z, y],
  x,
  yy,
  align = "start",
  name,
  on = false,
}: {
  to: ZY;
  x: number;
  yy: number;
  align?: "start" | "end";
  name: string;
  on?: boolean;
}) {
  const line = x + (align === "start" ? -7 : 7),
    color = on ? accent : dark;
  return (
    <g className="engraved" fill={color}>
      <text x={x} y={yy} textAnchor={align} fontWeight={on ? 720 : 530}>
        {name}
      </text>
      <path
        d={`M${line} ${yy - 4} h${align === "start" ? -13 : 13} L${ox - z} ${oy - y}`}
        fill="none"
        stroke={color}
        strokeWidth={on ? 1.6 : 0.97}
      />
      <circle
        cx={ox - z}
        cy={oy - y}
        r={on ? 3.3 : 2.55}
        stroke="#fff9ed"
        strokeWidth=".8"
      />
    </g>
  );
}
export function Paper({ v, small = false }: { v: Visit; small?: boolean }) {
  const clock = v.clock;
  useSyncExternalStore(clock.subscribe, clock.snapshot);
  const p = clock.pose,
    i = stepIndex(p.phase),
    active = v.spot.part,
    lifting = i === 1 && active === "damper";
  const stroke = (id: string) => (active === id ? accent : dark);
  const hatch = useId(),
    grain = useId();
  // The section follows the centre string's two modes, projected from the
  // same bearing as the 3D wire. One line represents the three unisons.
  const amplitude = oscillation(clock.wirePhase, clock.seconds);
  const theta = 2 * Math.PI * 5.2 * clock.seconds;
  const cord = (z: number) => {
    const t =
      (z - course.voices[1].pins[0].z) / (347 - course.voices[1].pins[0].z);
    return (
      course.level +
      amplitude *
        (Math.sin(theta) * Math.sin(Math.PI * t) +
          0.21 * Math.sin(theta * 2.013) * Math.sin(2 * Math.PI * t))
    );
  };
  const stringPath = Array.from({ length: 18 }, (_, j) => {
    const z = 347 - 10 * j;
    return `${(j ? "L" : "M") + z} ${cord(z)}`;
  }).join("");
  const jackMiddle: ZY = [
    (p.tip[0] + p.jack[0]) * 0.5,
    (p.tip[1] + p.jack[1]) * 0.5,
  ];
  const fork = turn(
    [p.repetition[0] + 28, p.repetition[1]],
    p.repetition,
    p.forkAngle,
  );
  const tail = turn(keyTail, balance, p.key);
  const low = turn(tail, underlever, -p.under);
  const hit = turn([312, 870], centre, p.hammer);
  const ring: ZY[] = [
    turn([672, 742], balance, p.key),
    turn(capstan, balance, p.key),
    p.tip,
    p.strike,
    p.checking,
    [281, 894 + p.lifter],
    fork,
    [281, 888],
  ];
  const [z, y] = ring[lifting ? 5 : i];
  const point = { x: ox - z, y: oy - y };
  const note = small
    ? "Coupe synchronisée du Do4"
    : "Coupe de la mécanique du Do4";
  return (
    <svg
      className="engraving"
      data-phase={lesson[i].id}
      data-angle={p.hammer}
      data-gap={p.gap}
      data-roller={p.clearance}
      data-lift={p.lifter}
      data-seat={Math.max(0, damperStop - low[1])}
      data-mini={small}
      viewBox={small ? "28 24 592 260" : "0 0 640 332"}
      role="img"
      aria-label={`${note} · ${v.spot.title}`}
    >
      <title>{note}</title>
      <defs>
        <pattern
          id={hatch}
          width="6"
          height="6"
          patternUnits="userSpaceOnUse"
          patternTransform="rotate(42)"
        >
          <path d="M1 0V6" stroke="#ad9374" strokeWidth=".75" />
        </pattern>
        <pattern id={grain} width="61" height="6" patternUnits="userSpaceOnUse">
          <rect width="61" height="6" fill={wood} />
          <path
            d="M2 2L38 2.4M24 5L60 4.2"
            stroke="#b37c46"
            strokeWidth=".48"
            opacity=".6"
          />
        </pattern>
      </defs>
      <g
        transform={`translate(${ox} ${oy}) scale(-1 -1)`}
        stroke={dark}
        strokeWidth={small ? 1.86 : 1.04}
        strokeLinejoin="round"
        strokeLinecap="round"
        fill={`url(#${grain})`}
      >
        <path
          d="M201 684H744V694H201ZM205 694V736H222V694ZM459 793V811H448V793Z"
          fill={`url(#${hatch})`}
        />
        <path
          d="M674 694h54v8h-54ZM487 694h30v17h-30ZM243 694h44v16h-44Z"
          fill="#94643b"
        />
        <path
          d="M671 702h57v3h-57ZM491 711h22v4h-22ZM250 710h35v3h-35Z"
          fill={accent}
        />
        <g transform={rotate(balance, p.key)} stroke={stroke("key")}>
          <path
            d="M260 716L495 715H720V737H488L410 732H260Z"
            strokeWidth={active === "key" ? 1.8 : 1.03}
          />
          <path d="M584 737V742H738V721H733V737Z" fill="#fffbef" />
          <path d="M581 739H725" stroke="#c6a785" strokeWidth=".68" />
          <path d="M287 732H308V737H287Z" fill={accent} />
          <path d={`M${capstan[0]} 731V745`} stroke="#8c5a27" strokeWidth="4" />
          <circle cx={capstan[0]} cy={capstan[1]} r="3" fill={brass} />
          <path
            d={`M338 731L${checkPoint[0] + 7} ${checkPoint[1] - 7}`}
            stroke="#664829"
            strokeWidth="2"
          />
          <g transform={`translate(${checkPoint}) rotate(19)`}>
            <rect x="-7" y="-15" width="17" height="12" rx="1" />
            <path d="M-7 -4H10V-2.7H-7Z" fill={accent} />
          </g>
        </g>
        {fixed(balance, 3.8)}
        <g stroke={stroke("lever")} transform={rotate(wippen, p.wippen)}>
          <path d="M347 754L357 754L373 757L384 755L392 750H409L413 754L426 750L428 756L410 762L384 761L350 762H347Z" />
          <path d="M391 750H411V748H391Z" fill="#a76b50" />
          <path d="M379 760V771H383V760" />
          {fixed(wippen)}
        </g>
        <path
          d={`M${p.repetition[0] - 17} ${p.repetition[1]} L${p.repetition[0] + 64} ${p.repetition[1]}`}
          transform={rotate(p.repetition, p.forkAngle)}
          stroke={active === "fork" ? accent : "#a87749"}
          strokeWidth="4.25"
        />
        {fixed(p.repetition)}
        <g stroke={stroke("jack")} fill={active === "jack" ? accent : brass}>
          <path
            d={`M${p.tip} L${p.jack} L${p.heel}`}
            strokeWidth="4.1"
            fill="none"
          />
          <circle cx={p.tip[0]} cy={p.tip[1]} r="1.6" />
          {fixed(p.jack, 2.4)}
        </g>
        <path
          d={`M${button[0]} ${button[1] + 8}v-6h-3v-1h6v1h-3`}
          fill={dark}
        />
        <g stroke={stroke("hammer")} transform={rotate(centre, p.hammer)}>
          <path
            d="M448 798L304 845L304 851L448 805Z"
            strokeWidth={active === "hammer" ? 1.72 : 1.08}
          />
          <path
            d={`M304.6 838C300 850 297 864 297 872C297 884 304 ${tangent} 312 ${tangent}C320 ${tangent} 327 884 327 872C327 864 324 850 319.4 838Z`}
            fill="#fffdf3"
          />
          <path
            d="M308 838Q303 857 303.7 872C303.7 883 320.3 883 320.3 872Q321 857 316 838Z"
            fill={accent}
          />
          <path d="M309.4 810L305.8 870C305.8 880 318.2 880 318.2 870L314.6 810Q312 805 309.4 810Z" />
          {fixed(centre, 3.7)}
        </g>
        <path d={`M${p.roller} l.8 11`} stroke="#95653f" strokeWidth="5.6" />
        {fixed(p.roller, 5.6)}
        <g transform={rotate(underlever, p.under)} stroke={stroke("damper")}>
          <path
            d="M203 736L215 735.6L267 742.28L306 742.55V749H267L219 745.25L203 747Z"
            fill={wood}
          />
          <path
            d={`M293.5 742.6V${damperStop}h13v${742.6 - damperStop}Z`}
            strokeWidth=".38"
            fill="#ad8860"
          />
        </g>
        {fixed(underlever)}
        <g transform={`translate(0 ${p.lifter})`} stroke={stroke("damper")}>
          <path
            d={`M${p.rod[0]} ${p.rod[1] - p.lifter} L281 903`}
            fill="none"
            strokeWidth="1.55"
          />
          <path
            d={`M264 901H298L294 ${course.level + course.r}H268Z`}
            fill={accent}
          />
          <rect
            x="260"
            y="900"
            width="42"
            height="9.5"
            rx="1.7"
            fill="#392f26"
          />
        </g>
        <path
          className="do4-wire"
          d={stringPath}
          stroke={i === 3 || i === 5 ? accent : "#483d32"}
          strokeWidth="1.16"
          fill="none"
        />
        <path d="M346 888L350 895L354 888Z" fill={brass} />
      </g>
      {i > 0 && (i !== 7 || clock.p < 1) && (
        <circle
          cx={point.x}
          cy={point.y}
          r={i === 4 ? 15 : 19}
          fill="none"
          stroke={accent}
          strokeDasharray="3 3"
          strokeWidth={small ? 1.75 : 1.1}
        />
      )}
      {!small && (
        <>
          <Face
            to={turn([625, 728], balance, p.key)}
            x={126}
            yy={301}
            align="end"
            name="Touche"
            on={!i}
          />
          <Face
            to={turn([376, 758], wippen, p.wippen)}
            x={399}
            yy={306}
            name="Chevalet de mécanique"
            on={i === 1 && !lifting}
          />
          <Face
            to={[224, cord(224)]}
            x={610}
            yy={35}
            align="end"
            name="Cordes"
            on={i === 3}
          />
          <Face
            to={hit}
            x={350}
            yy={45}
            align="end"
            name="Marteau"
            on={i === 3 || i === 4}
          />
          <Face
            to={i === 4 ? p.checking : i === 6 ? fork : jackMiddle}
            x={294}
            yy={i === 4 ? 169 : 163}
            align="end"
            name={
              i === 4
                ? "Attrape"
                : i === 6
                  ? "Levier de répétition"
                  : "Bâton d’échappement"
            }
            on={i === 2 || i === 4 || i === 6}
          />
          <Face
            to={[283, 905 + p.lifter]}
            x={540}
            yy={121}
            name="Étouffoir"
            on={i >= 5 || lifting}
          />
          {i === 6 && (
            <g fill={accent} className="engraved">
              <text x="18" y="100" fontWeight="640">
                Relever
              </text>
              <path d="M51 186v-64" stroke={accent} strokeWidth="2" />
              <path d="M46 123h10l-5 -11Z" />
            </g>
          )}
          {i < 4 && (
            <g fill={accent} className="engraved">
              <text x="22" y="100" fontWeight="640">
                Appuyer
              </text>
              <path d="M51 112v72" stroke={accent} strokeWidth="2" />
              <path d="M46 183h10l-5 11Z" />
            </g>
          )}
        </>
      )}
    </svg>
  );
}
