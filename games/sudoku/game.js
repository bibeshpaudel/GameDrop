function clone(g) {
  return g.map((r) => r.slice());
}

function findEmpty(g) {
  for (let r = 0; r < 9; r++) {
    for (let c = 0; c < 9; c++) {
      if (g[r][c] === 0) return [r, c];
    }
  }
  return null;
}

function valid(g, r, c, n) {
  for (let i = 0; i < 9; i++) {
    if (g[r][i] === n || g[i][c] === n) return false;
  }
  const br = Math.floor(r / 3) * 3,
    bc = Math.floor(c / 3) * 3;
  for (let rr = 0; rr < 3; rr++) {
    for (let cc = 0; cc < 3; cc++) {
      if (g[br + rr][bc + cc] === n) return false;
    }
  }
  return true;
}

function solve(g) {
  const e = findEmpty(g);
  if (!e) return true;
  const [r, c] = e;
  for (let n = 1; n <= 9; n++) {
    if (valid(g, r, c, n)) {
      g[r][c] = n;
      if (solve(g)) return true;
      g[r][c] = 0;
    }
  }
  return false;
}

function genSolved() {
  const g = Array.from({ length: 9 }, () => Array(9).fill(0));
  const nums = [1, 2, 3, 4, 5, 6, 7, 8, 9];
  function fill(r = 0, c = 0) {
    if (r === 9) return true;
    const nr = c === 8 ? r + 1 : r;
    const nc = c === 8 ? 0 : c + 1;
    shuffle(nums);
    for (const n of nums) {
      if (valid(g, r, c, n)) {
        g[r][c] = n;
        if (fill(nr, nc)) return true;
        g[r][c] = 0;
      }
    }
    return false;
  }
  fill(0, 0);
  return g;
}

function hasUnique(g) {
  let count = 0;
  function helper() {
    if (count > 1) return false; // early exit if more than 1 solution found
    const e = findEmpty(g);
    if (!e) {
      count++;
      return count < 2;
    }
    const [r, c] = e;
    for (let n = 1; n <= 9; n++) {
      if (valid(g, r, c, n)) {
        g[r][c] = n;
        if (!helper()) return false;
        g[r][c] = 0;
      }
    }
    return true;
  }
  helper();
  return count === 1;
}

function makePuzzle(d = "m") {
  const solved = genSolved();
  const puzzle = clone(solved);
  let holes = d === "e" ? 40 : d === "h" ? 60 : 50;
  while (holes > 0) {
    const r = Math.floor(Math.random() * 9),
      c = Math.floor(Math.random() * 9);
    if (puzzle[r][c] !== 0) {
      const backup = puzzle[r][c];
      puzzle[r][c] = 0;
      const g = clone(puzzle);
      if (!hasUnique(g)) {
        puzzle[r][c] = backup;
        continue;
      }
      holes--;
    }
  }
  return { puzzle, solved };
}

