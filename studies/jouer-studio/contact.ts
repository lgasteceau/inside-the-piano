import { keys, type Piano } from "../jouer/piano";

// Sample the same time for every note. At 30 Hz a whole 28 ms contact
// may fit between two frames. Show that peak once, without rescheduling
// the rebound, extending a voice or replaying a stale impact after a stall.
export function sampleFrame(
  piano: Piano,
  t: number,
  previous: number,
  reduced: boolean,
) {
  return keys.map(({ midi }) => {
    const impact = piano.hits.get(midi);
    if (
      !reduced &&
      impact !== undefined &&
      impact > previous &&
      t - impact >= 28 &&
      t - impact < 60
    ) {
      return piano.pose(midi, impact);
    }
    return piano.pose(midi, t, reduced);
  });
}
