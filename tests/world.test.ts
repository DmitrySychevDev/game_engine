import { describe, expect, it } from 'vitest';
import { World } from '../src/physics/world';

const createWorld = () => new World({ width: 500, height: 500, solverIterations: 1 });

describe('World', () => {
  it('integrates velocity with the fixed timestep', () => {
    const world = createWorld();
    const body = world.addBody({ position: { x: 100, y: 100 }, velocity: { x: 120, y: -60 }, radius: 10 });
    world.step(1 / 120);
    expect(body.position.x).toBeCloseTo(101);
    expect(body.position.y).toBeCloseTo(99.5);
  });

  it('keeps bodies inside world bounds and reflects their velocity', () => {
    const world = createWorld();
    const body = world.addBody({ position: { x: 489, y: 10 }, velocity: { x: 240, y: -240 }, radius: 10 });
    world.step(1 / 120);
    expect(body.position.x).toBe(490);
    expect(body.position.y).toBe(10);
    expect(body.velocity.x).toBeLessThan(0);
    expect(body.velocity.y).toBeGreaterThan(0);
  });

  it('exchanges velocities in a head-on collision of equal masses', () => {
    const world = createWorld();
    const first = world.addBody({ position: { x: 100, y: 100 }, velocity: { x: 120, y: 0 }, radius: 10 });
    const second = world.addBody({ position: { x: 119, y: 100 }, velocity: { x: -120, y: 0 }, radius: 10 });
    world.step(0);
    world.step(1 / 120);
    expect(first.velocity.x).toBeCloseTo(-120);
    expect(second.velocity.x).toBeCloseTo(120);
  });

  it('uses circle area as mass during collisions', () => {
    const world = createWorld();
    const small = world.addBody({ position: { x: 100, y: 100 }, velocity: { x: 90, y: 0 }, radius: 10 });
    const large = world.addBody({ position: { x: 129, y: 100 }, velocity: { x: 0, y: 0 }, radius: 20 });
    world.step(1 / 120);
    expect(small.velocity.x).toBeCloseTo(-54);
    expect(large.velocity.x).toBeCloseTo(36);
  });

  it('separates overlaps without applying an impulse to separating bodies', () => {
    const world = createWorld();
    const first = world.addBody({ position: { x: 100, y: 100 }, velocity: { x: -10, y: 0 }, radius: 20 });
    const second = world.addBody({ position: { x: 130, y: 100 }, velocity: { x: 10, y: 0 }, radius: 20 });
    world.step(1 / 120);
    expect(first.velocity.x).toBe(-10);
    expect(second.velocity.x).toBe(10);
    const distance = second.position.x - first.position.x;
    expect(distance).toBeGreaterThanOrEqual(40 - 1e-8);
  });
});
