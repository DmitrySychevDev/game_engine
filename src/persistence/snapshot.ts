import { World } from "../physics/world";
import type { BodyConfig, Color, WorldOptions } from "../physics/types";

export interface SimulationSnapshot {
  version: 1;
  world: Required<WorldOptions>;
  bodies: Array<Required<BodyConfig>>;
}

/** Converts a world into a JSON-compatible, versioned snapshot. */
export const serialize = (world: World): SimulationSnapshot => ({
  version: 1,
  world: {
    width: world.width,
    height: world.height,
    restitution: world.restitution,
    solverIterations: world.solverIterations,
    fixedTimeStep: world.fixedTimeStep,
    maxAccumulatedTime: world.maxAccumulatedTime,
  },
  bodies: world.getState().bodies.map((body) => ({
    id: body.id,
    position: { ...body.position },
    velocity: { ...body.velocity },
    radius: body.radius,
    color: { ...body.color },
    active: body.active,
  })),
});

/** Validates a snapshot from an external source and builds a new world from it. */
export const restore = (input: unknown): World => {
  const snapshot = validateSnapshot(input);
  const world = new World(snapshot.world);
  snapshot.bodies.forEach((body) => world.addBody(body));
  return world;
};

const validateSnapshot = (value: unknown): SimulationSnapshot => {
  if (
    !isRecord(value) ||
    value.version !== 1 ||
    !isRecord(value.world) ||
    !Array.isArray(value.bodies)
  )
    throw new TypeError("Invalid simulation snapshot.");
  const world = value.world;
  const options: Required<WorldOptions> = {
    width: numberValue(world.width, "world.width"),
    height: numberValue(world.height, "world.height"),
    restitution: numberValue(world.restitution, "world.restitution"),
    solverIterations: integerValue(
      world.solverIterations,
      "world.solverIterations",
    ),
    fixedTimeStep: numberValue(world.fixedTimeStep, "world.fixedTimeStep"),
    maxAccumulatedTime: numberValue(
      world.maxAccumulatedTime,
      "world.maxAccumulatedTime",
    ),
  };
  const bodies = value.bodies.map((body, index) => validateBody(body, index));
  return { version: 1, world: options, bodies };
};

const validateBody = (value: unknown, index: number): Required<BodyConfig> => {
  if (
    !isRecord(value) ||
    typeof value.id !== "string" ||
    !isRecord(value.position) ||
    !isRecord(value.velocity) ||
    !isRecord(value.color) ||
    typeof value.active !== "boolean"
  ) {
    throw new TypeError(`Invalid body at index ${index}.`);
  }
  return {
    id: value.id,
    position: {
      x: numberValue(value.position.x, "position.x"),
      y: numberValue(value.position.y, "position.y"),
    },
    velocity: {
      x: numberValue(value.velocity.x, "velocity.x"),
      y: numberValue(value.velocity.y, "velocity.y"),
    },
    radius: positiveNumber(value.radius, "radius"),
    color: validateColor(value.color),
    active: value.active,
  };
};

const validateColor = (value: Record<string, unknown>): Color => ({
  r: numberValue(value.r, "color.r"),
  g: numberValue(value.g, "color.g"),
  b: numberValue(value.b, "color.b"),
});

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null;

const numberValue = (value: unknown, name: string): number => {
  if (typeof value !== "number" || !Number.isFinite(value))
    throw new TypeError(`${name} must be a finite number.`);
  return value;
};

const positiveNumber = (value: unknown, name: string): number => {
  const number = numberValue(value, name);
  if (number <= 0) throw new RangeError(`${name} must be positive.`);
  return number;
};

const integerValue = (value: unknown, name: string): number => {
  const number = positiveNumber(value, name);
  if (!Number.isInteger(number))
    throw new TypeError(`${name} must be an integer.`);
  return number;
};
