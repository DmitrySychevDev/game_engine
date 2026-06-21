# 2D Physics Simulation Engine

TypeScript-пакет для симуляции кругов в прямоугольной области и отдельное демо. Физика и рендеринг реализованы без сторонних UI-, графических и физических движков.

## Запуск

Нужен Node.js 20+.

```bash
npm install
npm run dev          # запустить демо
```

Для production-сборки и тестов:

```bash
npm run build        # собрать npm-пакет в dist/
npm run build:demo   # собрать демо в demo-dist/
npm test
```

## Архитектура

- `src/` — содержимое npm-пакета; публичный API определён в `src/index.ts`.
- `src/physics` — независимая от браузера модель тел и мира. `World` обновляется фиксированным шагом `1/120` секунды, отражает тела от границ и разрешает упругие столкновения.
- `src/math` — минимальный набор типов и операций для векторной математики.
- `src/rendering` — WebGL 2 renderer. Круги рисуются instanced rendering: GPU получает параметры экземпляра, а fragment shader отсекает углы квадрата.
- `src/persistence` — внешний versioned JSON-контракт `SimulationSnapshot`, функции `serialize` и `restore` с валидацией входных данных.
- `demo/` — самостоятельное Vite-приложение: canvas, форма создания тел, управление паузой, удаление тел и сохранение в `localStorage`. Его UI не входит в публикуемый пакет.

## Использование пакета

```ts
import { WebGL2Renderer, World } from 'physics-simulation-engine';

const world = new World({ width: 960, height: 540 });
world.addBody({
  position: { x: 100, y: 100 },
  velocity: { x: 80, y: 20 },
  radius: 24,
});

const renderer = new WebGL2Renderer(canvas);
world.step(1 / 60);
renderer.render(world.getState());
```

## Публикация пакета

Перед публикацией обновите `name` и `version` в `package.json`.

```bash
npm run build       # создаёт ESM, CommonJS и TypeScript-типы в dist/
npm pack --dry-run  # показывает состав будущего пакета
npm publish          # публикует в настроенный npm-реестр
```

Команда `npm publish` также автоматически запускает сборку через `prepublishOnly`.

## Физическая модель

Масса вычисляется как площадь круга. Столкновения мгновенные и упругие, без гравитации, трения и continuous collision detection. После интеграции выполняется несколько итераций solver-а: он устраняет пересечения позиций и применяет импульс только к сближающимся телам.

Текущий broad phase — полный попарный перебор, поэтому решение подходит для десятков или сотен объектов. При росте числа тел следующим шагом будет spatial hash.
