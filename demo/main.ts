import { restore, serialize, WebGL2Renderer, World } from "../src/index";
import type { Color } from "../src/index";
import "./styles.css";

const WORLD_WIDTH = 960;
const WORLD_HEIGHT = 540;
const STORAGE_KEY = "physics-engine-demo-snapshot";

const canvas = required<HTMLCanvasElement>("#simulation");
const form = required<HTMLFormElement>("#body-form");
const submitButton = required<HTMLButtonElement>("#submit-body");
const pauseButton = required<HTMLButtonElement>("#pause");
const bodyCount = required<HTMLElement>("#body-count");
const bodyList = required<HTMLUListElement>("#body-list");
const renderer = new WebGL2Renderer(canvas);
let world = new World({ width: WORLD_WIDTH, height: WORLD_HEIGHT });
let paused = false;
let previousTime = performance.now();

world.addBody({
  position: { x: 190, y: 165 },
  velocity: { x: 160, y: 100 },
  radius: 28,
  color: hexToColor("#62c6ff"),
});
world.addBody({
  position: { x: 690, y: 345 },
  velocity: { x: -120, y: -130 },
  radius: 42,
  color: hexToColor("#fc8d62"),
});

form.addEventListener("submit", (event) => {
  event.preventDefault();
  const values = new FormData(form);
  const radius = numberField(values, "radius");
  const x = numberField(values, "x");
  const y = numberField(values, "y");
  const speed = numberField(values, "speed");
  const angle = (numberField(values, "angle") * Math.PI) / 180;
  if (
    x - radius < 0 ||
    x + radius > WORLD_WIDTH ||
    y - radius < 0 ||
    y + radius > WORLD_HEIGHT
  ) {
    window.alert("Круг целиком должен находиться внутри игровой области.");
    return;
  }
  world.addBody({
    position: { x, y },
    velocity: { x: Math.cos(angle) * speed, y: Math.sin(angle) * speed },
    radius,
    color: hexToColor(String(values.get("color"))),
  });
  refreshBodyList();
});

pauseButton.addEventListener("click", () => {
  paused = !paused;
  pauseButton.textContent = paused ? "Продолжить" : "Пауза";
  previousTime = performance.now();
});

required<HTMLButtonElement>("#clear").addEventListener("click", () => {
  world.clear();
  refreshBodyList();
});

required<HTMLButtonElement>("#save").addEventListener("click", () => {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(serialize(world)));
});

required<HTMLButtonElement>("#restore").addEventListener("click", () => {
  const value = localStorage.getItem(STORAGE_KEY);
  if (!value) return;
  try {
    world = restore(JSON.parse(value));
    refreshBodyList();
  } catch {
    window.alert("Сохранённое состояние повреждено.");
  }
});

bodyList.addEventListener("click", (event) => {
  const target = event.target;
  if (!(target instanceof HTMLButtonElement)) return;
  const id = target.dataset.id;
  if (!id) return;
  world.removeBody(id);
  refreshBodyList();
});

const frame = (time: number): void => {
  const deltaSeconds = Math.max(0, (time - previousTime) / 1000);
  if (!paused) world.step(deltaSeconds);
  previousTime = time;
  renderer.render(world.getState());
  requestAnimationFrame(frame);
};

const refreshBodyList = (): void => {
  const bodies = world.getState().bodies;
  bodyCount.textContent = String(bodies.length);
  bodyList.replaceChildren(
    ...bodies.map((body) => {
      const item = document.createElement("li");
      item.innerHTML = `<span><b>${body.id}</b><small>r ${body.radius}, v ${Math.round(Math.hypot(body.velocity.x, body.velocity.y))}</small></span>`;
      const remove = document.createElement("button");
      remove.type = "button";
      remove.textContent = "Удалить";
      remove.dataset.id = body.id;
      item.append(remove);
      return item;
    }),
  );
  submitButton.textContent = "Добавить тело";
};

function required<T extends Element>(selector: string): T {
  const element = document.querySelector<T>(selector);
  if (!element) throw new Error(`Element ${selector} was not found.`);
  return element;
}

function numberField(values: FormData, name: string): number {
  const value = Number(values.get(name));
  if (!Number.isFinite(value)) throw new TypeError(`Invalid ${name} value.`);
  return value;
}

function hexToColor(value: string): Color {
  const parsed = Number.parseInt(value.slice(1), 16);
  return {
    r: ((parsed >> 16) & 255) / 255,
    g: ((parsed >> 8) & 255) / 255,
    b: (parsed & 255) / 255,
  };
}

refreshBodyList();
requestAnimationFrame(frame);
