// One detector per strike. Pass the samples on to the muted test bus.
class Meter extends AudioWorkletProcessor {
  process([channels], [out]) {
    if (!channels.length) return false;
    let first = Infinity;
    for (const [index, channel] of channels.entries()) {
      out[index]?.set(channel);
      if (!this.sent) {
        const i = channel.findIndex((x) => Math.abs(x) >= 0.001);
        if (i >= 0) first = Math.min(first, i);
      }
    }
    if (Number.isFinite(first)) {
      this.sent = true;
      this.port.postMessage((currentFrame + first) / sampleRate);
    }
    return true;
  }
}
registerProcessor("meter", Meter);
