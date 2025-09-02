const WORDS = [
  "JAVASCRIPT",
  "BROWSER",
  "SOCKET",
  "MODULE",
  "ASYNC",
  "PROMISE",
  "FUNCTION",
  "VARIABLE",
  "OBJECT",
  "PYTHON",
  "MONOLITH",
  "REACTIVE",
  "COMPILER",
  "BUNDLER",
  "PACKAGE",
  "REPOSITORY",
  "ITERATOR",
  "CLOSURE",
  "EVENT",
  "HANDLER",
  "NETWORK",
  "DATABASE",
  "STORAGE",
  "SERVICE",
  "WORKER",
  "OFFLINE",
  "SECURITY",
  "TOKEN",
  "SESSION",
  "REQUEST",
  "RESPONSE",
  "RENDER",
  "CANVAS",
  "VECTOR",
  "PIXEL",
  "MEMORY",
  "THREAD",
  "PROMPT",
  "CONTEXT",
  "FALLBACK",
];

export default {
  id: "hangman",
  async init(mount, ctx) {
    const link = document.createElement("link");
    link.rel = "stylesheet";
    link.href = "/games/hangman/styles.css";
    document.head.appendChild(link);
    const root = document.createElement("div");
    root.className = "game-hang";
    const hud = document.createElement("div");
    hud.className = "hud";
    const msg = document.createElement("div");
    msg.className = "msg";
    msg.textContent = "Guess the word";
    const resetBtn = document.createElement("button");
    resetBtn.className = "btn";
    resetBtn.textContent = "New";
    hud.append(msg, resetBtn);
    const stage = document.createElement("div");
    stage.className = "stage";
    const figure = document.createElement("div");
    figure.className = "figure";
    const wordEl = document.createElement("div");
    wordEl.className = "word";
    const kb = document.createElement("div");
    kb.className = "kb";

    root.append(hud, stage);
    stage.append(figure, el("div", {}, [wordEl, kb]));
    mount.innerHTML = "";
    mount.append(root);

    let word = "",
      guessed = new Set(),
      wrong = 0,
      over = false;
    function pick() {
      word = WORDS[Math.floor(Math.random() * WORDS.length)];
      guessed.clear();
      wrong = 0;
      over = false;
    }
    function drawFigure() {
      figure.innerHTML = "";
      // gallows
      const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
      svg.setAttribute("viewBox", "0 0 200 180");
      svg.style.width = "100%";
      svg.style.height = "220px";
      svg.innerHTML = `
    <g stroke="#ffd16a" stroke-width="6" fill="none" stroke-linecap="round">
      <path d="M30 170h130M60 170V20h80M140 20v20" />
      ${wrong > 0 ? '<circle cx="140" cy="60" r="16" fill="#ffd16a"/>' : ""}
      ${wrong > 1 ? '<path d="M140 76v44"/>' : ""}
      ${wrong > 2 ? '<path d="M140 90l-16 18"/>' : ""}
      ${wrong > 3 ? '<path d="M140 90l16 18"/>' : ""}
      ${wrong > 4 ? '<path d="M140 120l-16 26"/>' : ""}
      ${wrong > 5 ? '<path d="M140 120l16 26"/>' : ""}
    </g>`;
      figure.appendChild(svg);
    }
    function drawWord() {
      wordEl.innerHTML = "";
      for (const ch of word) {
        const span = document.createElement("span");
        span.textContent = guessed.has(ch) ? ch : " _ ";
        wordEl.appendChild(span);
      }
    }
    function drawKb() {
      kb.innerHTML = "";
      for (let i = 65; i <= 90; i++) {
        const ch = String.fromCharCode(i);
        const b = document.createElement("button");
        b.className = "btn ghost";
        b.textContent = ch;
        if (guessed.has(ch)) {
          b.disabled = true;
        }
        b.addEventListener("click", () => press(ch));
        kb.appendChild(b);
      }
    }
    function press(ch) {
      if (over) return;
      if (word.includes(ch)) {
        guessed.add(ch);
        ctx.audio.play("ok");
      } else {
        wrong++;
        ctx.audio.play("error");
      }
      drawWord();
      drawFigure();
      drawKb();
      check();
    }
    function check() {
      const all = [...new Set(word.split(""))].every((c) => guessed.has(c));
      if (all) win();
      if (wrong >= 6) lose();
    }
    function win() {
      over = true;
      msg.textContent = "You win!";
      ctx.audio.play("win");
      const best = ctx.storage.get("hangman:best", 0);
      ctx.storage.set("hangman:best", best + 1);
      ctx.onScore("hangman", best + 1);
    }
    function lose() {
      over = true;
      msg.textContent = `You lose — word was ${word}`;
      ctx.audio.play("lose");
    }
    function newGame() {
      pick();
      msg.textContent = "Guess the word";
      drawFigure();
      drawWord();
      drawKb();
      over = false;
    }
    resetBtn.addEventListener("click", newGame);

    // keyboard input
    function onKey(e) {
      const c = e.key.toUpperCase();
      if (c >= "A" && c <= "Z") press(c);
    }
    addEventListener("keydown", onKey);

    newGame();

    return {
      destroy() {
        removeEventListener("keydown", onKey);
        link.remove();
      },
      restart: newGame,
    };
  },
};
