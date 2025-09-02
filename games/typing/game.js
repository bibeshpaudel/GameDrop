const SAMPLE = [
  "The quick brown fox jumps over the lazy dog.",
  "JavaScript makes the web dynamic and interactive.",
  "Typing speed is measured in words per minute.",
  "Offline-first apps feel fast and dependable.",
  "Clean UI and great UX make products delightful.",
];

export default {
  id: "typing",
  async init(mount, ctx) {
    const link = document.createElement("link");
    link.rel = "stylesheet";
    link.href = "/games/typing/styles.css";
    document.head.appendChild(link);
    const root = document.createElement("div");
    root.className = "typing";
    const hud = document.createElement("div");
    hud.className = "hud";
    const stat = document.createElement("div");
    stat.className = "kbd";
    stat.textContent = "WPM: 0 | Acc: 100%";
    const resetBtn = document.createElement("button");
    resetBtn.className = "btn";
    resetBtn.textContent = "New";
    hud.append(stat, resetBtn);
    const area = document.createElement("div");
    area.className = "area";
    const textEl = document.createElement("div");
    textEl.className = "text";
    area.append(textEl);
    root.append(hud, area);
    mount.innerHTML = "";
    mount.append(root);

    let passage = SAMPLE[Math.floor(Math.random() * SAMPLE.length)];
    let idx = 0,
      start = 0,
      errors = 0,
      done = false;

    function render() {
      const before = passage.slice(0, idx);
      const after = passage.slice(idx + 1);
      const caret = `<span class="caret"></span>`;
      const cur = passage[idx] || "";
      textEl.innerHTML = `${wrapChars(before, true)}${
        cur ? `<span>${cur}</span>` : ""
      }${caret}${escape(after)}`;
    }
    function wrapChars(s, colored = false) {
      return s
        .split("")
        .map((ch, i) => {
          const ok = i >= idx - errors;
          return `<span class="${colored ? (ok ? "c" : "e") : ""}">${escape(
            ch
          )}</span>`;
        })
        .join("");
    }
    function escape(s) {
      return s.replace(
        /[&<>]/g,
        (m) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;" }[m])
      );
    }

    function onKey(e) {
      if (done) return;
      if (!start) start = Date.now();
      const expected = passage[idx];
      const ch = e.key;
      if (
        ch.length === 1 ||
        ch === "Enter" ||
        ch === "Backspace" ||
        ch === " "
      ) {
        e.preventDefault();
      }
      if (ch === expected) {
        idx++;
        ctx.audio.play("tick");
      } else {
        errors++;
        ctx.audio.play("error");
      }
      if (idx >= passage.length) finish();
      render();
      updateStats();
    }

    function updateStats() {
      const t = (Date.now() - (start || Date.now())) / 1000;
      const chars = Math.max(0, idx);
      const wpm = Math.round(chars / 5 / (t / 60) || 0);
      const acc = Math.max(
        0,
        Math.round(((chars - errors) / Math.max(1, chars)) * 100)
      );
      stat.textContent = `WPM: ${wpm} | Acc: ${acc}%`;
    }

    function finish() {
      done = true;
      ctx.audio.play("win");
      const t = (Date.now() - start) / 1000;
      const chars = passage.length;
      const wpm = Math.round(chars / 5 / (t / 60) || 0);
      const best = ctx.storage.get("typing:bestWPM", 0);
      if (wpm > best) ctx.storage.set("typing:bestWPM", wpm);
      const hist = ctx.storage.get("typing:history", []);
      hist.push(wpm);
      ctx.storage.set("typing:history", hist);
      ctx.onScore("typing", wpm);
    }

    function newTest() {
      passage = SAMPLE[Math.floor(Math.random() * SAMPLE.length)];
      idx = 0;
      start = 0;
      errors = 0;
      done = false;
      render();
      updateStats();
    }

    addEventListener("keydown", onKey);
    resetBtn.addEventListener("click", newTest);
    render();

    return {
      destroy() {
        removeEventListener("keydown", onKey);
        link.remove();
      },
      restart: newTest,
    };
  },
};
