import { Body } from './body';
import type { BodyConfig, BodyPatch, WorldOptions, WorldState } from './types';

const DEFAULT_FIXED_TIME_STEP = 1 / 120;
const DEFAULT_MAX_ACCUMULATED_TIME = 0.25;

export class World {
  public readonly width: number;
  public readonly height: number;
  public readonly restitution: number;
  public readonly solverIterations: number;
  public readonly fixedTimeStep: number;
  public readonly maxAccumulatedTime: number;

  private readonly bodies = new Map<string, Body>();
  private accumulator = 0;
  private nextId = 1;

  /** Creates an isolated simulation world with validated physics settings. */
  public constructor(options: WorldOptions) {
    if (!Number.isFinite(options.width) || !Number.isFinite(options.height) || options.width <= 0 || options.height <= 0) {
      throw new RangeError('World dimensions must be positive finite numbers.');
    }
    this.width = options.width;
    this.height = options.height;
    this.restitution = options.restitution ?? 1;
    this.solverIterations = options.solverIterations ?? 4;
    this.fixedTimeStep = options.fixedTimeStep ?? DEFAULT_FIXED_TIME_STEP;
    this.maxAccumulatedTime = options.maxAccumulatedTime ?? DEFAULT_MAX_ACCUMULATED_TIME;
    if (this.restitution < 0 || this.restitution > 1 || !Number.isInteger(this.solverIterations) || this.solverIterations < 1 || this.fixedTimeStep <= 0 || this.maxAccumulatedTime <= 0) {
      throw new RangeError('Invalid world physics options.');
    }
  }

  /** Adds a circular body and returns its runtime instance. */
  public addBody(config: BodyConfig): Body {
    const id = config.id ?? `body-${this.nextId++}`;
    if (this.bodies.has(id)) throw new Error(`Body with id "${id}" already exists.`);
    const body = new Body(id, config);
    this.bodies.set(id, body);
    return body;
  }

  /** Removes a body by id and reports whether it existed. */
  public removeBody(id: string): boolean {
    return this.bodies.delete(id);
  }

  /** Updates selected properties of an existing body. */
  public updateBody(id: string, patch: BodyPatch): void {
    const body = this.bodies.get(id);
    if (!body) throw new Error(`Body with id "${id}" was not found.`);
    body.update(patch);
  }

  /** Removes all bodies and resets the time accumulator. */
  public clear(): void {
    this.bodies.clear();
    this.accumulator = 0;
  }

  /** Advances the simulation using fixed internal time steps. */
  public step(deltaSeconds: number): void {
    if (!Number.isFinite(deltaSeconds) || deltaSeconds < 0) throw new RangeError('Delta time must be a non-negative finite number.');
    this.accumulator = Math.min(this.accumulator + deltaSeconds, this.maxAccumulatedTime);
    while (this.accumulator + Number.EPSILON >= this.fixedTimeStep) {
      this.simulate(this.fixedTimeStep);
      this.accumulator -= this.fixedTimeStep;
    }
  }

  /** Returns a body by id, if it belongs to this world. */
  public getBody(id: string): Body | undefined {
    return this.bodies.get(id);
  }

  /** Returns the current state required by renderers and read-only consumers. */
  public getState(): WorldState {
    return { width: this.width, height: this.height, bodies: [...this.bodies.values()] };
  }

  private simulate(dt: number): void {
    const activeBodies = [...this.bodies.values()].filter((body) => body.active);
    for (const body of activeBodies) {
      body.position.x += body.velocity.x * dt;
      body.position.y += body.velocity.y * dt;
      this.resolveBounds(body);
    }
    for (let iteration = 0; iteration < this.solverIterations; iteration += 1) {
      for (let first = 0; first < activeBodies.length; first += 1) {
        for (let second = first + 1; second < activeBodies.length; second += 1) {
          this.resolveCollision(activeBodies[first], activeBodies[second]);
        }
      }
      for (const body of activeBodies) this.resolveBounds(body);
    }
  }

  private resolveBounds(body: Body): void {
    const minX = body.radius;
    const maxX = this.width - body.radius;
    const minY = body.radius;
    const maxY = this.height - body.radius;
    if (body.position.x < minX) { body.position.x = minX; body.velocity.x = Math.abs(body.velocity.x) * this.restitution; }
    if (body.position.x > maxX) { body.position.x = maxX; body.velocity.x = -Math.abs(body.velocity.x) * this.restitution; }
    if (body.position.y < minY) { body.position.y = minY; body.velocity.y = Math.abs(body.velocity.y) * this.restitution; }
    if (body.position.y > maxY) { body.position.y = maxY; body.velocity.y = -Math.abs(body.velocity.y) * this.restitution; }
  }

  private resolveCollision(first: Body, second: Body): void {
    const dx = second.position.x - first.position.x;
    const dy = second.position.y - first.position.y;
    const radiusSum = first.radius + second.radius;
    const distanceSquared = dx * dx + dy * dy;
    if (distanceSquared >= radiusSum * radiusSum) return;

    const distance = Math.sqrt(distanceSquared);
    const normalX = distance > Number.EPSILON ? dx / distance : 1;
    const normalY = distance > Number.EPSILON ? dy / distance : 0;
    const inverseMassFirst = 1 / first.mass;
    const inverseMassSecond = 1 / second.mass;
    const inverseMassSum = inverseMassFirst + inverseMassSecond;
    const penetration = radiusSum - distance;
    const correction = penetration / inverseMassSum;
    first.position.x -= normalX * correction * inverseMassFirst;
    first.position.y -= normalY * correction * inverseMassFirst;
    second.position.x += normalX * correction * inverseMassSecond;
    second.position.y += normalY * correction * inverseMassSecond;

    const relativeVelocityX = second.velocity.x - first.velocity.x;
    const relativeVelocityY = second.velocity.y - first.velocity.y;
    const velocityAlongNormal = relativeVelocityX * normalX + relativeVelocityY * normalY;
    if (velocityAlongNormal >= 0) return;
    const impulse = -(1 + this.restitution) * velocityAlongNormal / inverseMassSum;
    const impulseX = impulse * normalX;
    const impulseY = impulse * normalY;
    first.velocity.x -= impulseX * inverseMassFirst;
    first.velocity.y -= impulseY * inverseMassFirst;
    second.velocity.x += impulseX * inverseMassSecond;
    second.velocity.y += impulseY * inverseMassSecond;
  }
}
