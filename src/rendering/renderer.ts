import type { WorldState } from '../physics/types';

export interface Renderer {
  render(state: WorldState): void;
  dispose(): void;
}
