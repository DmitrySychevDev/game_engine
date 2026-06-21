import type { BodyConfig, BodyPatch, BodyState, Color } from "./types";

const DEFAULT_COLOR: Color = { r: 0.3, g: 0.75, b: 1 };

export class Body implements BodyState {
  public readonly id: string;
  public position: { x: number; y: number };
  public velocity: { x: number; y: number };
  public radius: number;
  public mass: number;
  public color: Color;
  public active: boolean;

  /** Creates a body from a validated world configuration. */
  public constructor(id: string, config: BodyConfig) {
    this.id = id;
    this.position = { ...config.position };
    this.velocity = { ...config.velocity };
    this.radius = config.radius;
    this.mass = 0;
    this.color = { ...(config.color ?? DEFAULT_COLOR) };
    this.active = config.active ?? true;
    this.updateMass();
  }

  /** Applies a partial configuration update and recalculates mass when the radius changes. */
  public update(patch: BodyPatch): void {
    if (patch.position) this.position = { ...patch.position };
    if (patch.velocity) this.velocity = { ...patch.velocity };
    if (patch.radius !== undefined) {
      this.radius = patch.radius;
      this.updateMass();
    }
    if (patch.color) this.color = { ...patch.color };
    if (patch.active !== undefined) this.active = patch.active;
  }

  private updateMass(): void {
    if (!Number.isFinite(this.radius) || this.radius <= 0) {
      throw new RangeError("Body radius must be a positive finite number.");
    }
    this.mass = Math.PI * this.radius * this.radius;
  }
}
