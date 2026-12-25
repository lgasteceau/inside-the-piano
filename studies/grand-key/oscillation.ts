import { phases } from "./motion";

export function oscillation(p: number, seconds: number) {
  if (p <= phases.strike || p >= phases.damped || seconds >= 4) return 0;
  const contact = Math.min(1, (p - phases.strike) / 0.032);
  // Pedagogic envelope; this is deliberately not a 261.63 Hz signal at
  // screen refresh. The audio itself is always the V1 C4 sample.
  return (
    Math.min(contact, (phases.damped - p) / 0.11, 1) *
    Math.exp(-seconds * 0.89) *
    2.1
  );
}
