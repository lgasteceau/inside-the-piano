// Geometry in drawing units only. The three paths share one bearing with
// the bridge, whose foot travels with the central patch of the spruce.
// A single bending shape makes the contact legible. No modal data here.
export function sectionAt(turn: number | null) {
  const phase = turn === null ? 0 : turn * 2 * Math.PI;
  const bend = turn === null ? 0 : Math.cos(phase);
  const lift = 9 * bend;
  // Tangents to the central plateau are horizontal at each end.
  const forward = `M40 218C155 218 188 ${218 + lift} 266 ${218 + lift}H398C476 ${218 + lift} 504 218 616 218`;
  const edge = (depth: number, y: number) =>
    `L${616 + depth} ${218 + y}c-112 0 -140 ${lift} -218 ${lift}h-132c-78 0 -111 ${-lift} -226 ${-lift}Z`;
  const bearing = 126 + lift;
  const wire = `M28 142Q156 ${134 + 53 * bend} 284 ${bearing}H368L642 156`;
  // Horizontal slices of the air oscillate about fixed positions. The
  // same phase reaches successive slices later. Neither SPL nor distance
  // nor propagation time can be inferred from this section.
  const air = Array.from({ length: 10 }, (_, i) => {
    const rest = 250 + i * 11;
    const offset =
      turn === null
        ? 0
        : (9 - i * 0.35) * Math.cos(phase - (i * 2 * Math.PI) / 10);
    return { rest, y: rest + offset };
  });
  return {
    lift,
    bearing,
    face: forward + edge(0, 20),
    top: forward + edge(76, -49),
    wire,
    midWire: (142 + 2 * (134 + 53 * bend) + bearing) / 4,
    air,
  };
}

// The text accompanying figs. 5 and 6 reports differences, not absolute
// levels or individual microphone samples. Do not interpolate a map here.
export const survey = {
  micros: {
    question: "Que capte chaque micro ?",
    comparison: "Même nuance · deux positions voisines",
    rows: [
      "Les écarts entre micros se répartissent de façon similaire aux trois nuances.",
      "Avec une frappe très douce, les petits écarts entre micros (0 à 1 dB) sont plus fréquents.",
    ],
    source: "6a et 6d",
  },
  frappes: {
    question: "Que change l’attaque ?",
    comparison: "Même position · du très doux au très fort",
    rows: [
      "Le niveau relatif varie peu à la plupart des emplacements.",
      "À certains endroits, l’écart de niveau relatif atteint 16 dB.",
    ],
    source: "5a et 5d",
  },
} as const;
