const Snake = (() => {
  const GRID = 22,
    CELL = 18; // will scale to canvas size; logic in grid units
  const SPEED_INIT = 7;
  const KEY_MAP = {
    ArrowUp: [0, -1],
    ArrowDown: [0, 1],
    ArrowLeft: [-1, 0],
    ArrowRight: [1, 0],
    w: [0, -1],
    s: [0, 1],
    a: [-1, 0],
    d: [1, 0],
  };

  function randCell() {
    return Math.floor(Math.random() * GRID);
  }

  function createState() {
    const snake = [{ x: Math.floor(GRID / 2), y: Math.floor(GRID / 2) }];
    let dir = { x: 1, y: 0 },
      pendingDir = null;
    let food = spawnFood(snake);
    let score = 0,
      speed = SPEED_INIT,
      over = false,
      tick = 0;
    return { snake, dir, pendingDir, food, score, speed, over, tick };
  }
  function spawnFood(snake) {
    while (true) {
      const f = { x: randCell(), y: randCell() };
      if (!snake.some((s) => s.x === f.x && s.y === f.y)) return f;
    }
  }
  function step(state) {
    if (state.over) return;
    state.tick++;
    if (state.pendingDir) {
      state.dir = state.pendingDir;
      state.pendingDir = null;
    }
    const head = {
      x: state.snake[0].x + state.dir.x,
      y: state.snake[0].y + state.dir.y,
    };
    // wrap
    head.x = (head.x + GRID) % GRID;
    head.y = (head.y + GRID) % GRID;
    if (state.snake.some((s) => s.x === head.x && s.y === head.y)) {
      state.over = true;
      return;
    }
    state.snake.unshift(head);
    if (head.x === state.food.x && head.y === state.food.y) {
      state.score += 10;
      state.food = spawnFood(state.snake); // grow
      if (state.tick % 20 === 0) state.speed = Math.min(16, state.speed + 0.5);
      return "eat";
    } else {
      state.snake.pop();
    }
  }
  return { createState, step, GRID };
})();

