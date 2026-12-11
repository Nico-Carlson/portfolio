"use strict";

(() => {
  const WIDTH = 180;
  const HEIGHT = 140;
  const SIZE = WIDTH * HEIGHT;
  const SAVE_KEY = "particle-field-scene-v1";
  const EMPTY = 0, SAND = 1, WATER = 2, LAVA = 3, STONE = 4, STEAM = 5;
  const SEED = 6, PLANT = 7, OIL = 8, FIRE = 9, SMOKE = 10, CONWAY = 11;
  const materialIds = { sand: SAND, water: WATER, lava: LAVA, stone: STONE, seed: SEED, plant: PLANT, oil: OIL, fire: FIRE, steam: STEAM, smoke: SMOKE, conway: CONWAY };
  const colors = [
    [23, 26, 29], [216, 179, 111], [79, 159, 211], [244, 99, 34], [77, 62, 70],
    [186, 202, 207], [161, 181, 82], [91, 157, 76], [65, 60, 42], [255, 116, 46],
    [112, 121, 124], [155, 204, 129],
  ];
  const canvas = document.querySelector("#world");
  const context = canvas.getContext("2d", { alpha: false });
  const image = context.createImageData(WIDTH, HEIGHT);
  const grid = new Uint8Array(SIZE);
  const boids = [];
  const ui = {
    brush: document.querySelector("#brush-size"),
    brushValue: document.querySelector("#brush-value"),
    speed: document.querySelector("#speed"),
    speedValue: document.querySelector("#speed-value"),
    zoom: document.querySelector("#zoom"),
    zoomValue: document.querySelector("#zoom-value"),
    pause: document.querySelector("#pause-button"),
    pauseIcon: document.querySelector("#pause-icon"),
    pauseLabel: document.querySelector("#pause-label"),
    runState: document.querySelector("#run-state"),
    count: document.querySelector("#particle-count"),
    status: document.querySelector("#status-message"),
    saved: document.querySelector("#saved-label"),
    canvasWrap: document.querySelector(".canvas-wrap"),
  };
  let selected = "sand";
  let paused = false;
  let pointerDown = false;
  let lastFrame = 0;
  let tick = 0;
  let conwayTick = 0;
  let changed = true;

  const index = (x, y) => y * WIDTH + x;
  const inBounds = (x, y) => x >= 0 && x < WIDTH && y >= 0 && y < HEIGHT;
  const get = (x, y) => inBounds(x, y) ? grid[index(x, y)] : STONE;
  const set = (x, y, value) => { if (inBounds(x, y)) grid[index(x, y)] = value; };
  const randomInt = (max) => Math.floor(Math.random() * max);

  function showMessage(message) {
    ui.status.textContent = message;
  }

  function resetScene() {
    grid.fill(EMPTY);
    boids.length = 0;
    for (let y = HEIGHT - 3; y < HEIGHT; y++) {
      for (let x = 0; x < WIDTH; x++) set(x, y, STONE);
    }

    for (let y = 93; y < HEIGHT - 3; y++) {
      set(58, y, STONE);
      set(81, y, STONE);
    }
    for (let x = 58; x <= 81; x++) set(x, HEIGHT - 12, STONE);
    for (let y = HEIGHT - 11; y < HEIGHT - 3; y++) for (let x = 59; x < 81; x++) set(x, y, WATER);

    for (let y = 105; y < HEIGHT - 3; y++) {
      set(124, y, STONE);
      set(158, y, STONE);
    }
    for (let x = 124; x <= 158; x++) set(x, HEIGHT - 10, STONE);
    for (let y = HEIGHT - 9; y < HEIGHT - 3; y++) for (let x = 125; x < 158; x++) set(x, y, LAVA);

    for (let y = 70; y < 91; y++) {
      const half = Math.floor((y - 69) * 0.85);
      for (let x = 22 - half; x <= 22 + half; x++) set(x, y, SAND);
    }
    for (let x = 93; x <= 109; x++) set(x, 119, STONE);
    set(101, 118, SEED);
    for (let y = 116; y >= 105; y--) set(101 + (y % 3 === 0 ? 1 : 0), y, PLANT);
    set(100, 79, CONWAY); set(101, 80, CONWAY); set(99, 81, CONWAY); set(100, 81, CONWAY); set(101, 81, CONWAY);
    for (let i = 0; i < 16; i++) spawnBoid(106 + randomInt(15), 35 + randomInt(25));
    for (let x = 33; x < 47; x += 2) set(x, 60 + randomInt(5), OIL);
    for (let i = 0; i < 8; i++) set(139 + randomInt(5), 107 + randomInt(4), FIRE);

    tick = 0;
    conwayTick = 0;
    changed = true;
    showMessage("Scene restored. Try drawing into the water basin or adding a new material.");
    render();
  }

  function spawnBoid(x, y) {
    if (boids.length >= 100) {
      showMessage("This scene already has 100 flocking agents.");
      return;
    }
    const angle = Math.random() * Math.PI * 2;
    boids.push({ x, y, vx: Math.cos(angle) * 0.65, vy: Math.sin(angle) * 0.65 });
  }

  function displaceable(material, target) {
    if (target === EMPTY || target === STEAM || target === SMOKE) return true;
    if (material === SAND || material === SEED) return target === WATER || target === OIL;
    if (material === WATER) return target === OIL;
    if (material === OIL) return target === WATER;
    if (material === LAVA) return target === OIL;
    return false;
  }

  function move(x, y, nx, ny, material) {
    if (!inBounds(nx, ny)) return false;
    const from = index(x, y), to = index(nx, ny);
    const target = grid[to];
    if (target === WATER && material === LAVA) {
      grid[from] = EMPTY;
      grid[to] = STONE;
      if (ny > 0 && grid[index(nx, ny - 1)] === EMPTY) grid[index(nx, ny - 1)] = STEAM;
      return true;
    }
    if (!displaceable(material, target)) return false;
    grid[to] = material;
    grid[from] = target;
    return true;
  }

  function tryFall(x, y, material, diagonal = true) {
    if (move(x, y, x, y + 1, material)) return true;
    const first = Math.random() < 0.5 ? -1 : 1;
    for (const dx of diagonal ? [first, -first] : []) {
      if (move(x, y, x + dx, y + 1, material)) return true;
    }
    return false;
  }

  function flowSideways(x, y, material, reach) {
    const dirs = Math.random() < 0.5 ? [-1, 1] : [1, -1];
    for (const direction of dirs) {
      for (let distance = 1; distance <= reach; distance++) {
        const nx = x + direction * distance;
        if (!inBounds(nx, y)) break;
        const target = get(nx, y);
        if (target !== EMPTY && target !== STEAM && target !== SMOKE) break;
        if (get(nx, y + 1) === EMPTY || get(nx, y + 1) === WATER || get(nx, y + 1) === OIL) continue;
        if (move(x, y, nx, y, material)) return true;
      }
    }
    return false;
  }

  function nearby(x, y, radius, value) {
    for (let dy = -radius; dy <= radius; dy++) {
      for (let dx = -radius; dx <= radius; dx++) {
        if (dx * dx + dy * dy <= radius * radius && get(x + dx, y + dy) === value) return true;
      }
    }
    return false;
  }

  function stepFallingMaterial(x, y, material) {
    if (material === SAND) {
      tryFall(x, y, material);
      return;
    }
    if (material === WATER) {
      if (!tryFall(x, y, material)) flowSideways(x, y, material, 3);
      return;
    }
    if (material === OIL) {
      if (get(x, y + 1) === WATER) {
        move(x, y, x, y + 1, material);
        return;
      }
      if (!tryFall(x, y, material)) flowSideways(x, y, material, 2);
      return;
    }
    if (material === LAVA) {
      if (nearby(x, y, 1, WATER)) {
        set(x, y, STONE);
        if (get(x, y - 1) === EMPTY) set(x, y - 1, STEAM);
        return;
      }
      if (tick % 2 === 0 && !tryFall(x, y, material)) flowSideways(x, y, material, 2);
      return;
    }
    if (material === SEED) {
      if (nearby(x, y, 1, WATER)) {
        set(x, y, PLANT);
        return;
      }
      tryFall(x, y, material);
      return;
    }
    if (material === PLANT) {
      if (tick % 9 === 0 && Math.random() < 0.22) {
        const direction = randomInt(2) ? 1 : -1;
        const growth = Math.random() < 0.55 ? [x, y - 1] : [x + direction, y];
        if (get(growth[0], growth[1]) === EMPTY && nearby(x, y, 2, WATER)) set(growth[0], growth[1], PLANT);
      }
      if (nearby(x, y, 1, FIRE) && Math.random() < 0.08) set(x, y, FIRE);
      return;
    }
    if (material === FIRE) {
      if (nearby(x, y, 1, PLANT) && Math.random() < 0.3) {
        for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) if (get(x + dx, y + dy) === PLANT && Math.random() < 0.25) set(x + dx, y + dy, FIRE);
      }
      if (nearby(x, y, 1, OIL) && Math.random() < 0.35) {
        for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) if (get(x + dx, y + dy) === OIL && Math.random() < 0.3) set(x + dx, y + dy, FIRE);
      }
      if (Math.random() < 0.12) set(x, y, SMOKE);
      else if (get(x, y - 1) === EMPTY && Math.random() < 0.35) move(x, y, x, y - 1, FIRE);
      return;
    }
    if (material === STEAM || material === SMOKE) {
      const chance = material === STEAM ? 0.025 : 0.055;
      if (Math.random() < chance) { set(x, y, EMPTY); return; }
      const dx = randomInt(3) - 1;
      if (get(x + dx, y - 1) === EMPTY) move(x, y, x + dx, y - 1, material);
      else if (get(x + dx, y) === EMPTY) move(x, y, x + dx, y, material);
    }
  }

  function stepConway() {
    const previous = grid.slice();
    for (let y = 1; y < HEIGHT - 1; y++) {
      for (let x = 1; x < WIDTH - 1; x++) {
        const i = index(x, y);
        if (previous[i] !== EMPTY && previous[i] !== CONWAY) continue;
        let neighbors = 0;
        for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
          if ((dx || dy) && previous[index(x + dx, y + dy)] === CONWAY) neighbors++;
        }
        if (previous[i] === CONWAY && (neighbors < 2 || neighbors > 3)) grid[i] = EMPTY;
        else if (previous[i] === EMPTY && neighbors === 3) grid[i] = CONWAY;
      }
    }
  }

  function updateBoids() {
    const snapshot = boids.map((boid) => ({ ...boid }));
    for (let i = boids.length - 1; i >= 0; i--) {
      const boid = boids[i];
      let alignX = 0, alignY = 0, centerX = 0, centerY = 0, separateX = 0, separateY = 0, neighbors = 0;
      for (let j = 0; j < snapshot.length; j++) {
        if (j === i) continue;
        const other = snapshot[j];
        const dx = boid.x - other.x, dy = boid.y - other.y;
        const d2 = dx * dx + dy * dy;
        if (d2 < 100) {
          alignX += other.vx; alignY += other.vy;
          centerX += other.x; centerY += other.y;
          neighbors++;
          if (d2 < 25 && d2 > 0) { separateX += dx / d2; separateY += dy / d2; }
        }
      }
      if (neighbors) {
        boid.vx += ((alignX / neighbors - boid.vx) * 0.025) + ((centerX / neighbors - boid.x) * 0.0015) + separateX * 0.08;
        boid.vy += ((alignY / neighbors - boid.vy) * 0.025) + ((centerY / neighbors - boid.y) * 0.0015) + separateY * 0.08;
      }
      const speed = Math.hypot(boid.vx, boid.vy) || 1;
      boid.vx = (boid.vx / speed) * Math.min(speed, 1.3);
      boid.vy = (boid.vy / speed) * Math.min(speed, 1.3);
      let nx = boid.x + boid.vx, ny = boid.y + boid.vy;
      if (nx < 1 || nx > WIDTH - 2 || get(Math.round(nx), Math.round(ny)) === STONE) { boid.vx *= -1; nx = boid.x + boid.vx; }
      if (ny < 1 || ny > HEIGHT - 5 || get(Math.round(nx), Math.round(ny)) === STONE) { boid.vy *= -1; ny = boid.y + boid.vy; }
      boid.x = Math.max(1, Math.min(WIDTH - 2, nx));
      boid.y = Math.max(1, Math.min(HEIGHT - 5, ny));
    }
  }

  function step() {
    tick++;
    const direction = Math.random() < 0.5 ? 1 : -1;
    for (let y = HEIGHT - 2; y >= 0; y--) {
      for (let n = 0; n < WIDTH; n++) {
        const x = direction === 1 ? n : WIDTH - n - 1;
        const material = get(x, y);
        if (material !== EMPTY && material !== STONE && material !== CONWAY && material !== STEAM && material !== SMOKE) {
          stepFallingMaterial(x, y, material);
        }
      }
    }
    for (let y = 0; y < HEIGHT; y++) {
      for (let x = 0; x < WIDTH; x++) {
        const material = get(x, y);
        if (material === STEAM || material === SMOKE) stepFallingMaterial(x, y, material);
      }
    }
    if (++conwayTick >= 8) { conwayTick = 0; stepConway(); }
    updateBoids();
    changed = true;
  }

  function render() {
    let particles = 0;
    for (let i = 0; i < SIZE; i++) {
      const material = grid[i];
      const color = colors[material] || colors[EMPTY];
      const pixel = i * 4;
      image.data[pixel] = color[0];
      image.data[pixel + 1] = color[1];
      image.data[pixel + 2] = color[2];
      image.data[pixel + 3] = 255;
      if (material !== EMPTY) particles++;
    }
    context.putImageData(image, 0, 0);
    context.fillStyle = "#e3f2cf";
    for (const boid of boids) {
      context.fillRect(Math.round(boid.x), Math.round(boid.y), 1, 1);
      particles++;
    }
    ui.count.textContent = `${particles.toLocaleString()} particle${particles === 1 ? "" : "s"}`;
    changed = false;
  }

  function frame(now) {
    requestAnimationFrame(frame);
    if (!paused && now - lastFrame >= Number(ui.speed.value)) {
      lastFrame = now;
      step();
    }
    if (changed) render();
  }

  function pointFromEvent(event) {
    const bounds = canvas.getBoundingClientRect();
    return {
      x: Math.floor((event.clientX - bounds.left) / bounds.width * WIDTH),
      y: Math.floor((event.clientY - bounds.top) / bounds.height * HEIGHT),
    };
  }

  function paintAt(x, y) {
    const radius = Number(ui.brush.value) - 1;
    const material = materialIds[selected];
    if (selected === "boid") {
      spawnBoid(x, y);
      changed = true;
      return;
    }
    for (let dy = -radius; dy <= radius; dy++) {
      for (let dx = -radius; dx <= radius; dx++) {
        if (dx * dx + dy * dy > radius * radius + 1) continue;
        const px = x + dx, py = y + dy;
        if (!inBounds(px, py)) continue;
        if (selected === "eraser") set(px, py, EMPTY);
        else set(px, py, material);
      }
    }
    if (selected === "eraser") {
      for (let i = boids.length - 1; i >= 0; i--) if (Math.hypot(boids[i].x - x, boids[i].y - y) <= radius + 1) boids.splice(i, 1);
    }
    changed = true;
  }

  canvas.addEventListener("pointerdown", (event) => {
    pointerDown = true;
    canvas.setPointerCapture(event.pointerId);
    const point = pointFromEvent(event);
    paintAt(point.x, point.y);
    event.preventDefault();
  });
  canvas.addEventListener("pointermove", (event) => {
    if (!pointerDown) return;
    const point = pointFromEvent(event);
    paintAt(point.x, point.y);
  });
  canvas.addEventListener("pointerup", () => { pointerDown = false; });
  canvas.addEventListener("pointercancel", () => { pointerDown = false; });

  document.querySelectorAll(".tool").forEach((button) => button.addEventListener("click", () => {
    selected = button.dataset.material;
    document.querySelectorAll(".tool").forEach((tool) => tool.classList.toggle("selected", tool === button));
    showMessage(`${button.getAttribute("aria-label")} selected. Click and drag in the world to paint.`);
  }));
  ui.brush.addEventListener("input", () => { ui.brushValue.textContent = ui.brush.value; });
  ui.speed.addEventListener("input", () => { ui.speedValue.textContent = `${ui.speed.value} ms`; });
  ui.zoom.addEventListener("input", () => {
    const zoom = Number(ui.zoom.value);
    ui.zoomValue.textContent = `${zoom}%`;
    canvas.style.width = `${zoom}%`;
    canvas.style.maxWidth = "none";
  });
  ui.pause.addEventListener("click", togglePause);
  document.querySelector("#clear-button").addEventListener("click", () => {
    grid.fill(EMPTY);
    boids.length = 0;
    changed = true;
    showMessage("World cleared. Choose a material and start a new scene.");
  });
  document.querySelector("#reset-button").addEventListener("click", resetScene);
  document.querySelector("#save-button").addEventListener("click", () => {
    try {
      localStorage.setItem(SAVE_KEY, JSON.stringify({ grid: Array.from(grid), boids }));
      ui.saved.textContent = "Saved just now";
      showMessage("Scene saved in this browser.");
    } catch (error) {
      console.error("Could not save particle scene.", error);
      showMessage("Could not save this scene. Check browser storage availability.");
    }
  });
  document.querySelector("#load-button").addEventListener("click", () => {
    try {
      const saved = localStorage.getItem(SAVE_KEY);
      if (!saved) { showMessage("There is no saved scene in this browser yet."); return; }
      const scene = JSON.parse(saved);
      if (!Array.isArray(scene.grid) || scene.grid.length !== SIZE || !scene.grid.every((value) => Number.isInteger(value) && value >= EMPTY && value <= CONWAY)) {
        throw new Error("Saved scene data is invalid.");
      }
      grid.set(scene.grid);
      boids.length = 0;
      if (Array.isArray(scene.boids)) {
        for (const item of scene.boids.slice(0, 100)) {
          if (Number.isFinite(item.x) && Number.isFinite(item.y) && Number.isFinite(item.vx) && Number.isFinite(item.vy)) boids.push({ x: item.x, y: item.y, vx: item.vx, vy: item.vy });
        }
      }
      changed = true;
      showMessage("Saved scene loaded.");
    } catch (error) {
      console.error("Could not load particle scene.", error);
      showMessage("Could not load the saved scene because its data is invalid.");
    }
  });

  function togglePause() {
    paused = !paused;
    ui.pauseLabel.textContent = paused ? "Resume" : "Pause";
    ui.pauseIcon.textContent = paused ? "▶" : "Ⅱ";
    ui.runState.textContent = paused ? "SIMULATION PAUSED" : "SIMULATION RUNNING";
    ui.runState.previousElementSibling.style.background = paused ? "#d0a962" : "#9dc87e";
    showMessage(paused ? "Paused. Your scene is waiting." : "Simulation resumed.");
  }

  document.addEventListener("keydown", (event) => {
    if (event.target instanceof HTMLInputElement) return;
    if (event.code === "Space") { event.preventDefault(); togglePause(); return; }
    const shortcuts = { "1": "sand", "2": "water", "3": "lava", "4": "stone", "5": "oil", "6": "seed", "7": "plant", "8": "fire", "9": "steam", "0": "smoke", e: "eraser" };
    const material = shortcuts[event.key.toLowerCase()];
    if (material) document.querySelector(`.tool[data-material="${material}"]`)?.click();
  });

  resetScene();
  requestAnimationFrame(frame);
})();
