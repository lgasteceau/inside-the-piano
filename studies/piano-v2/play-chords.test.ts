import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { Chords, groupMs } from "./play-chords";

beforeEach(() => {
  vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout", "performance"] });
  vi.stubGlobal("window", globalThis);
});
afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

function fixture() {
  const transfers = new Map<
    number,
    ReturnType<typeof Promise.withResolvers<void>>
  >();
  const start = vi.fn();
  const report = vi.fn();
  const chords = new Chords(
    (n) => {
      const load = transfers.get(n) ?? Promise.withResolvers<void>();
      transfers.set(n, load);
      return load.promise;
    },
    start,
    report,
  );
  const strike = (n: number, cached = false) =>
    chords.add(n, performance.now(), cached);
  return { transfers, start, report, chords, strike };
}

it("gives a mixed chord a single attack after the last sample arrives", async () => {
  const { strike, transfers, start, report } = fixture();
  strike(60, true);
  vi.advanceTimersByTime(4);
  strike(64);
  strike(67);
  expect(report).toHaveBeenLastCalledWith("Préparation de l’accord · 1/3");
  vi.advanceTimersByTime(groupMs);
  transfers.get(67)?.resolve();
  await vi.advanceTimersByTimeAsync(1200);
  expect(report).toHaveBeenLastCalledWith("Préparation de l’accord · 2/3");
  expect(start).not.toHaveBeenCalled();
  transfers.get(64)?.resolve();
  await vi.advanceTimersByTimeAsync(1);
  expect(start).toHaveBeenCalledExactlyOnceWith([60, 64, 67]);
  expect(report).toHaveBeenLastCalledWith("");
});

it("does not hold a later warm gesture behind an unrelated cold key", () => {
  const { strike, start } = fixture();
  strike(48);
  vi.advanceTimersByTime(groupMs + 1);
  strike(60, true);
  expect(start).not.toHaveBeenCalled();
  vi.advanceTimersByTime(groupMs);
  expect(start).toHaveBeenCalledExactlyOnceWith([60]);
});

it("retains brief taps but discards a late release even if forte is pressed later", async () => {
  const { strike, transfers, start, chords, report } = fixture();
  strike(48);
  chords.release(() => false);
  chords.release(() => true);
  vi.advanceTimersByTime(250);
  transfers.get(48)?.resolve();
  await vi.advanceTimersByTimeAsync(1);
  expect(start).not.toHaveBeenCalled();
  expect(report).toHaveBeenLastCalledWith(
    "Note prête. Rejouez-la pour l’entendre.",
  );
  strike(48, true);
  chords.release(() => false);
  vi.advanceTimersByTime(groupMs);
  expect(start).toHaveBeenCalledExactlyOnceWith([48]);
});

it("keeps a late note sustained by the pedal and drops only its released neighbour", async () => {
  const { strike, transfers, start, chords } = fixture();
  strike(66);
  strike(69, true);
  chords.release((n) => n === 66);
  vi.advanceTimersByTime(350);
  transfers.get(66)?.resolve();
  await vi.advanceTimersByTimeAsync(1);
  expect(start).toHaveBeenCalledExactlyOnceWith([66]);
});

it("replaces a pending note without replaying it or stranding the rest of the chord", async () => {
  const { strike, transfers, start } = fixture();
  strike(67);
  strike(60, true);
  vi.advanceTimersByTime(40);
  strike(67);
  vi.advanceTimersByTime(groupMs);
  transfers.get(67)?.resolve();
  await vi.advanceTimersByTimeAsync(1);
  expect(start.mock.calls).toEqual([[[60]], [[67]]]);
});

it("invalidates both pending transfers and a programmed group on stop", async () => {
  const { strike, transfers, start, chords } = fixture();
  strike(67);
  vi.advanceTimersByTime(20);
  strike(60, true);
  chords.clear();
  transfers.get(67)?.resolve();
  await vi.advanceTimersByTimeAsync(200);
  expect(start).not.toHaveBeenCalled();
});

it("does not announce a failed download as ready after release", async () => {
  const { strike, transfers, start, chords, report } = fixture();
  strike(67);
  chords.release(() => false);
  vi.advanceTimersByTime(400);
  transfers.get(67)?.reject(Error("network"));
  await vi.advanceTimersByTimeAsync(1);
  expect(start).not.toHaveBeenCalled();
  expect(report).toHaveBeenLastCalledWith("Note indisponible. Réessayez.");
});
