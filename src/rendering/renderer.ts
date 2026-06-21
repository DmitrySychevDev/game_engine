import type { WorldState } from '../physics/types';

export interface Renderer {
  /** Draws a snapshot of the simulation state. */
  render(state: WorldState): void;
  /** Releases renderer-owned resources. */
  dispose(): void;
}
