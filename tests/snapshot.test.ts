import { describe, expect, it } from 'vitest';
import { restore, serialize } from '../src/persistence/snapshot';
import { World } from '../src/physics/world';

describe('simulation snapshots', () => {
  it('round-trips complete world state through JSON', () => {
    const source = new World({ width: 800, height: 600, restitution: 0.8, solverIterations: 6 });
    source.addBody({ id: 'orb', position: { x: 80, y: 100 }, velocity: { x: 20, y: -10 }, radius: 16, color: { r: 1, g: 0.5, b: 0.2 }, active: false });
    const restored = restore(JSON.parse(JSON.stringify(serialize(source))));
    expect(serialize(restored)).toEqual(serialize(source));
  });

  it('rejects invalid external data', () => {
    expect(() => restore({ version: 1, world: {}, bodies: [] })).toThrow();
  });
});
