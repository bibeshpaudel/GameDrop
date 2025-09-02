// Small utilities: storage, events, audio, modal, profile aggregator, helpers

export const ns = "retroPortal";

export const storage = {
  get(key, def = null) {
    try {
      const raw = localStorage.getItem(`${ns}:${key}`);
      return raw ? JSON.parse(raw) : def;
    } catch {
      return def;
    }
  },
  set(key, val) {
    try {
      localStorage.setItem(`${ns}:${key}`, JSON.stringify(val));
    } catch {}
  },
  del(key) {
    try {
      localStorage.removeItem(`${ns}:${key}`);
    } catch {}
  },
  keys() {
    return Object.keys(localStorage).filter((k) => k.startsWith(`${ns}:`));
  },
  clearAll() {
    for (const k of storage.keys()) localStorage.removeItem(k);
  },
};

export const eventBus = (() => {
  const map = new Map();
  return {
    on(type, fn) {
      if (!map.has(type)) map.set(type, new Set());
      map.get(type).add(fn);
      return () => map.get(type)?.delete(fn);
    },
    emit(type, payload) {
      map.get(type)?.forEach((fn) => fn(payload));
    },
  };
})();

// Lightweight audio manager using WebAudio oscillators (no external files)
export const audio = (() => {
  let ctx;
  let muted = storage.get("muted", false);
  const ensure = () => {
    if (!ctx) {
      try {
        ctx = new (window.AudioContext || window.webkitAudioContext)();
      } catch {}
    }
  };
  const now = () => ctx?.currentTime || 0;
  const beep = (freq = 440, dur = 0.08, type = "square", vol = 0.12) => {
    if (muted) return;
    ensure();
    if (!ctx) return;
    const o = ctx.createOscillator();
    const g = ctx.createGain();
    o.type = type;
    o.frequency.value = freq;
    g.gain.value = vol;
    o.connect(g).connect(ctx.destination);
    o.start();
    o.stop(now() + dur);
  };
  const sequence = (steps) => {
    if (muted) return;
    ensure();
    if (!ctx) return;
    let t = now();
    steps.forEach(
      ([freq, dur = 0.08, gap = 0.02, type = "square", vol = 0.12]) => {
        const o = ctx.createOscillator();
        const g = ctx.createGain();
        o.type = type;
        o.frequency.value = freq;
        g.gain.value = vol;
        o.connect(g).connect(ctx.destination);
        o.start(t);
        o.stop(t + dur);
        t += dur + gap;
      }
    );
  };
  return {
    play(name) {
      const map = {
        click: () => beep(600, 0.05, "square", 0.08),
        ok: () =>
          sequence([
            [800, 0.06, 0.02, "triangle", 0.12],
            [1000, 0.08, 0.02, "triangle", 0.12],
          ]),
        error: () =>
          sequence([
            [120, 0.12, 0.02, "sawtooth", 0.1],
            [100, 0.12, 0.02, "sawtooth", 0.08],
          ]),
        tick: () => beep(300, 0.03, "square", 0.05),
        eat: () =>
          sequence([
            [420, 0.05, 0.01],
            [700, 0.06, 0.02],
          ]),
        lose: () =>
          sequence([
            [220, 0.18, 0.02, "sawtooth", 0.14],
            [180, 0.18, 0.02, "sawtooth", 0.12],
          ]),
        win: () =>
          sequence([
            [700, 0.08, 0.02, "triangle"],
            [900, 0.08, 0.02, "triangle"],
            [1100, 0.12, 0.03, "triangle"],
          ]),
        flip: () => beep(520, 0.04, "square", 0.08),
        reveal: () => beep(620, 0.04, "triangle", 0.09),
      };
      (map[name] || beep)();
    },
    setMuted(v) {
      muted = !!v;
      storage.set("muted", muted);
    },
    getMuted() {
      return !!muted;
    },
  };
})();

export function el(tag, attrs = {}, children = []) {
  const e = document.createElement(tag);
  Object.entries(attrs).forEach(([k, v]) => {
    if (k === "class") e.className = v;
    else if (k === "html") e.innerHTML = v;
    else if (k.startsWith("on") && typeof v === "function")
      e.addEventListener(k.slice(2), v);
    else e.setAttribute(k, v);
  });
  children.forEach((c) => e.appendChild(c));
  return e;
}

export function fmtTime(sec) {
  sec = Math.max(0, Math.floor(sec));
  const m = Math.floor(sec / 60)
    .toString()
    .padStart(2, "0");
  const s = (sec % 60).toString().padStart(2, "0");
  return `${m}:${s}`;
}

export function modal({ title, content, actions = [] }) {
  const root = document.getElementById("modal-root");
  root.innerHTML = "";
  root.classList.add("active");
  root.setAttribute("aria-hidden", "false");

  const backdrop = el("div", {
    class: "modal-backdrop",
    onclick: close,
  });

  const mdl = el("div", { class: "modal" }, [
    el("div", { class: "modal-header" }, [
      el("div", { class: "modal-title" }, [el("span", { html: title })]),
      el("div", { class: "modal-actions" }, [
        ...actions.map((a) => {
          const b = el(
            "button",
            {
              class: `btn ${a.class || ""}`,
              onclick: (e) => {
                e.stopPropagation();
                a.onClick?.();
              },
            },
            []
          );
          b.textContent = a.label;
          return b;
        }),
        el(
          "button",
          {
            class: "btn icon",
            onclick: close,
            "aria-label": "Close",
          },
          [document.createTextNode("✖")]
        ),
      ]),
    ]),
    el("div", { class: "modal-body" }, [content]),
  ]);

  root.appendChild(backdrop);
  root.appendChild(mdl);

  function close() {
    root.classList.remove("active");
    root.setAttribute("aria-hidden", "true");
    root.innerHTML = "";
  }

  return {
    close,
    root,
    body: content,
    node: mdl,
  };
}

// Profile aggregator
export function aggregateProfile() {
  const summary = {
    gamesPlayed: 0,
    best: {
      snake: storage.get("snake:highScore", 0),
      minesweeper: storage.get("minesweeper:bestTime", null),
      hangman: storage.get("hangman:best", 0),
      sudoku: storage.get("sudoku:bestTime", null),
      memory: storage.get("memory:bestTime", null),
      wordle: storage.get("wordle:bestStreak", 0),
      typing: storage.get("typing:bestWPM", 0),
    },
    typingHistory: storage.get("typing:history", []),
  };
  summary.gamesPlayed = storage.get("meta:gamesPlayed", 0);
  return summary;
}

export function sparkline(canvas, data, color = "var(--accent)") {
  if (!canvas || !data?.length) return;
  const dpr = Math.max(1, window.devicePixelRatio || 1);
  const w = canvas.clientWidth || 180;
  const h = canvas.clientHeight || 40;
  canvas.width = w * dpr;
  canvas.height = h * dpr;
  const ctx = canvas.getContext("2d");
  ctx.scale(dpr, dpr);
  ctx.clearRect(0, 0, w, h);
  const min = Math.min(...data);
  const max = Math.max(...data);
  const pad = 4;
  const range = Math.max(1, max - min);
  ctx.strokeStyle = getComputedStyle(document.documentElement).getPropertyValue(
    color
  );
  ctx.lineWidth = 2;
  ctx.beginPath();
  data.forEach((v, i) => {
    const x = pad + (i * (w - 2 * pad)) / (data.length - 1 || 1);
    const y = h - pad - ((v - min) * (h - 2 * pad)) / range;
    i ? ctx.lineTo(x, y) : ctx.moveTo(x, y);
  });
  ctx.stroke();
}
