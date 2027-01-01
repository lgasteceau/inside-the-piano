// The reference detector runs before voice gain at the output sample rate.
// Inspect only the start of the already decoded channels. Never edit PCM.
export const threshold = 0.001;
export const maxLead = 0.025;
const cache = new WeakMap();
export function onset(buffer, rate) {
  let byRate = cache.get(buffer);
  if (!byRate) cache.set(buffer, (byRate = new Map()));
  rate = Math.fround(rate);
  if (byRate.has(rate)) return byRate.get(rate);
  const channels = Array.from({ length: buffer.numberOfChannels }, (_, i) =>
    buffer.getChannelData(i),
  );
  for (let i = 0; i < buffer.sampleRate * maxLead; i++) {
    const x = i * rate,
      left = Math.floor(x),
      fraction = x - left;
    if (left >= buffer.length) break;
    for (const channel of channels) {
      const a = channel[left],
        b = channel[left + 1] ?? a;
      if (Math.abs(a + (b - a) * fraction) >= threshold) {
        const seconds = i / buffer.sampleRate;
        byRate.set(rate, seconds);
        return seconds;
      }
    }
  }
  throw Error("Attaque non détectée");
}

// Keep the hammer deadline unchanged. A reconstructed voice continues from
// the position it would have reached if it had started before that deadline.
export function placement(target, ageMs, lead, rate, hz) {
  if (ageMs > 0) return { when: target, offset: (ageMs / 1000 + lead) * rate };
  return { when: Math.round((target - lead) * hz) / hz, offset: 0 };
}
