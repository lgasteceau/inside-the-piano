// The projected key has a travel of just a few screen pixels. Use a longer
// gesture for control, never its speed as a physical or acoustic parameter.
export class KeyStroke {
  private moved = false;
  constructor(
    readonly id: number,
    private y: number,
    private initial: number,
    private span: number,
  ) {}
  read(y: number) {
    const lift = this.y - y;
    if (!this.moved && Math.abs(lift) < 5) return;
    this.moved = true;
    return Math.max(
      0,
      Math.min(100, Math.round(this.initial * 100 + (100 * lift) / this.span)),
    );
  }
  get tap() {
    return !this.moved;
  }
}
