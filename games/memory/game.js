const ICONS = [
  "🍒",
  "🍋",
  "🍇",
  "🍎",
  "🍉",
  "🍑",
  "🥝",
  "🍊",
  "🍓",
  "🍍",
  "🥥",
  "🥭",
  "🍐",
  "🍌",
  "🥑",
  "🫐",
];

export default {
  id: "memory",
  async init(mount, ctx) {
    const link = document.createElement("link");
    link.rel = "stylesheet";
    link.href = "/games/memory/styles.css";
    document.head.appendChild(link);
    const root = document.createElement("div");
    root.className = "game-memory";
    const toolbar = document.createElement("div");
    toolbar.className = "mem-toolbar";
    const timer = document.createElement("div");
    timer.className = "kbd";
    timer.textContent = "00:00";
    const resetBtn = document.createElement("button");
    resetBtn.className = "btn";
    resetBtn.textContent = "New";
    const grid = document.createElement("div");
    grid.className = "mem-grid";
    toolbar.append(timer, resetBtn);
    root.append(toolbar, grid);
    mount.innerHTML = "";
    mount.append(root);

    let cards = [],
      first = null,
      lock = false,
      matched = 0,
      t0 = 0,
      tId = null;

    function setup() {
      const pairs = shuffle(ICONS).slice(0, 8);
      cards = shuffle([...pairs, ...pairs]).map((v, i) => ({
        id: i,
        v,
        flipped: false,
        done: false,
      }));
      render();
      t0 = Date.now();
      clearInterval(tId);
      tId = setInterval(
        () => (timer.textContent = fmt((Date.now() - t0) / 1000)),
        1000
      );
    }
    function fmt(s) {
      s = Math.floor(s);
      return `${String(Math.floor(s / 60)).padStart(2, "0")}:${String(
        s % 60
      ).padStart(2, "0")}`;
    }

    function render() {
      grid.innerHTML = "";
      grid.style.gridTemplateColumns = "repeat(4, 1fr)";
      cards.forEach((c) => {
        const wrap = document.createElement("div");
        wrap.className = "card" + (c.flipped ? " flipped" : "");
        const inner = document.createElement("div");
        inner.className = "card-inner";
        const front = document.createElement("div");
        front.className = "card-face front";
        front.textContent = "🂠";
        const back = document.createElement("div");
        back.className = "card-face back";
        back.textContent = c.v;
        wrap.appendChild(inner);
        inner.append(front, back);
        wrap.addEventListener("click", () => flip(c));
        grid.appendChild(wrap);
      });
    }

    function flip(c) {
      if (lock || c.done || c.flipped) return;
      c.flipped = true;
      ctx.audio.play("flip");
      render();
      if (!first) {
        first = c;
        return;
      }
      // second
      lock = true;
      setTimeout(() => {
        const second = c;
        if (first.v === second.v) {
          first.done = second.done = true;
          matched += 2;
          ctx.audio.play("ok");
          if (matched === cards.length) win();
        } else {
          first.flipped = second.flipped = false;
          ctx.audio.play("error");
        }
        first = null;
        lock = false;
        render();
      }, 350);
    }

    function win() {
      clearInterval(tId);
      const sec = Math.floor((Date.now() - t0) / 1000);
      const best = ctx.storage.get("memory:bestTime", null);
      if (!best || sec < best) ctx.storage.set("memory:bestTime", sec);
      ctx.onScore("memory", sec);
      ctx.audio.play("win");
    }

    function shuffle(a) {
      for (let i = a.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [a[i], a[j]] = [a[j], a[i]];
      }
      return a;
    }

    resetBtn.addEventListener("click", setup);
    setup();

    return {
      destroy() {
        clearInterval(tId);
        link.remove();
      },
      restart: setup,
    };
  },
};
