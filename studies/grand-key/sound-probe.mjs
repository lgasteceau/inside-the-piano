// Instrument only the disposable headless page. Tap the page's final mix,
// never the operating system, microphone, or another application.
export function meters(continuous = false) {
  const study = { events: [], samples: [], faults: [], contexts: [], id: 0 };
  window.mix = study;
  const connect = AudioNode.prototype.connect;
  const start = AudioBufferSourceNode.prototype.start;
  const stop = AudioBufferSourceNode.prototype.stop;
  const paths = new Map();
  const when = () => performance.now();
  const stamp = (ctx) =>
    ctx
      ? { time: ctx.currentTime, output: ctx.getOutputTimestamp(), at: when() }
      : { at: when() };
  study.stamp = () => stamp(study.context);
  const module = `class StrikeMeter extends AudioWorkletProcessor{
   constructor(){
     super();this.id=0;this.block=0;this.peak=0;this.done=false
     this.port.onmessage=e=>{this.id=e.data;this.block=0;this.peak=0;this.done=false}
   }
   process(input){
     if(!this.id||!input[0].length)return true
     const signal=input[0][0]
     const channel=input[0][1]||signal
     let energy=0,peak=0
     for(let i=0;i<signal.length;i++){
       const x=Math.max(Math.abs(signal[i]),Math.abs(channel[i]))
       energy+=x*x;peak=Math.max(peak,x)
       if(!this.done&&x>=.0005){
         this.port.postMessage({id:this.id,onset:(currentFrame+i)/sampleRate})
         this.done=true
       }
     }
     if(++this.block===1||this.block%${continuous === true ? 1 : 3}===0){
       this.port.postMessage({id:this.id,time:currentFrame/sampleRate,rms:Math.sqrt(energy/signal.length),peak})
     }
     return true
   }
 }
 registerProcessor("strike-meter",StrikeMeter)`;
  async function add(ctx) {
    const bus = ctx.createGain();
    const result = {
      bus,
      ready: false,
      sr: ctx.sampleRate,
      base: ctx.baseLatency,
      output: ctx.outputLatency,
    };
    paths.set(ctx, result);
    study.contexts.push(result);
    const url = URL.createObjectURL(
      new Blob([module], { type: "text/javascript" }),
    );
    try {
      await ctx.audioWorklet.addModule(url);
      const meter = new AudioWorkletNode(ctx, "strike-meter");
      result.meter = meter;
      meter.port.onmessage = ({ data }) => study.samples.push(data);
      connect.call(bus, meter);
      // The meter's output remains silent.
      connect.call(meter, ctx.destination);
      meter.port.postMessage(study.id);
      result.ready = true;
    } catch (e) {
      study.faults.push(String(e));
    } finally {
      URL.revokeObjectURL(url);
    }
  }
  AudioNode.prototype.connect = function (destination, ...args) {
    const result = connect.apply(this, [destination, ...args]);
    if (
      destination === this.context.destination &&
      this.context instanceof AudioContext
    ) {
      if (!paths.has(this.context)) void add(this.context);
      connect.call(this, paths.get(this.context).bus);
      study.context = this.context;
    }
    return result;
  };
  const info = (node, type, t) => {
    if (
      !node.buffer ||
      node.buffer.duration < 0.25 ||
      !(node.context instanceof AudioContext)
    )
      return;
    const c = node.context;
    study.context = c;
    const stampAt = stamp(c);
    study.events.push({
      ...stampAt,
      type,
      id: study.id,
      when: t ?? stampAt.time,
      duration: node.buffer.duration,
      rate: node.playbackRate.value,
      sr: c.sampleRate,
    });
    if (!study.record && node.buffer.duration > 1) study.record = node.buffer;
  };
  AudioBufferSourceNode.prototype.start = function (...args) {
    info(this, "source", args[0]);
    return start.apply(this, args);
  };
  AudioBufferSourceNode.prototype.stop = function (...args) {
    info(this, "stop", args[0]);
    return stop.apply(this, args);
  };
  study.arm = (id) => {
    study.id = id;
    for (const { meter } of paths.values()) meter?.port.postMessage(id);
  };
  study.pitch = () => {
    const b = study.record;
    if (!b) return null;
    const a = b.getChannelData(0),
      start = Math.round(0.06 * b.sampleRate);
    let top = -2,
      best = 0;
    const scores = [];
    // Local estimate of the repeating period in the direct C4 buffer.
    for (
      let d = Math.floor(b.sampleRate / 300);
      d <= Math.ceil(b.sampleRate / 230);
      d++
    ) {
      let m = 0,
        x = 0,
        y = 0;
      for (let i = start; i < start + Math.floor(b.sampleRate * 0.21); i++) {
        m += a[i] * a[i + d];
        x += a[i] * a[i];
        y += a[i + d] * a[i + d];
      }
      const r = m / Math.sqrt(x * y);
      scores[d] = r;
      if (r > top) {
        top = r;
        best = d;
      }
    }
    const l = scores[best - 1],
      r = scores[best + 1];
    const sub = (0.5 * (l - r)) / (l - 2 * top + r);
    return {
      period: best + sub,
      hz: b.sampleRate / (best + sub),
      correlation: top,
      sr: b.sampleRate,
    };
  };
}
