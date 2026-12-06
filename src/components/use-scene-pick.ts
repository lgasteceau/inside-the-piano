"use client";

import type { ThreeEvent } from "@react-three/fiber";
import { useRef } from "react";

export function useScenePick(onPick: (() => void) | undefined) {
  const press = useRef<{ id: number; x: number; y: number } | null>(null);
  if (!onPick) return {};

  return {
    onPointerDown(event: ThreeEvent<PointerEvent>) {
      if (!event.isPrimary) {
        press.current = null;
        return;
      }
      if (event.button !== 0) return;
      event.stopPropagation();
      press.current = { id: event.pointerId, x: event.clientX, y: event.clientY };
    },
    onPointerMove(event: ThreeEvent<PointerEvent>) {
      const start = press.current;
      if (start?.id === event.pointerId && Math.hypot(event.clientX - start.x, event.clientY - start.y) > 5) {
        press.current = null;
      }
    },
    onPointerCancel() { press.current = null; },
    onPointerUp(event: ThreeEvent<PointerEvent>) {
      const start = press.current;
      if (!start || start.id !== event.pointerId) return;
      press.current = null;
      if (Math.hypot(event.clientX - start.x, event.clientY - start.y) > 5) return;
      event.stopPropagation();
      onPick();
    },
  };
}
