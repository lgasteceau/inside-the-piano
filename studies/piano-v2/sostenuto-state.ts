import { noteHasDamper, noteName } from "../../src/types/piano";

// The first three keys have dampers. C7 belongs to the free treble.
export const sampleKeys = [60, 64, 67, 96] as const;
export type SampleKey = (typeof sampleKeys)[number];
export type SostenutoPose = {
  fingers: readonly SampleKey[];
  // Null = foot up. An empty set = foot down before any damper rose.
  caught: readonly SampleKey[] | null;
  // Feedback only. These dampers have fallen back since this foot press.
  returned: readonly SampleKey[];
};
export type SostenutoAction = SampleKey | "pedal" | "release" | "reset";

const rest: SostenutoPose = { fingers: [], caught: null, returned: [] };

function withFingers(pose: SostenutoPose, fingers: readonly SampleKey[]) {
  const { caught } = pose;
  return {
    fingers,
    caught,
    returned:
      caught === null
        ? []
        : sampleKeys.filter(
            (k) =>
              noteHasDamper(k) &&
              !caught.includes(k) &&
              !fingers.includes(k) &&
              (pose.fingers.includes(k) || pose.returned.includes(k)),
          ),
  };
}

export function changePose(
  pose: SostenutoPose,
  action: SostenutoAction,
): SostenutoPose {
  const { fingers, caught } = pose;
  switch (action) {
    case "reset":
      return rest;
    case "release":
      return withFingers(pose, []);
    case "pedal":
      return {
        fingers,
        caught: caught === null ? fingers.filter(noteHasDamper) : null,
        returned: [],
      };
    default:
      return withFingers(
        pose,
        sampleKeys.filter(
          (note) => fingers.includes(note) !== (note === action),
        ),
      );
  }
}

// Compare two separate trials with the same fingers and foot timing.
// The other pedal is always up. Free strings are never counted as raised.
export function damperAt(pose: SostenutoPose, key: SampleKey, forte = false) {
  if (!noteHasDamper(key)) return "absent";
  if (pose.caught !== null && (forte || pose.caught.includes(key)))
    return forte ? "collective" : "caught";
  return pose.fingers.includes(key) ? "finger" : "rest";
}

export const sostenutoFields = ["touches", "centre", "retenues", "revenus"];
export function sostenutoFrom(q: URLSearchParams): SostenutoPose {
  if (q.get("cote") !== "centre" || q.get("parcours") !== "pedale") return rest;
  function read(name: string) {
    const ids = q.get(name)?.split(",");
    return sampleKeys.filter((key) => ids?.includes(noteName(key, "en")));
  }
  return withFingers(
    {
      fingers: [],
      caught:
        q.get("centre") === "1" ? read("retenues").filter(noteHasDamper) : null,
      returned: read("revenus"),
    },
    read("touches"),
  );
}
export function writeSostenuto(q: URLSearchParams, pose: SostenutoPose) {
  const list = (keys: readonly SampleKey[]) =>
    keys.map((k) => noteName(k, "en")).join(",");
  q.set("cote", "centre");
  if (pose.fingers.length) q.set("touches", list(pose.fingers));
  if (pose.caught !== null) {
    q.set("centre", "1");
    if (pose.caught.length) q.set("retenues", list(pose.caught));
    if (pose.returned.length) q.set("revenus", list(pose.returned));
  }
}
