import { World } from './physics/world';
import { WebGL2Renderer } from './rendering/webgl2-renderer';
import './style.css';

const canvas = document.querySelector<HTMLCanvasElement>('#simulation');
if (!canvas) throw new Error('Simulation canvas was not found.');

const world = new World({ width: 960, height: 540 });
world.addBody({ position: { x: 180, y: 180 }, velocity: { x: 150, y: 105 }, radius: 28, color: { r: 0.25, g: 0.78, b: 1 } });
world.addBody({ position: { x: 530, y: 260 }, velocity: { x: -120, y: 70 }, radius: 48, color: { r: 1, g: 0.45, b: 0.45 } });
world.addBody({ position: { x: 770, y: 390 }, velocity: { x: -90, y: -140 }, radius: 35, color: { r: 0.68, g: 0.54, b: 1 } });

const renderer = new WebGL2Renderer(canvas);
let previousTime = performance.now();

const frame = (time: number): void => {
  world.step((time - previousTime) / 1000);
  previousTime = time;
  renderer.render(world.getState());
  requestAnimationFrame(frame);
};

requestAnimationFrame(frame);
