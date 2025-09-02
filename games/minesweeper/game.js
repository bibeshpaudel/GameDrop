function makeBoard(w, h, mines, safeX, safeY) {
  const board = Array.from({ length: h }, (_, y) =>
    Array.from({ length: w }, (_, x) => ({
      x,
      y,
      m: false,
      r: false,
      f: false,
      n: 0,
    }))
  );

  // place mines avoiding first click cell and neighbors
  const cells = [];
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const dx = Math.abs(x - safeX),
        dy = Math.abs(y - safeY);
      if (dx <= 1 && dy <= 1) continue;
      cells.push([x, y]);
    }
  }
  shuffle(cells);

  for (let i = 0; i < mines; i++) {
    const [x, y] = cells[i];
    board[y][x].m = true;
  }

  // count neighboring mines
  const dirs = [-1, 0, 1];
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const c = board[y][x];
      c.n = dirs
        .flatMap((dy) => dirs.map((dx) => [dx, dy]))
        .filter(([dx, dy]) => !(dx === 0 && dy === 0))
        .map(([dx, dy]) => board[y + dy]?.[x + dx])
        .filter(Boolean)
        .filter((v) => v.m).length;
    }
  }

  return board;
}

function shuffle(a) {
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

export default {
  id: "minesweeper",
  async init(mount, ctx) {
    const link = document.createElement("link");
    link.rel = "stylesheet";
    link.href = "/games/minesweeper/styles.css";
    document.head.appendChild(link);

    const root = document.createElement("div");
    root.className = "game-mines";

    const toolbar = document.createElement("div");
    toolbar.className = "toolbar";

    const status = document.createElement("div");
    status.textContent = "🙂";

    const timer = document.createElement("div");
    timer.textContent = "00:00";
    timer.className = "kbd";

    const select = document.createElement("select");
    ["Easy", "Medium", "Hard"].forEach((n, i) => {
      const o = document.createElement("option");
      o.value = ["e", "m", "h"][i];
      o.textContent = n;
      select.appendChild(o);
    });

    const resetBtn = document.createElement("button");
    resetBtn.className = "btn";
    resetBtn.textContent = "New";

    toolbar.append(status, timer, select, resetBtn);

    const boardWrap = document.createElement("div");
    boardWrap.className = "board";

    mount.innerHTML = "";
    root.append(toolbar, boardWrap);
    mount.append(root);

    let W = 9,
      H = 9,
      M = 10;
    function applyDiff(v) {
      if (v === "e") {
        W = 9;
        H = 9;
        M = 10;
      } else if (v === "m") {
        W = 16;
        H = 16;
        M = 40;
      } else if (v === "h") {
        W = 30;
        H = 16;
        M = 99;
      }
    }
    applyDiff(select.value);

    let board = null,
      started = false,
      over = false,
      t0 = 0,
      timerId = null,
      revealedCount = 0;
    let safeX = null,
      safeY = null;

    function startTimer() {
      t0 = Date.now();
      clearInterval(timerId);
      timerId = setInterval(() => {
        timer.textContent = timeStr((Date.now() - t0) / 1000);
      }, 1000);
    }
    function stopTimer() {
      clearInterval(timerId);
      timerId = null;
    }

    function timeStr(s) {
      s = Math.floor(s);
      const m = String(Math.floor(s / 60)).padStart(2, "0");
      const ss = String(s % 60).padStart(2, "0");
      return `${m}:${ss}`;
    }

    function render() {
      boardWrap.innerHTML = "";
      const g = document.createElement("div");
      for (let y = 0; y < H; y++) {
        const row = document.createElement("div");
        row.className = "row";
        for (let x = 0; x < W; x++) {
          const c = board[y][x];
          const cell = document.createElement("div");
          cell.className = "cell";
          cell.dataset.x = x;
          cell.dataset.y = y;
          if (c.r) {
            cell.classList.add("revealed");
            if (c.m) cell.classList.add("mine");
            else if (c.n > 0) {
              cell.classList.add("n" + c.n);
              cell.textContent = c.n;
            }
          }
          if (c.f && !c.r) cell.classList.add("flag");

          cell.addEventListener("click", onClick);
          cell.addEventListener("contextmenu", onFlag);

          // touch long-press => flag
          let tpress = null;
          cell.addEventListener(
            "touchstart",
            (e) => {
              tpress = setTimeout(() => {
                onFlag(e);
              }, 420);
            },
            { passive: true }
          );
          cell.addEventListener("touchend", (e) => {
            clearTimeout(tpress);
          });

          row.appendChild(cell);
        }
        g.appendChild(row);
      }
      boardWrap.appendChild(g);
    }

    function onClick(e) {
      e.preventDefault();
      const x = +e.currentTarget.dataset.x;
      const y = +e.currentTarget.dataset.y;
      if (over) return;
      if (!started) {
        safeX = x;
        safeY = y;
        board = makeBoard(W, H, M, x, y);
        started = true;
        startTimer();
      }
      const c = board[y][x];
      if (c.r || c.f) return;
      if (c.m) {
        revealMines();
        gameOver(false);
        return;
      }
      floodReveal(x, y);
      render();
      checkWin();
      ctx.audio.play("reveal");
    }

    function onFlag(e) {
      e.preventDefault();
      const x = +e.currentTarget.dataset.x;
      const y = +e.currentTarget.dataset.y;
      const c = board[y][x];
      if (c.r) return;
      c.f = !c.f;
      render();
      ctx.audio.play("tick");
    }

    function floodReveal(x, y) {
      const q = [[x, y]];
      while (q.length) {
        const [cx, cy] = q.shift();
        const c = board[cy]?.[cx];
        if (!c || c.r || c.f) continue;
        c.r = true;
        revealedCount++;
        if (c.n === 0) {
          for (let dy = -1; dy <= 1; dy++) {
            for (let dx = -1; dx <= 1; dx++) {
              if (dx === 0 && dy === 0) continue;
              const nx = cx + dx,
                ny = cy + dy;
              if (board[ny]?.[nx] && !board[ny][nx].r && !board[ny][nx].m) {
                q.push([nx, ny]);
              }
            }
          }
        }
      }
    }

    function revealMines() {
      for (let y = 0; y < H; y++) {
        for (let x = 0; x < W; x++) {
          if (board[y][x].m) board[y][x].r = true;
        }
      }
      render();
    }

    function checkWin() {
      const totalSafe = W * H - M;
      if (revealedCount >= totalSafe) {
        gameOver(true);
      }
    }

    function gameOver(win) {
      over = true;
      stopTimer();
      status.textContent = win ? "🏆" : "💥";
      ctx.audio.play(win ? "win" : "lose");
      const sec = Math.floor((Date.now() - t0) / 1000);
      if (win) {
        const best = ctx.storage.get("minesweeper:bestTime", null);
        if (!best || sec < best) ctx.storage.set("minesweeper:bestTime", sec);
        ctx.onScore("minesweeper", sec);
      }
    }

    function newGame() {
      started = false;
      over = false;
      revealedCount = 0;
      stopTimer();
      board = Array.from({ length: H }, (_, y) =>
        Array.from({ length: W }, (_, x) => ({
          x,
          y,
          m: false,
          r: false,
          f: false,
          n: 0,
        }))
      );
      status.textContent = "🙂";
      timer.textContent = "00:00";
      render();
    }

    select.addEventListener("change", (e) => {
      applyDiff(e.target.value);
      newGame();
    });
    resetBtn.addEventListener("click", newGame);
    newGame();

    return {
      destroy() {
        link.remove();
      },
      restart: newGame,
    };
  },
};
