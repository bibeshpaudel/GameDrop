const WORDS = [
  "ABOUT",
  "AFTER",
  "ALERT",
  "AGILE",
  "ALONG",
  "ARRAY",
  "BEACH",
  "BRAIN",
  "BRAVE",
  "CANDY",
  "CHAIR",
  "CLOUD",
  "CRANE",
  "DANCE",
  "DELTA",
  "DEBUG",
  "ELITE",
  "EVENT",
  "FAITH",
  "FLOOD",
  "FRAME",
  "GRAPE",
  "GREEN",
  "HAPPY",
  "HEART",
  "HOUSE",
  "INDEX",
  "INPUT",
  "LASER",
  "LEMON",
  "LIGHT",
  "MAGIC",
  "MANGO",
  "METAL",
  "MONEY",
  "NURSE",
  "OCEAN",
  "OLIVE",
  "PAINT",
  "PANEL",
  "PARTY",
  "PIXEL",
  "PLANT",
  "QUEEN",
  "QUERY",
  "RADIO",
  "REACT",
  "RHYME",
  "ROBOT",
  "ROUTE",
  "SCALE",
  "SCOPE",
  "SHEEP",
  "SNAKE",
  "SOLVE",
  "SPACE",
  "SPELL",
  "STACK",
  "STAGE",
  "STORY",
  "SUGAR",
  "TABLE",
  "TEACH",
  "TIGER",
  "TIMER",
  "TRAIL",
  "TRUST",
  "ULTRA",
  "UNION",
  "VALUE",
  "VAPOR",
  "VENOM",
  "VIDEO",
  "WATER",
  "WHEEL",
  "WOMAN",
  "WORLD",
  "WRITE",
  "XENON",
  "YIELD",
  "YOUTH",
  "ZEBRA",
];
const SOLUTIONS = WORDS; // same list as solutions for simplicity

export default {
  id: "wordle",
  async init(mount, ctx) {
    const link = document.createElement("link");
    link.rel = "stylesheet";
    link.href = "/games/wordle/styles.css";
    document.head.appendChild(link);
    const root = document.createElement("div");
    root.className = "wordle";
    const grid = document.createElement("div");
    grid.className = "grid";
    const kb = document.createElement("div");
    kb.className = "kb";

    for (let r = 0; r < 6; r++) {
      const row = document.createElement("div");
      row.className = "row";
      for (let c = 0; c < 5; c++) {
        const t = document.createElement("div");
        t.className = "tile";
        row.appendChild(t);
      }
      grid.appendChild(row);
    }
    root.append(grid, kb);
    mount.innerHTML = "";
    mount.append(root);

    // daily seed
    const day = Math.floor(Date.now() / (1000 * 60 * 60 * 24));
    const solution = SOLUTIONS[day % SOLUTIONS.length];
    let row = 0,
      col = 0,
      board = Array.from({ length: 6 }, () => Array(5).fill(""));
    let gameOver = false,
      streak = ctx.storage.get("wordle:streak", 0),
      bestStreak = ctx.storage.get("wordle:bestStreak", 0);

    function draw() {
      [...grid.children].forEach((r, ri) => {
        [...r.children].forEach((t, ci) => {
          t.textContent = board[ri][ci] || "";
          t.className = "tile";
          if (ri < row) {
            const guess = board[ri].join("");
            const s = score(guess, solution);
            if (s[ci] === 2) t.classList.add("c");
            if (s[ci] === 1) t.classList.add("p");
            if (s[ci] === 0) t.classList.add("w");
          }
        });
      });
    }
    function score(guess, sol) {
      const res = Array(5).fill(0); // 2 correct, 1 present, 0 wrong
      const used = Array(5).fill(false);
      for (let i = 0; i < 5; i++)
        if (guess[i] === sol[i]) {
          res[i] = 2;
          used[i] = true;
        }
      for (let i = 0; i < 5; i++)
        if (res[i] !== 2) {
          const idx = sol
            .split("")
            .findIndex((ch, j) => ch === guess[i] && !used[j]);
          if (idx > -1) {
            res[i] = 1;
            used[idx] = true;
          }
        }
      return res;
    }
    function enter() {
      if (gameOver) return;
      if (col < 5) return;
      const guess = board[row].join("");
      if (!WORDS.includes(guess)) {
        shakeRow(row);
        ctx.audio.play("error");
        return;
      }
      const s = score(guess, solution);
      row++;
      col = 0;
      draw();
      if (guess === solution) win();
      else if (row >= 6) lose();
      else ctx.audio.play("reveal");
    }
    function backspace() {
      if (col > 0) {
        board[row][col - 1] = "";
        col--;
        draw();
        ctx.audio.play("tick");
      }
    }
    function type(c) {
      if (gameOver) return;
      if (col < 5) {
        board[row][col] = c;
        col++;
        draw();
        ctx.audio.play("tick");
      }
    }

    function shakeRow(r) {
      const el = grid.children[r];
      el.style.transform = "translateX(-6px)";
      setTimeout(() => (el.style.transform = ""), 120);
    }

    function win() {
      ctx.audio.play("win");
      gameOver = true;
      streak++;
      bestStreak = Math.max(bestStreak, streak);
      ctx.storage.set("wordle:streak", streak);
      ctx.storage.set("wordle:bestStreak", bestStreak);
      ctx.onScore("wordle", streak);
    }
    function lose() {
      ctx.audio.play("lose");
      gameOver = true;
      streak = 0;
      ctx.storage.set("wordle:streak", 0);
    }

    // keyboard
    function onKey(e) {
      const k = e.key.toUpperCase();
      if (k === "ENTER") enter();
      else if (k === "BACKSPACE") backspace();
      else if (k >= "A" && k <= "Z" && k.length === 1) type(k);
    }
    addEventListener("keydown", onKey);

    // on-screen keyboard
    const rows = ["QWERTYUIOP", "ASDFGHJKL", "ZXCVBNM"];
    rows.forEach((r) => {
      const rowEl = document.createElement("div");
      rowEl.className = "row";
      [...r].forEach((ch) => {
        const b = document.createElement("button");
        b.className = "btn";
        b.textContent = ch;
        b.addEventListener("click", () => type(ch));
        rowEl.appendChild(b);
      });
      kb.appendChild(rowEl);
    });
    const enterBtn = document.createElement("button");
    enterBtn.className = "btn";
    enterBtn.textContent = "Enter";
    const delBtn = document.createElement("button");
    delBtn.className = "btn ghost";
    delBtn.textContent = "Del";
    const lastRow = document.createElement("div");
    lastRow.className = "row";
    lastRow.append(enterBtn, delBtn);
    kb.appendChild(lastRow);
    enterBtn.addEventListener("click", enter);
    delBtn.addEventListener("click", backspace);

    draw();
    return {
      destroy() {
        removeEventListener("keydown", onKey);
        link.remove();
      },
      restart() {
        location.reload();
      },
    };
  },
};
