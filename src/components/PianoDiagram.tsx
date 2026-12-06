"use client";

import type { ReactNode } from "react";
import { usePianoStore } from "../store/usePianoStore";
import { computeActionState, phaseDuringRepeat } from "../lib/mechanics/kinematics";
import { stringCount, type CameraPreset, type InstrumentType, type PartId } from "../types/piano";
import { partForInstrument, partVisible } from "./piano-view";

import { useTranslations } from "./LocalePreference";

function DiagramPart({ id, visible, selected, highlighted, children }: {
  id: PartId; visible: boolean; selected: boolean; highlighted: boolean; children: ReactNode;
}) {
  const t = useTranslations();
  if (!visible) return null;
  const select = () => usePianoStore.getState().selectPart(id);
  return (
    <g className="diagram-part" data-highlighted={highlighted}
      onPointerUp={(event) => {
        if (event.button === 0) select();
      }}
      onPointerEnter={() => usePianoStore.getState().hoverPart(id)}
      onPointerLeave={() => usePianoStore.getState().hoverPart(null)}
    >
      <foreignObject width="1" height="1" pointerEvents="none">
        <button type="button" className="sr-only" aria-label={t.parts[id].name} aria-pressed={selected} onClick={select} />
      </foreignObject>
      {children}
    </g>
  );
}

