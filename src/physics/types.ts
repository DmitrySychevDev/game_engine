import type { Vec2 } from '../math/vec2';

export interface Color {
  r: number;
  g: number;
  b: number;
}

export interface BodyConfig {
  id?: string;
  position: Vec2;
  velocity: Vec2;
  radius: number;
  color?: Color;
  active?: boolean;
}

export interface BodyPatch {
  position?: Vec2;
  velocity?: Vec2;
  radius?: number;
  color?: Color;
  active?: boolean;
}

export interface BodyState {
  id: string;
  position: Readonly<Vec2>;
  velocity: Readonly<Vec2>;
  radius: number;
  mass: number;
  color: Readonly<Color>;
  active: boolean;
}

export interface WorldOptions {
  width: number;
  height: number;
  restitution?: number;
  solverIterations?: number;
  fixedTimeStep?: number;
  maxAccumulatedTime?: number;
}

export interface WorldState {
  width: number;
  height: number;
  bodies: readonly BodyState[];
}
