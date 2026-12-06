import { afterEach, expect, it, vi } from "vitest";
import { usePianoStore } from "./usePianoStore";

afterEach(() => {
  vi.unstubAllGlobals();
  usePianoStore.setState(usePianoStore.getInitialState(), true);
});

it("conserve note, phase et pédale pendant la comparaison et sélectionne la pièce homologue", () => {
  const state = usePianoStore.getState();
  state.setChapter(4);
  state.setNote(72);
  state.setPhase(0.79);
  state.setPedal("unaCorda", true);
  state.selectPart("repetition-lever");
  state.hoverPart("hammer");
  state.setInstrument("upright");
  expect(usePianoStore.getState()).toMatchObject({
    activeInstrument: "upright", note: 72, phase: 0.79,
    selectedPartId: "action", hoveredPartId: null, pedals: { unaCorda: true },
  });
});

it("réhydrate uniquement les préférences et évite les écritures pendant la lecture", async () => {
  const values = new Map<string, string>();
  const localStorage = {
    getItem: (key: string) => values.get(key) ?? null,
    setItem: vi.fn((key: string, value: string) => values.set(key, value)),
  };
  vi.stubGlobal("window", { localStorage });
  usePianoStore.getState().updatePreferences({ volume: 37, muted: true, bindings: { play: "KeyF" } });
  expect(localStorage.setItem).toHaveBeenCalledTimes(1);
  usePianoStore.getState().setPhase(0.65);
  expect(localStorage.setItem).toHaveBeenCalledTimes(1);

  usePianoStore.setState(usePianoStore.getInitialState(), true);
  values.set("inside-the-piano-preferences", JSON.stringify({ state: {
    phase: 0.65, preferences: { volume: 37, muted: true, bindings: { play: "KeyF" } },
  } }));
  await usePianoStore.persist.rehydrate();
  expect(usePianoStore.getState()).toMatchObject({
    locale: null, phase: 0, preferences: { volume: 37, muted: true, bindings: { play: "KeyF" }, shadowSize: 1024 },
  });
});

it("persiste la langue indépendamment des réglages et de la phase", async () => {
  let saved: string | null = null;
  const localStorage = {
    getItem: () => saved,
    setItem: vi.fn((_key: string, value: string) => { saved = value; }),
  };
  vi.stubGlobal("window", { localStorage });
  const state = usePianoStore.getState();
  state.setPhase(0.5);
  state.setLocale("en");
  state.resetPreferences();
  state.setPhase(0.79);

  const persisted = saved;
  if (persisted === null) throw new Error("Expected persisted piano preferences");
  const persistedState = JSON.parse(persisted).state;
  expect(persistedState).toMatchObject({ locale: "en" });
  expect(persistedState).not.toHaveProperty("phase");
  expect(usePianoStore.getState()).toMatchObject({ locale: "en", phase: 0.79 });

  usePianoStore.setState(usePianoStore.getInitialState(), true);
  saved = persisted;
  await usePianoStore.persist.rehydrate();
  expect(usePianoStore.getState()).toMatchObject({ locale: "en", phase: 0 });
});
