import { compile, note } from "./score.mjs";

// Bridge for the review grid described by V2.15.4-A. No CSV or file access.
// The grid is technical. Interpretation tracks use editorial positions.
export function fromGrid({
  label,
  measures,
  beats,
  ppq,
  pickupTicks,
  grille,
  decisions,
  tempo,
  nuances,
  pedales,
  attentes,
  liaisons,
}) {
  if (
    ![ppq, beats, measures, pickupTicks].every(Number.isSafeInteger) ||
    ppq < 1 ||
    beats < 1 ||
    measures < 2 ||
    pickupTicks <= 0 ||
    pickupTicks >= ppq * beats
  )
    throw Error("Grille technique incomplète");
  const shift = beats * ppq - pickupTicks;
  const keys = new Map();
  function duration(n) {
    if (!Number.isSafeInteger(n) || n < 0) throw Error("Division invalide");
    return n + "/" + ppq;
  }
  const lecture = grille.map(
    ({ id, measure, position, writtenTicks, midi, origine }) => {
      if (!Number.isInteger(midi) || midi < 21 || midi > 108)
        throw Error("Hauteur invalide");
      if (
        !Number.isSafeInteger(measure) ||
        measure < 1 ||
        measure > measures ||
        !Number.isSafeInteger(position) ||
        !origine
      )
        throw Error("Ligne technique invalide");
      const decision = decisions?.[id];
      if (!decision || !decision.portee || decision.duration == null)
        throw Error("Articulation ou portée à préciser pour " + id);
      const notes = note(midi);
      keys.set(id, id + "/0/" + notes);
      return {
        id,
        mesure: measure - 1,
        position: duration(position - (measure === 1 ? shift : 0)),
        duree: duration(writtenTicks),
        articulation: duration(decision.duration),
        gain: decision.gain,
        portee: decision.portee,
        source: origine,
        occurrences: 1,
        notes,
      };
    },
  );
  return compile({
    label,
    mesures: measures - 1,
    levee: duration(pickupTicks),
    largeur: beats,
    tempo,
    nuances,
    pedales,
    attentes,
    lecture,
    liaisons: liaisons.map(({ de, vers }) => ({
      de: keys.get(de),
      vers: keys.get(vers),
    })),
  });
}