export function PianoDiagram({ instrument, preset, zoom, turn = 0, tilt = 1, pan = [0, 0] }: {
  instrument: InstrumentType; preset: CameraPreset; zoom: number; turn?: number; tilt?: number; pan?: [number, number];
}) {
  const t = useTranslations();
  const phase = usePianoStore((state) => state.phase);
  const repeatFrom = usePianoStore((state) => state.repeatFrom);
  const pedals = usePianoStore((state) => state.pedals);
  const chapter = usePianoStore((state) => state.chapter);
  const note = usePianoStore((state) => state.note);
  const selected = usePianoStore((state) => state.selectedPartId);
  const hovered = usePianoStore((state) => state.hoveredPartId);
  const cutaway = usePianoStore((state) => state.cutawayMode);
  const amplified = usePianoStore((state) => state.preferences.amplified);
  const pose = computeActionState(phaseDuringRepeat(phase, repeatFrom, instrument), instrument, pedals, chapter, amplified);
  const grand = instrument === "grand";
  const top = preset === "top";
  const degrees = 180 / Math.PI;
  const strings = Array.from({ length: stringCount(note) }, (_, index) => index);
  const rotation = (radians: number, x: number, y: number) => `rotate(${radians * degrees} ${x} ${y})`;
  const part = (id: PartId, children: ReactNode) => (
    <DiagramPart id={id} visible={partVisible({ chapter, note }, id, instrument)}
      selected={partForInstrument(selected, instrument) === id}
      highlighted={partForInstrument(selected, instrument) === id || partForInstrument(hovered, instrument) === id}>
      {children}
    </DiagramPart>
  );
  return (
    <svg className="piano-diagram" viewBox="0 0 360 270" aria-label={`${t.interactiveDiagram} · ${t.instruments[instrument]}`}>
      <g transform={`translate(${180 + pan[0]} ${140 + pan[1]}) scale(${zoom} ${zoom * tilt}) rotate(${turn}) translate(-180 -140)`}
        fill="none" stroke="#48392e" strokeWidth="1.5" strokeLinejoin="round" strokeLinecap="round">
        {top ? (
          <>
            <path d="M75 186V109H285V186M73 198H287" stroke="#ad9377" strokeDasharray="4 5" />
            {part("soundboard", <rect x="91" y="52" width="178" height="128" fill="#e5c992" />)}
            {part("bridge", <path d="M92 106L268 99" stroke="#a77a4f" strokeWidth="8" />)}
            {part("strings", <g stroke={note < 54 ? "#ac6947" : "#7c848a"} strokeWidth={note < 54 ? 3 : 2}>
              {strings.map((index) => <path key={index} d={grand ? `M${174 + index * 6} 58V176` : `M${174 + index * 6} 99v3`} />)}
            </g>)}
            <g transform={`translate(${pose.unaCordaShift * 43} 0)`}>
              {part("hammer", <rect x="160" y={120 - pose.hammerAngle * 22} width="39" height="18" rx="8" fill="#f3e8d8" />)}
              {part("damper", <rect x="167" y={82 - pose.damperLift * 45} width="26" height="8" fill="#f3e8d8" />)}
              {part("action", <rect x="164" y="148" width="33" height="17" rx="4" fill="#cda675" />)}
              {part("jack", <path d={`M179 143l${pose.jackAngle * 20} -14`} strokeWidth="5" stroke="#a77a4f" />)}
              {part("repetition-lever", <path d="M165 136h30" strokeWidth="5" stroke="#9b3d42" />)}
              {part("bridle-strap", <path d="M163 145l-12 -14" strokeWidth="5" stroke="#9b3d42" />)}
              {part("return-spring", <path d="M193 145l4 -4l-3 -4l4 -4l-3 -4" stroke="#b58a46" />)}
              {part("key", <g transform={`translate(0 ${pose.keyDepth * 6})`}>
                <rect x="151" y="170" width="55" height="59" rx="3" fill="#fffdf9" />
                <path d="M169 171v56m18-56v56" />
              </g>)}
            </g>
          </>
        ) : (
          <>
            <path d={grand ? "M42 220H319M111 191V217M274 144V220" : "M43 220H311M113 192V217M295 50V217"}
              stroke="#b7a488" strokeDasharray="5 6" />
            {part("soundboard", grand
              ? <path d="M146 133L303 129V141H148Z" fill="#e5c992" />
              : <rect x="289" y="50" width="12" height="157" fill="#e5c992" />)}
            {part("bridge", grand
              ? <rect x="261" y="114" width="12" height="17" fill="#a77a4f" />
              : <rect x="270" y="167" width="19" height="10" fill="#a77a4f" />)}
            {part("strings", <g stroke={note < 54 ? "#ac6947" : "#7c848a"} strokeWidth={note < 54 ? 3 : 2}>
              {strings.map((index) => grand
                ? <path key={index} d={`M144 ${111 + index * 4}H308`} />
                : <path key={index} d={`M${267 + index * 4} 53V207`} />)}
            </g>)}
            {part("key", <g transform={rotation(-pose.keyAngle, 115, 191)}>
              <path d="M45 183H187V195H45Z" fill="#fffdf9" />
              <path d="M104 183H187V195H104Z" fill="#cda675" /><circle cx="115" cy="191" r="3" fill="#b58a46" />
            </g>)}
            {part("action", <g transform={`translate(0 ${-pose.actionLift * 50}) ${rotation(-pose.actionAngle, 160, 174)}`}>
              <path d="M147 171L213 166L217 179L146 182Z" fill="#cda675" /><circle cx="159" cy="175" r="3" fill="#b58a46" />
            </g>)}
            {part("jack", <path transform={rotation(pose.jackAngle, 186, 168)}
              d="M180 169L184 143L191 144L188 163L203 166L202 172Z" fill="#a77a4f" />)}
            {part("hammer", grand ? (
              <g transform={rotation(-0.01 - pose.hammerAngle - pose.hammerRestOffset, 167, 162)}>
                <circle cx="167" cy="162" r="8" fill="#b58a46" />
                <path d="M168 159H224V165H168Z" fill="#cda675" />
                <path d="M218 165Q216 156 224 155L237 155Q244 156 241 166Z" fill="#cda675" />
                <path d="M217 158Q215 155 218 151H242Q245 155 242 158Z" fill="#9b3d42" />
                <path d="M217 153Q215 145 224 138Q230 132 236 138Q245 144 243 153Z" fill="#f3e8d8" />
              </g>
            ) : (
              <g transform={rotation(pose.hammerAngle + pose.hammerRestOffset + pose.softHammerOffset, 217, 152)}>
                <circle cx="217" cy="152" r="8" fill="#b58a46" />
                <path d="M214 152L218 83L224 83L220 152Z" fill="#cda675" />
                <ellipse cx="222" cy="83" rx="10" ry="15" fill="#9b3d42" />
                <ellipse cx="228" cy="82" rx="11" ry="15" fill="#f3e8d8" />
              </g>
            ))}
            {part("damper", grand ? (
              <g transform={`translate(0 ${-pose.damperLift * 55})`}><path d="M240 110V70" stroke="#7c848a" strokeWidth="2" /><rect x="228" y="101" width="26" height="10" rx="2" fill="#f3e8d8" /></g>
            ) : (
              <g transform={`translate(${-pose.damperLift * 59} 0)`}><path d="M259 133L241 158" stroke="#7c848a" strokeWidth="2" /><rect x="254" y="121" width="13" height="19" rx="2" fill="#f3e8d8" /></g>
            ))}
            {part("repetition-lever", <path transform={rotation(-pose.repetitionAngle, 165, 154)}
              d="M165 151L210 146L213 152L165 158Z" fill="#9b3d42" />)}
            {part("bridle-strap", <path d={`M205 170Q196 ${149 + pose.bridleTravel * 40} 214 134`} stroke="#9b3d42" strokeWidth="5" />)}
            {part("return-spring", <path d="M219 154l4 4l-5 4l4 4l-5 4l4 4l-5 4" stroke="#b58a46" strokeWidth="2.5" />)}
          </>
        )}
        {!cutaway && <path d={top ? "M76 45H284V185H76Z" : grand ? "M135 86H315V103H135Z" : "M197 52H296V211H197Z"}
          fill="#4b3329" opacity=".14" pointerEvents="none" />}
      </g>
    </svg>
  );
}
