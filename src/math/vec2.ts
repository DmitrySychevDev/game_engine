export interface Vec2 {
  x: number;
  y: number;
}

export const vec2 = (x = 0, y = 0): Vec2 => ({ x, y });

export const lengthSquared = (value: Vec2): number =>
  value.x * value.x + value.y * value.y;

export const dot = (left: Vec2, right: Vec2): number =>
  left.x * right.x + left.y * right.y;
