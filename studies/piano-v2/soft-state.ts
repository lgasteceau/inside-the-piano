// URL and keyboard state only. The contact geometry belongs to the lazy lesson.
export const examples = [
  { id: "A0", name: "La0", midi: 21 },
  { id: "C3", name: "Do3", midi: 48 },
  { id: "C4", name: "Do4", midi: 60 },
  { id: "A5", name: "La5", midi: 81 },
] as const;
export const instants = {
  repos: "Repos",
  frappe: "Frappe",
  rebond: "Rebond",
};
export type SoftPose = {
  key: (typeof examples)[number]["id"];
  down: boolean;
  instant: keyof typeof instants;
};

export const softFields = ["cote", "touche", "decalage", "instant"];
export function softFrom(q: URLSearchParams): SoftPose {
  const instant = q.get("instant");
  return {
    key: examples.find((item) => item.id === q.get("touche"))?.id ?? "C4",
    down: q.get("decalage") !== "0",
    instant: instant === "repos" || instant === "rebond" ? instant : "frappe",
  };
}
export function writeSoft(q: URLSearchParams, pose: SoftPose) {
  q.set("cote", "gauche");
  q.set("touche", pose.key);
  q.set("decalage", pose.down ? "1" : "0");
  q.set("instant", pose.instant);
}
