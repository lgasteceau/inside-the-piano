import {
  useCallback,
  useLayoutEffect,
  useRef,
  useState,
  useSyncExternalStore,
} from "react";
import { openAudio, recording } from "../piano-v2/audio";
import type { Playback } from "../piano-v2/clock";
import type { Note } from "./scale";

export function useListening(clock: Playback, active: Note, close: boolean) {
  const muted = useSyncExternalStore(clock.subscribe, () => clock.muted);
  const [state, set] = useState<"idle" | "loading" | "playing" | "error">(
    "idle",
  );
  const current = useRef<{
    note: Note;
    close: boolean;
    stop?: () => void;
  } | null>(null);
  const stop = useCallback(() => {
    const intent = current.current;
    current.current = null;
    intent?.stop?.();
    set("idle");
  }, []);

  // Selection, view changes and interruptions invalidate a pending request
  // as well as a running voice. This also applies to the diagram without GL.
  useLayoutEffect(() => {
    const intent = current.current;
    if (muted || intent?.note !== active || intent.close !== close) stop();
  }, [active, close, muted, stop]);
  useLayoutEffect(() => {
    const key = (e: KeyboardEvent) => {
      if (e.key === "Escape") stop();
    };
    window.addEventListener("keydown", key);
    window.addEventListener("piano:quiet", stop);
    window.addEventListener("pagehide", stop);
    window.addEventListener("blur", stop);
    document.addEventListener("visibilitychange", stop);
    return () => {
      stop();
      window.removeEventListener("keydown", key);
      window.removeEventListener("piano:quiet", stop);
      window.removeEventListener("pagehide", stop);
      window.removeEventListener("blur", stop);
      document.removeEventListener("visibilitychange", stop);
    };
  }, [stop]);

  async function listen(note: Note) {
    const root = recording(note);
    if (!root) return;
    if (current.current) return stop();
    if (clock.muted) return clock.toggleSound(false);
    const intent = { note, close };
    current.current = intent;
    set("loading");
    try {
      const sound = await openAudio();
      if (current.current !== intent) return;
      const play = await sound.prepareReference(root);
      if (current.current !== intent) return;
      current.current.stop = play(() => {
        if (current.current === intent) {
          current.current = null;
          set("idle");
        }
      });
      set("playing");
    } catch {
      if (current.current !== intent) return;
      current.current = null;
      set("error");
    }
  }

  return { listen, stop, state, muted };
}
