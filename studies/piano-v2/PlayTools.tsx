import { Maximize, Menu, Volume2, VolumeX } from "lucide-react";
import { type RefObject, useEffect, useState } from "react";

// The frame is same-origin. Keep the actual user gesture synchronous for
// AudioContext and fullscreen, and mirror only the labels needed by the mast.
export function PlayTools({
  frame,
  ready,
}: {
  frame: RefObject<HTMLIFrameElement | null>;
  ready: boolean;
}) {
  const [sound, setSound] = useState({
    label: "Activer le son",
    enabled: false,
  });
  const [open, setOpen] = useState(false);
  useEffect(() => {
    if (!ready) return;
    const doc = frame.current?.contentDocument;
    const target = doc?.getElementById("sound");
    const menu = doc?.getElementById("settings");
    if (!target || !menu) return;
    const sync = () =>
      setSound({
        label: target.textContent || "Activer le son",
        enabled: target.getAttribute("aria-pressed") === "true",
      });
    const observer = new MutationObserver(sync);
    observer.observe(target, {
      childList: true,
      attributeFilter: ["aria-pressed"],
    });
    sync();
    const toggle = () => setOpen(menu.matches(":popover-open"));
    menu.addEventListener("toggle", toggle);
    return () => {
      observer.disconnect();
      menu.removeEventListener("toggle", toggle);
    };
  }, [ready, frame]);
  const command = (name: string) => {
    const child = frame.current;
    if (!child) return;
    child.contentWindow?.focus();
    child.contentDocument?.getElementById(name)?.click();
    if (name === "options") {
      const menu = child.contentDocument?.querySelector<HTMLElement>(
        "#settings:popover-open",
      );
      menu?.querySelector("button")?.focus();
    }
  };
  return (
    <>
      <button
        className="play-sound"
        type="button"
        disabled={!ready}
        aria-pressed={sound.enabled}
        title={sound.label}
        aria-label={sound.label}
        onPointerDown={(e) => e.preventDefault()}
        onClick={() => command("sound")}
      >
        {sound.enabled ? <Volume2 /> : <VolumeX />}
        <span>{sound.label}</span>
      </button>
      <button
        type="button"
        disabled={!ready}
        aria-label="Plein écran"
        title="Plein écran"
        onPointerDown={(e) => e.preventDefault()}
        onClick={() => command("full")}
      >
        <Maximize />
      </button>
      <button
        type="button"
        disabled={!ready}
        aria-label="Options et aide"
        title="Options et aide"
        aria-expanded={open}
        onPointerDown={(e) => e.preventDefault()}
        onClick={() => command("options")}
      >
        <Menu />
      </button>
    </>
  );
}