function shuffle(a) {
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

export default {
  id: "sudoku",
  async init(mount, ctx) {
    const link = document.createElement("link");
    link.rel = "stylesheet";
    link.href = "/games/sudoku/styles.css";
    document.head.appendChild(link);

    const root = document.createElement("div");
    root.className = "game-sudoku";

    const toolbar = document.createElement("div");
    toolbar.className = "sud-toolbar";

    const diff = document.createElement("select");
    [
      ["Easy", "e"],
      ["Medium", "m"],
      ["Hard", "h"],
    ].forEach(([n, v]) => {
      const o = document.createElement("option");
      o.value = v;
      o.textContent = n;
      diff.appendChild(o);
    });

    const newBtn = document.createElement("button");
    newBtn.className = "btn";
    newBtn.textContent = "New";

    const timer = document.createElement("div");
    timer.className = "kbd";
    timer.textContent = "00:00";

    toolbar.append(diff, newBtn, timer);

    const gridEl = document.createElement("div");
    gridEl.className = "sud-grid";

    const panel = document.createElement("div");
    panel.className = "sud-panel";

    const noteToggle = document.createElement("button");
    noteToggle.className = "btn ghost";
    noteToggle.textContent = "Notes: Off";

    const del = document.createElement("button");
    del.className = "btn ghost";
    del.textContent = "Del";

    panel.append(
      noteToggle,
      del,
      ...[1, 2, 3, 4, 5, 6, 7, 8, 9].map((n) => {
        const b = document.createElement("button");
        b.className = "btn";
        b.textContent = n;
        b.addEventListener("click", () => input(n));
        return b;
      })
    );

    root.append(toolbar, gridEl, panel);
    mount.innerHTML = "";
    mount.append(root);

    let puzzle,
      solved,
      sel = null;
    let notes = Array.from({ length: 9 }, () =>
      Array.from({ length: 9 }, () => new Set())
    );

    let t0 = 0,
      tId = null,
      noteMode = false;

    function start(d = diff.value) {
      const s = makePuzzle(d);
      puzzle = s.puzzle;
      solved = s.solved;
      sel = null;
      notes = notes.map((row) => row.map(() => new Set()));
      render();
      t0 = Date.now();
      clearInterval(tId);
      tId = setInterval(() => {
        timer.textContent = fmt((Date.now() - t0) / 1000);
      }, 1000);
      ctx.audio.play("ok");
      ctx.storage.set("sudoku:current", {
        puzzle,
        solved,
        diff: d,
        t: Date.now(),
      });
    }

    function fmt(s) {
      s = Math.floor(s);
      return `${String(Math.floor(s / 60)).padStart(2, "0")}:${String(
        s % 60
      ).padStart(2, "0")}`;
    }

    function render() {
      gridEl.innerHTML = "";
      for (let r = 0; r < 9; r++)
        for (let c = 0; c < 9; c++) {
          const v = puzzle[r][c];
          const cell = document.createElement("div");
          cell.className = "sud-cell";
          cell.tabIndex = 0;
          if (v !== 0) {
            cell.textContent = v;
            cell.classList.add("prefilled");
          } else {
            if (notes[r][c]?.size) {
              const wrap = document.createElement("div");
              wrap.className = "sud-note";
              for (let i = 1; i <= 9; i++) {
                const d = document.createElement("div");
                d.textContent = notes[r][c].has(i) ? i : "";
                wrap.appendChild(d);
              }
              cell.appendChild(wrap);
            }
          }
          if (sel && sel[0] === r && sel[1] === c) cell.classList.add("sel");
          cell.addEventListener("click", () => {
            sel = [r, c];
            render();
          });
          gridEl.appendChild(cell);
        }
    }

    function input(n) {
      if (!sel) return;
      const [r, c] = sel;
      if (puzzle[r][c] !== 0) return; // can't change prefilled cells

      if (solved[r][c] === n) {
        puzzle[r][c] = n;
        notes[r][c].clear();
        ctx.audio.play("reveal");
      } else {
        if (noteMode) {
          if (notes[r][c].has(n)) notes[r][c].delete(n);
          else notes[r][c].add(n);
        } else {
          flash(gridEl);
          ctx.audio.play("error");
        }
      }
      render();
      checkWin();
      ctx.storage.set("sudoku:current", {
        puzzle,
        solved,
        diff: diff.value,
        t: Date.now(),
      });
    }

    function flash(el) {
      el.style.filter = "drop-shadow(0 0 14px #ff5c7a66)";
      setTimeout(() => (el.style.filter = ""), 140);
    }

    function checkWin() {
      for (let r = 0; r < 9; r++) {
        for (let c = 0; c < 9; c++) {
          if (puzzle[r][c] === 0) return;
        }
      }
      // win condition
      clearInterval(tId);
      const sec = Math.floor((Date.now() - t0) / 1000);
      const best = ctx.storage.get("sudoku:bestTime", null);
      if (!best || sec < best) ctx.storage.set("sudoku:bestTime", sec);
      ctx.onScore("sudoku", sec);
      ctx.audio.play("win");
    }

    noteToggle.addEventListener("click", () => {
      noteMode = !noteMode;
      noteToggle.textContent = `Notes: ${noteMode ? "On" : "Off"}`;
    });

    del.addEventListener("click", () => {
      if (!sel) return;
      const [r, c] = sel;
      if (puzzle[r][c] !== 0) {
        puzzle[r][c] = 0;
        notes[r][c].clear();
        render();
      }
    });

    newBtn.addEventListener("click", () => start(diff.value));

    start(diff.value);

    return {
      destroy() {
        clearInterval(tId);
        link.remove();
      },
      restart() {
        start(diff.value);
      },
    };
  },
};
