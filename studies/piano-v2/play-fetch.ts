export async function decode(ctx: AudioContext, root: number) {
  const result = await fetch(`./jouer/${root}.m4a`, {
    signal: AbortSignal.timeout(15000),
  });
  if (!result.ok) throw Error("Prise absente");
  return ctx.decodeAudioData(await result.arrayBuffer());
}