export default {
  id: "snake",
  async init(mount, ctx) {
    const styles = document.createElement("link");
    styles.rel = "stylesheet";
    styles.href = "/games/snake/styles.css";
    document.head.appendChild(styles);

    const root = document.createElement("div");
    root.className = "game-snake";
    const hud = document.createElement("div");
    hud.className = "hud";
    const scoreEl = document.createElement("span");
    scoreEl.className = "stat";
    const bestEl = document.createElement("span");
    bestEl.className = "stat";
    const ctrls = document.createElement("div");
    ctrls.className = "ctrls";
    const restartBtn = document.createElement("button");
    restartBtn.className = "btn";
    restartBtn.textContent = "Restart";
    const pauseBtn = document.createElement("button");
    pauseBtn.className = "btn ghost";
    pauseBtn.textContent = "Pause";
    ctrls.append(restartBtn, pauseBtn);
    hud.append(scoreEl, bestEl, ctrls);

    const canvas = document.createElement("canvas");
    const dpr = Math.max(1, window.devicePixelRatio || 1);
    let sizePx;
    function resize() {
      const w = mount.clientWidth - 4;
      sizePx = Math.min(w, 640);
      canvas.width = sizePx * dpr;
      canvas.height = sizePx * dpr;
      canvas.style.width = `${sizePx}px`;
      canvas.style.height = `${sizePx}px`;
      ctx2.scale(dpr, dpr);
      draw();
    }

    root.append(hud, canvas);
    mount.innerHTML = "";
    mount.appendChild(root);

    const ctx2 = canvas.getContext("2d");
    let state = null,
      raf = null,
      last = 0,
      paused = false;
    const keyHandler = (e) => {
      const m = Snake;
      const k = e.key;
      if (k === " ") {
        paused = !paused;
        e.preventDefault();
        return;
      }
      if (!KEY_MAP[k]) return;
      const [dx, dy] = KEY_MAP[k];
      // Prevent reverse
      if (state && (dx !== -state.dir.x || dy !== -state.dir.y)) {
        state.pendingDir = { x: dx, y: dy };
      }
      e.preventDefault();
    };

    function update(t) {
      raf = requestAnimationFrame(update);
      const dt = (t - last) / 1000;
      last = t;
      if (!state || paused || state.over) return;
      const interval = 1 / state.speed;
      state._acc = (state._acc || 0) + dt;
      if (state._acc >= interval) {
        state._acc = 0;
        const ev = Snake.step(state);
        if (ev === "eat") ctx.audio.play("eat");
        saveState();
        draw();
        if (state.over) onGameOver();
      }
    }

    function draw() {
      const N = Snake.GRID;
      const pad = 14;
      const size = Math.min(canvas.clientWidth, canvas.clientHeight);
      const cell = (size - pad * 2) / N;
      ctx2.setTransform(1, 0, 0, 1, 0, 0);
      ctx2.clearRect(0, 0, canvas.width, canvas.height);
      ctx2.save();
      ctx2.translate(pad, pad);

      // grid
      ctx2.fillStyle = "#0f121a";
      ctx2.fillRect(0, 0, cell * N, cell * N);
      ctx2.strokeStyle = "rgba(255,255,255,0.04)";
      for (let i = 0; i <= N; i++) {
        ctx2.beginPath();
        ctx2.moveTo(i * cell, 0);
        ctx2.lineTo(i * cell, cell * N);
        ctx2.stroke();
        ctx2.beginPath();
        ctx2.moveTo(0, i * cell);
        ctx2.lineTo(cell * N, i * cell);
        ctx2.stroke();
      }

      // snake
      ctx2.fillStyle = "#6cf06c";
      state.snake.forEach((s, i) => {
        const r = i === 0 ? 6 : 4;
        roundRect(ctx2, s.x * cell + 1, s.y * cell + 1, cell - 2, cell - 2, r);
        ctx2.fill();
      });

      // food
      ctx2.fillStyle = "#45c0ff";
      const f = state.food;
      roundRect(ctx2, f.x * cell + 4, f.y * cell + 4, cell - 8, cell - 8, 6);
      ctx2.fill();

      ctx2.restore();
      scoreEl.textContent = `Score: ${state.score}`;
      const hi = getHighScore();
      bestEl.textContent = `Best: ${hi}`;
    }

    function roundRect(ctx, x, y, w, h, r) {
      ctx.beginPath();
      ctx.moveTo(x + r, y);
      ctx.arcTo(x + w, y, x + w, y + h, r);
      ctx.arcTo(x + w, y + h, x, y + h, r);
      ctx.arcTo(x, y + h, x, y, r);
      ctx.arcTo(x, y, x + w, y, r);
      ctx.closePath();
    }

    function getHighScore() {
      return ctx.storage.get("snake:highScore", 0);
    }
    function setHighScore(v) {
      ctx.storage.set("snake:highScore", v);
    }

    function saveState() {
      ctx.storage.set("snake:state", {
        s: state.snake,
        d: state.dir,
        f: state.food,
        sc: state.score,
        sp: state.speed,
        o: state.over,
      });
    }
    function restoreState() {
      const st = ctx.storage.get("snake:state", null);
      if (!st) return false;
      state = Snake.createState();
      state.snake = st.s;
      state.dir = st.d;
      state.food = st.f;
      state.score = st.sc;
      state.speed = st.sp;
      state.over = st.o;
      return true;
    }

    function onGameOver() {
      ctx.audio.play("lose");
      const hi = getHighScore();
      if (state.score > hi) setHighScore(state.score);
      ctx.onScore("snake", state.score);
    }

    function restart() {
      state = Snake.createState();
      paused = false;
      last = performance.now();
      draw();
      saveState();
    }

    const ctxDoc = {
      audio: ctx.audio,
      storage: ctx.storage,
      onScore: ctx.onScore,
    };
    const booted = restoreState();
    if (!booted) restart();
    addEventListener("keydown", keyHandler);
    resize();
    addEventListener("resize", resize);
    raf = requestAnimationFrame(update);

    restartBtn.addEventListener("click", restart);
    pauseBtn.addEventListener("click", () => {
      paused = !paused;
      pauseBtn.textContent = paused ? "Resume" : "Pause";
    });

    return {
      destroy() {
        cancelAnimationFrame(raf);
        removeEventListener("keydown", keyHandler);
        removeEventListener("resize", resize);
        styles.remove();
      },
      restart,
    };
  },
};

const KEY_MAP = {
  ArrowUp: [0, -1],
  ArrowDown: [0, 1],
  ArrowLeft: [-1, 0],
  ArrowRight: [1, 0],
  w: [0, -1],
  s: [0, 1],
  a: [-1, 0],
  d: [1, 0],
};
