import { describe, expect, it, vi } from "vitest";
import { note, phases, steps } from "./motion";
import {
  current,
  type Engine,
  type EventRecord,
  Playback,
  phaseAt,
  timeAt,
  times,
} from "./playback";

function harness() {
  const audio = {
    initializeAudio: vi.fn<Engine["initializeAudio"]>(async () => {}),
    attackNote: vi.fn<Engine["attackNote"]>(async () => {}),
    releaseNote: vi.fn<Engine["releaseNote"]>(() => {}),
    stopAllNotes: vi.fn<Engine["stopAllNotes"]>(() => {}),
    setAudioPreferences: vi.fn<Engine["setAudioPreferences"]>(() => {}),
  };
  let t = 0;
  const c = new Playback(audio, () => t);
  const at = (n: number) => {
    t = n;
    return c.tick();
  };
  const events: EventRecord[] = [];
  c.trace = (e) => events.push(e);
  return { c, audio, at, events };
}
describe("Shared phase clock, audio and input", () => {
  for (const r of ["real", "slow"] as const) {
    it(`round-trips the ${r} tempo and renders impact and damping in their own frames`, async () => {
      const { c, audio, at, events } = harness();
      const t = times[r];
      for (const [j, [id]] of steps.entries()) {
        expect(phaseAt(t[j], r)).toBeCloseTo(phases[id], 8);
        expect(timeAt(phases[id], r)).toBeGreaterThanOrEqual(t[j] - 0.00001);
      }
      for (let i = 0; i < 1001; i++)
        expect(phaseAt(timeAt(i / 1e3, r), r)).toBeCloseTo(i / 1e3, 8);
      c.setRate(r);
      await c.play();
      at(t[3] - 1);
      expect(audio.attackNote).not.toHaveBeenCalled();
      at(t[3] + 7);
      expect(c.p).toBe(phases.strike);
      expect(c.pose.gap).toBeCloseTo(0);
      expect(audio.attackNote).toHaveBeenCalledExactlyOnceWith(note, 0.72);
      at(t[4]);
      expect(c.pose.gap).toBeCloseTo(15);
      at(t[5]);
      at(t[6]);
      expect(audio.releaseNote).not.toHaveBeenCalled();
      at(t[7] + 4);
      expect(c.pose.lifter).toBe(0);
      expect(c.p).toBe(phases.damped);
      expect(audio.releaseNote).toHaveBeenCalledExactlyOnceWith(note);
      expect(at(t[8])).toBe(false);
      expect(c.state).toBe("idle");
      expect(events.map((e) => e.type)).toEqual([
        "start",
        "strike",
        "attack",
        "seated",
        "release",
        "end",
      ]);
    });
  }
  it("cannot skip attack or damping after a frame stall", async () => {
    const { c, audio, at } = harness();
    await c.play();
    expect(at(7300)).toBe(true);
    expect(c.p).toBe(0.44);
    expect(at(7317)).toBe(true);
    expect(c.p).toBe(0.93);
    expect(at(7334)).toBe(false);
    expect(audio.attackNote).toHaveBeenCalledOnce();
    expect(audio.releaseNote).toHaveBeenCalledOnce();
  });
  it("honours a sustained physical hold, including a manual wake after inactivity", async () => {
    const { c, audio, at } = harness();
    c.setRate("real");
    c.wake = vi.fn();
    await c.play(true);
    at(92);
    at(140);
    expect(c.state).toBe("holding");
    expect(at(6610)).toBe(false);
    expect(c.p).toBe(0.65);
    expect(audio.releaseNote).not.toHaveBeenCalled();
    c.release();
    expect(c.wake).toHaveBeenCalled();
    at(6627);
    expect(c.p).toBeGreaterThan(0.65);
    at(6741);
    expect(audio.releaseNote).toHaveBeenCalledOnce();
    expect(at(6771)).toBe(false);
    expect(c.p).toBe(1);
  });
  it("finishes a short tap even if released while loading", async () => {
    const { c, audio, at } = harness();
    const pending = c.play(true);
    c.release();
    await pending;
    at(1945);
    at(2990);
    at(4200);
    at(4800);
    expect(audio.attackNote).toHaveBeenCalledOnce();
    expect(audio.releaseNote).toHaveBeenCalledOnce();
    expect(c.state).toBe("idle");
  });
  it("steps forward audibly only at the strike, seeks and reverses silently", async () => {
    const { c, audio } = harness();
    for (const i of [0, 1, 2, 3, 3, 4, 5, 6]) await c.stepTo(i);
    expect(audio.attackNote).toHaveBeenCalledOnce();
    expect(audio.releaseNote).not.toHaveBeenCalled();
    await c.stepTo(7);
    expect(audio.releaseNote).toHaveBeenCalledOnce();
    await c.stepTo(3);
    await c.seek(0.33);
    await c.seek(0.44);
    await c.seek(0.45);
    expect(audio.attackNote).toHaveBeenCalledOnce();
    await c.stepTo(-8);
    expect(c.p).toBe(0);
    await c.stepTo(90);
    expect(c.p).toBe(1);
    await c.seek(NaN);
    expect(c.p).toBe(0);
    expect(current(0.92)).toBe(6);
  });
  it("resumes a paused action without a second strike, including a rate change", async () => {
    const { c, audio, at } = harness();
    await c.play();
    at(2040);
    at(2310);
    c.pause();
    expect(audio.releaseNote).toHaveBeenCalledOnce();
    const { p } = c;
    expect(at(2840)).toBe(false);
    expect(c.p).toBe(p);
    await c.play(false, true);
    c.setRate("real");
    expect(c.p).toBe(p);
    at(2880);
    at(3500);
    at(3690);
    expect(c.p).toBe(1);
    expect(audio.attackNote).toHaveBeenCalledOnce();
    expect(audio.releaseNote).toHaveBeenCalledOnce();
  });
  it("cancels a late sample load on blur, reset, comparison or repositioning", async () => {
    for (const cancel of ["stop", "pause", "reset", "seek"] as const) {
      const { c, audio, at } = harness();
      let loaded = () => {};
      audio.initializeAudio.mockImplementationOnce(
        () =>
          new Promise<void>((resolve) => {
            loaded = resolve;
          }),
      );
      const start = c.play();
      expect(c.state).toBe("loading");
      if (cancel === "seek") await c.seek(0.3);
      else c[cancel]();
      loaded();
      await start;
      expect(at(2400)).toBe(false);
      expect(audio.attackNote).not.toHaveBeenCalled();
      expect(c.p).toBe(cancel === "seek" ? 0.3 : 0);
    }
  });
  it("keeps the newest gesture when competing loads finish out of order", async () => {
    const { c, audio, at } = harness();
    let finish = () => {};
    audio.initializeAudio.mockImplementationOnce(
      () =>
        new Promise<void>((resolve) => {
          finish = resolve;
        }),
    );
    const v = c.play();
    await c.play(true);
    at(2100);
    finish();
    await v;
    at(3011);
    expect(c.state).toBe("holding");
    expect(audio.attackNote).toHaveBeenCalledOnce();
    c.stop();
    expect(audio.stopAllNotes).toHaveBeenCalledOnce();
  });
  it("plays the action if the sampler fails, and retries on a new gesture", async () => {
    const { c, audio, at } = harness();
    audio.initializeAudio.mockRejectedValueOnce(Error("offline"));
    await c.play();
    at(1950);
    expect(c.failed).toBe(true);
    expect(c.p).toBe(0.44);
    expect(audio.attackNote).not.toHaveBeenCalled();
    await c.play();
    at(3990);
    expect(c.failed).toBe(false);
    expect(audio.attackNote).toHaveBeenCalledOnce();
    c.toggleSound();
    expect(audio.releaseNote).toHaveBeenCalledOnce();
    await c.play();
    at(6050);
    expect(audio.attackNote).toHaveBeenCalledOnce();
    c.toggleSound();
    await Promise.resolve();
    expect(audio.setAudioPreferences).toHaveBeenLastCalledWith({
      muted: false,
      volume: 82,
    });
  });
  it("keeps the physical contact frame when sound is muted mid-flight", async () => {
    for (const resume of [false, true]) {
      const { c, at, audio, events } = harness();
      c.setRate("real");
      await c.play();
      at(58);
      c.toggleSound();
      if (resume) c.toggleSound();
      at(99);
      expect(c.p).toBe(phases.strike);
      expect(events.filter((e) => e.type === "strike")).toHaveLength(1);
      expect(audio.attackNote).toHaveBeenCalledTimes(Number(resume));
      at(677);
      at(709);
      expect(audio.releaseNote).toHaveBeenCalledTimes(Number(resume));
    }
  });
  it("releases a stepped note as soon as the user reverses direction", async () => {
    const { c, audio } = harness();
    for (const i of [3, 4, 5, 4, 3]) await c.stepTo(i);
    expect(audio.attackNote).toHaveBeenCalledOnce();
    expect(audio.releaseNote).toHaveBeenCalledOnce();
    expect(c.sounding).toBe(false);
  });
  it("preserves the landmarks in reduced motion without oscillation", async () => {
    const { c, at, audio } = harness();
    c.reduced = true;
    c.rate = "real";
    await c.play();
    for (let t = 0; t <= 730; t += 13) {
      at(t);
      expect(steps.some(([key]) => c.p === phases[key])).toBe(true);
      expect(c.seconds).toBe(0);
    }
    expect(audio.attackNote).toHaveBeenCalledOnce();
    expect(audio.releaseNote).toHaveBeenCalledOnce();
  });
});
