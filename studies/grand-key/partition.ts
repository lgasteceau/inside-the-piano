import {
  type BufferGeometry,
  type Group,
  InstancedMesh,
  type Material,
  Mesh,
} from "three";
import { shell } from "../grand-d/cabinet";
import { keys } from "../grand-d/keyboard";
import { plate, scalePlan, stringing } from "../grand-d/strings";
import type { Finish } from "../grand-d/surfaces";
import { type Point, Workshop } from "../grand-d/workshop";
import { course, key, wireX, x } from "./motion";

export type Palette = Record<Finish, Material>;
const nextDamper = scalePlan()[course.midi - 20].at(281) - 5;
const close = (a: number, b: number) => Math.abs(a - b) < 0.0002;
type Placement = Parameters<Workshop["place"]>;
// Partition the construction calls *before* D batches repeated geometries.
// The validated model is instantiated and retained for the direct comparison.
// Fail loudly if D's dimensions change and a component is no longer found.
export class Divider extends Workshop {
  readonly front = new Workshop();
  readonly staticNote = new Workshop();
  readonly head = new Workshop();
  readonly guides = new Workshop();
  readonly counts = { front: 0, hammer: 0, damper: 0, wires: 0 };
  constructor(private part: "courses" | "keyboard" | "cabinet" | "plate") {
    super();
  }
  private span(g: BufferGeometry) {
    const p = g.getAttribute("position");
    if (p.count !== 36) return false;
    const z = (p.getZ(24) + p.getZ(30)) / 2;
    const xx = (p.getX(24) + p.getX(30)) / 2;
    return (
      close(z, 347) &&
      course.voices.some(({ dx }) => close(course.at(347) + dx, xx))
    );
  }
  override place(...args: Placement) {
    const [f, g, where = [0, 0, 0]] = args;
    const [a, y, z] = where;
    if (
      this.part === "keyboard" &&
      close(a, key.x) &&
      ["ivory", "ivorySide", "maple"].includes(f)
    ) {
      this.staticNote.place(...args);
      if (f === "maple")
        this.front.box("maple", [a - 2.72, y, z], [12.68, 21, 105], 0.6);
      else this.front.place(...args);
      this.counts.front++;
      return;
    }
    if (this.part === "courses") {
      // Extract the actual bearing and bridge hardware for the cutaway.
      // Also keep each of these calls in the assembled D.
      if (
        (close(a, course.at(347)) &&
          close(z, 348.85) &&
          ["brass", "gold"].includes(f)) ||
        course.voices.some(
          ({ dx, pins, pinX, pinZ, leadX, windX, windZ }) =>
            (f === "steel" &&
              pins.some((pin) => close(pin.x, a) && close(pin.z, z))) ||
            (close(pinX, a) &&
              close(pinZ, z) &&
              ["steel", "walnut", "thread", "pinTop"].includes(f)) ||
            (f === "wire" &&
              ((close(a, course.at(347) + dx) && close(z, 348.85)) ||
                (close(a, (course.at(347) + dx + leadX) / 2) &&
                  close(z, 356.85)) ||
                (close(a, (leadX + windX) / 2) &&
                  close(z, (363 + windZ) / 2)))),
        )
      )
        this.guides.place(...args);
      // Preserve the head, shoe and strings of C♯. Its simple vertical D
      // stem falls in the swept envelope of the new curved felt, so give
      // it a short offset below the guide, as with a bent damper wire.
      if (
        f === "steel" &&
        close(a, nextDamper) &&
        close(z, 281) &&
        close(y, (course.level + 16 + 794) / 2)
      ) {
        this.rod("steel", [a, 904, 281], [a, 859, 281], 0.8, 12);
        this.rod("steel", [a, 859, 281], [a - 0.85, 847, 281], 0.8, 12);
        this.rod("steel", [a - 0.85, 847, 281], [a - 0.85, 794, 281], 0.8, 12);
        return;
      }
      if (f === "wire" && this.span(g)) {
        this.staticNote.place(...args);
        this.counts.wires++;
        return;
      }
      if (
        (f === "wool" && close(y, course.level) && close(a, course.at(z))) ||
        (["damper", "damperCap", "felt"].includes(f) &&
          close(z, 281) &&
          close(a, course.at(z)))
      ) {
        this.staticNote.place(...args);
        this.head.place(...args);
        this.counts.damper++;
        return;
      }
      if (
        f === "steel" &&
        close(a, wireX) &&
        close(z, 281) &&
        close(y, (course.level + 16 + 794) / 2)
      ) {
        this.staticNote.place(...args);
        this.counts.damper++;
        return;
      }
      if (
        close(a, x) &&
        ((f === "maple" &&
          ((close(y, 784) && close(z, 412)) || close(z, 380))) ||
          (f === "steel" && close(y, 798) && close(z, 448)) ||
          (f === "wool" && close(y, course.level - 60) && close(z, 312)))
      ) {
        this.staticNote.place(...args);
        this.counts.hammer++;
        return;
      }
    }
    super.place(...args);
  }
  override box(
    f: Finish,
    at: Point,
    size: Point,
    r = 0,
    rot: Point = [0, 0, 0],
  ) {
    const [w, h, l] = size,
      [a, y, z] = at;
    // Leave room under the moving key and through the simplified rails
    // of the assembled D. Left and right sections retain their original faces.
    const recess = (cx: number, half: number, floor?: number) => {
      const lo = a - w / 2,
        hi = a + w / 2;
      for (const [left, right] of [
        [lo, cx - half],
        [cx + half, hi],
      ]) {
        super.box(f, [(left + right) / 2, y, z], [right - left, h, l], r, rot);
      }
      if (floor !== undefined) {
        const bottom = y - h / 2,
          high = y + h / 2;
        const low = floor > 0 ? bottom : -floor;
        const top = floor > 0 ? floor : high;
        super.box(f, [cx, (top + low) / 2, z], [2 * half, top - low, l], 0);
      }
    };
    if (this.part === "cabinet") {
      if (w === 1358 && h === 84) {
        const edge = 732.7,
          from = z - l / 2,
          height = 675 - (y - h / 2);
        // The bed reaches the outer face uninterrupted below the action.
        // Leave the opening *behind* the key slip. Do not cut its top.
        super.box(f, [a, y - h / 2 + height * 0.5, z], [w, height, l], r);
        super.box(
          f,
          [a, (675 + y + h / 2) / 2, (edge + z + l / 2) / 2],
          [w, y + h / 2 - 675, z + l / 2 - edge],
          0.7,
        );
        super.box("shadow", [key.x, 711.8, 731.92], [26, 5.4, 1.14], 0.21);
        for (const [left, right] of [
          [-w / 2, -75],
          [-23, w / 2],
        ]) {
          super.box(
            f,
            [(left + right) * 0.5, (675 + y + h / 2) / 2, (edge + from) / 2],
            [right - left, y + h / 2 - 675, edge - from],
            0.8,
          );
        }
        return;
      }
      if (f === "shadow" && w === 1332) return recess(-53.5, 21.5);
      if (f === "lacquer" && z === 742 && y === 715)
        return super.box(f, [0, 715, 743.5], [w, h, 22], r);
      if (f === "lacquer" && z === 743 && y === 704)
        return super.box(f, [0, 704, 743.9], [w, h, 22.2], r);
    }
    if (this.part === "keyboard" && f === "shadow") {
      if (w > 1200) return recess(key.x, 11.65);
      if (close(a, key.x + 10.16) && w === 12)
        return super.box(f, [a + 0.43, y, z], [w - 0.86, h, l], r);
    }
    if (this.part === "courses" && w >= 1250 && y >= 775 && y <= 794)
      return recess(x, 7.23);
    if (this.part === "plate" && f === "maple" && y === 827)
      return recess(x, 6.1, -842);
    super.box(f, at, size, r, rot);
  }
}
// Split before batching, so the pedal can move all fitted neighbours
// without picking by material (hammer felt, pins) or editing instance data.
// Both shops retain the bent C♯4 wire and Do4 clearance rules above.
export class Courses extends Divider {
  readonly row = new Divider("courses");

  constructor() {
    super("courses");
    stringing(this, (midi) => (midi === course.midi ? this : this.row));
  }
}

export function split() {
  const keyboard = new Divider("keyboard"),
    courses = new Courses(),
    bed = new Divider("cabinet"),
    harp = new Divider("plate");
  keys(keyboard);
  shell(bed);
  plate(harp);
  const { wires, hammer, damper } = courses.counts;
  if (
    keyboard.counts.front !== 3 ||
    wires !== 3 ||
    hammer !== 4 ||
    damper !== 6
  )
    throw Error(
      `Incompatible D assembly ${JSON.stringify([keyboard.counts, courses.counts])}`,
    );
  return { keyboard, courses, cabinet: bed, plate: harp };
}
export const release = (root: Group) => {
  root.traverse((node) => {
    if (node instanceof Mesh) node.geometry.dispose();
    if (node instanceof InstancedMesh) node.dispose();
  });
};
