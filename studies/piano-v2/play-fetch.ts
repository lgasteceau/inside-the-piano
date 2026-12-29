// One instance per Jouer frame. Abort transfers as well as invalidating the
// bank's queued decodes. An already started native decode cannot be aborted.
const transfers = new Set<AbortController>();

export function cancelTransfers() {
  for (const transfer of transfers) transfer.abort();
  transfers.clear();
}

export async function decode(ctx: AudioContext, root: number) {
  const request = new AbortController();
  transfers.add(request);
  const timeout = window.setTimeout(() => request.abort(), 15000);
  try {
    const result = await fetch(`./jouer/${root}.m4a`, {
      signal: request.signal,
    });
    if (!result.ok) throw Error("Prise absente");
    return await ctx.decodeAudioData(await result.arrayBuffer());
  } finally {
    window.clearTimeout(timeout);
    transfers.delete(request);
  }
}
