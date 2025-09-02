import {
  storage,
  audio,
  modal,
  el,
  aggregateProfile,
  sparkline,
  eventBus,
} from "./utils.js";
import { i18n, t as T } from "./i18n.js";

// Registry of games
const GAMES = [
  {
    id: "snake",
    module: "/games/snake/game.js",
    icon: iconSVG("snake"),
    nameKey: "games.snake.name",
    descKey: "games.snake.desc",
    tag: "Arcade",
  },
  {
    id: "minesweeper",
    module: "/games/minesweeper/game.js",
    icon: iconSVG("minesweeper"),
    nameKey: "games.minesweeper.name",
    descKey: "games.minesweeper.desc",
    tag: "Logic",
  },
  {
    id: "hangman",
    module: "/games/hangman/game.js",
    icon: iconSVG("hangman"),
    nameKey: "games.hangman.name",
    descKey: "games.hangman.desc",
    tag: "Word",
  },
  {
    id: "sudoku",
    module: "/games/sudoku/game.js",
    icon: iconSVG("sudoku"),
    nameKey: "games.sudoku.name",
    descKey: "games.sudoku.desc",
    tag: "Logic",
  },
  {
    id: "memory",
    module: "/games/memory/game.js",
    icon: iconSVG("memory"),
    nameKey: "games.memory.name",
    descKey: "games.memory.desc",
    tag: "Casual",
  },
  {
    id: "wordle",
    module: "/games/wordle/game.js",
    icon: iconSVG("wordle"),
    nameKey: "games.wordle.name",
    descKey: "games.wordle.desc",
    tag: "Word",
  },
  {
    id: "typing",
    module: "/games/typing/game.js",
    icon: iconSVG("typing"),
    nameKey: "games.typing.name",
    descKey: "games.typing.desc",
    tag: "Skills",
  },
];

function iconSVG(kind) {
  const base = {
    snake: `<svg viewBox="0 0 64 64" fill="none">
      <rect x="8" y="8" width="48" height="48" rx="12" fill="#11161f"/>
      <path d="M20 44c8 8 24 2 24-6s-10-6-14-6-10-2-10-10 8-12 18-6" stroke="#6cf06c" stroke-width="4" stroke-linecap="round"/>
      <circle cx="44" cy="14" r="3" fill="#6cf06c"/>
    </svg>`,
    minesweeper: `<svg viewBox="0 0 64 64" fill="none">
      <rect x="8" y="8" width="48" height="48" rx="12" fill="#11161f"/>
      <circle cx="32" cy="32" r="10" fill="#45c0ff"/>
      <path d="M32 10v10M32 44v10M10 32h10M44 32h10M17 17l7 7M47 47l-7-7M17 47l7-7M47 17l-7 7" stroke="#45c0ff" stroke-width="3" stroke-linecap="round"/>
    </svg>`,
    hangman: `<svg viewBox="0 0 64 64" fill="none">
      <rect x="8" y="8" width="48" height="48" rx="12" fill="#11161f"/>
      <path d="M20 50h24M24 50V14h16M40 14v8" stroke="#ffd16a" stroke-width="4"/>
      <circle cx="40" cy="26" r="4" fill="#ffd16a"/>
    </svg>`,
    sudoku: `<svg viewBox="0 0 64 64" fill="none">
      <rect x="8" y="8" width="48" height="48" rx="12" fill="#11161f"/>
      <g stroke="#6cf06c" stroke-width="2">
        <path d="M20 20h24M20 32h24M20 44h24M20 20v24M32 20v24M44 20v24"/>
      </g>
      <text x="22" y="30" fill="#6cf06c" font-size="10" font-family="monospace">9</text>
      <text x="34" y="42" fill="#6cf06c" font-size="10" font-family="monospace">5</text>
    </svg>`,
    memory: `<svg viewBox="0 0 64 64" fill="none">
      <rect x="8" y="8" width="48" height="48" rx="12" fill="#11161f"/>
      <rect x="18" y="18" width="12" height="12" rx="2" fill="#ff5c7a"/>
      <rect x="34" y="18" width="12" height="12" rx="2" fill="#45c0ff"/>
      <rect x="18" y="34" width="12" height="12" rx="2" fill="#ffd16a"/>
      <rect x="34" y="34" width="12" height="12" rx="2" fill="#6cf06c"/>
    </svg>`,
    wordle: `<svg viewBox="0 0 64 64" fill="none">
      <rect x="8" y="8" width="48" height="48" rx="12" fill="#11161f"/>
      <g stroke="#a0a3ad" stroke-width="2">
        <rect x="18" y="18" width="10" height="10" rx="2"/>
        <rect x="30" y="18" width="10" height="10" rx="2"/>
        <rect x="42" y="18" width="10" height="10" rx="2"/>
        <rect x="18" y="30" width="10" height="10" rx="2"/>
        <rect x="30" y="30" width="10" height="10" rx="2"/>
        <rect x="42" y="30" width="10" height="10" rx="2"/>
      </g>
      <rect x="18" y="30" width="10" height="10" rx="2" fill="#6cf06c"/>
    </svg>`,
    typing: `<svg viewBox="0 0 64 64" fill="none">
      <rect x="8" y="8" width="48" height="48" rx="12" fill="#11161f"/>
      <rect x="16" y="22" width="32" height="16" rx="3" fill="#45c0ff"/>
      <rect x="14" y="42" width="36" height="6" rx="3" fill="#6cf06c"/>
    </svg>`,
  };
  return base[kind] || "";
}

export function initApp() {
  const lang = storage.get("lang", "en");
  const theme = storage.get("theme", "dark");
  const muted = audio.getMuted();

  document.documentElement.setAttribute("data-theme", theme);
  document.body.dataset.muted = muted ? "true" : "false";
  document.getElementById("year").textContent = new Date().getFullYear();

  // Elements
  const grid = document.getElementById("gameGrid");
  const themeToggle = document.getElementById("themeToggle");
  const soundToggle = document.getElementById("soundToggle");
  const profileBtn = document.getElementById("profileBtn");
  const clearDataBtn = document.getElementById("clearDataBtn");
  const installBtn = document.getElementById("installBtn");
  const langSelect = document.getElementById("langSelect");

  // i18n
  renderI18n(lang);
  langSelect.value = lang;
  langSelect.addEventListener("change", () => {
    storage.set("lang", langSelect.value);
    renderI18n(langSelect.value);
    renderGrid(grid, langSelect.value);
  });

  // Theme toggle
  themeToggle.addEventListener("click", () => {
    const cur = document.documentElement.getAttribute("data-theme");
    const next = cur === "dark" ? "light" : "dark";
    document.documentElement.setAttribute("data-theme", next);
    storage.set("theme", next);
  });

  // Sound toggle
  soundToggle.addEventListener("click", () => {
    const m = !audio.getMuted();
    audio.setMuted(m);
    document.body.dataset.muted = m ? "true" : "false";
    if (!m) audio.play("ok");
  });

  // Profile
  profileBtn.addEventListener("click", showProfile);

  // Clear data
  clearDataBtn.addEventListener("click", () => {
    if (confirm("Clear all saved data (scores, progress, preferences)?")) {
      localStorage.clear();
      audio.setMuted(false);
      document.body.dataset.muted = "false";
      audio.play("ok");
      alert("Data cleared. Reloading...");
      location.reload();
    }
  });

  // Install prompt
  let deferredPrompt = null;
  window.addEventListener("beforeinstallprompt", (e) => {
    e.preventDefault();
    deferredPrompt = e;
    installBtn.style.display = "inline-flex";
  });
  installBtn.addEventListener("click", async () => {
    audio.play("click");
    if (deferredPrompt) {
      deferredPrompt.prompt();
      const { outcome } = await deferredPrompt.userChoice;
      deferredPrompt = null;
      installBtn.textContent = outcome === "accepted" ? "Installed" : "Install";
    }
  });

  // Render grid
  renderGrid(grid, lang);

  // Service Worker
  if ("serviceWorker" in navigator) {
    navigator.serviceWorker.register("/service-worker.js").catch(() => {});
  }
}

function renderI18n(lang) {
  document.getElementById("app-title").textContent = T(lang, "app.title");
  document.querySelectorAll("[data-i18n]").forEach((el) => {
    const key = el.getAttribute("data-i18n");
    el.textContent = T(lang, key);
  });
}

function renderGrid(grid, lang) {
  grid.innerHTML = "";
  GAMES.forEach((game) => {
    const card = el("article", { class: "card" });
    const thumb = el("div", { class: "thumb", html: game.icon });
    const title = el("h3");
    title.textContent = T(lang, game.nameKey);
    const desc = el("p");
    desc.textContent = T(lang, game.descKey);
    card.append(thumb, title, desc);
    card.addEventListener("click", () => openGame(game, lang));
    grid.appendChild(card);
  });
}

async function openGame(game, lang) {
  audio.play("click");
  const shell = el("div", { class: "game-shell" });
  const toolbar = el("div", { class: "game-toolbar" });

  const title = el("strong");
  title.textContent = T(lang, game.nameKey);
  const back = el("button", { class: "btn" });
  back.textContent = T(lang, "app.back");
  const restart = el("button", { class: "btn ghost" });
  restart.textContent = T(lang, "app.restart");
  const help = el("span", { class: "kbd" });
  help.textContent = "Esc: close";

  toolbar.append(back, title, el("div", {}, [restart, help]));
  const mount = el("div", { class: "game-mount" });
  shell.append(toolbar, mount);

  const mdl = modal({ title: T(lang, game.nameKey), content: shell });
  let api;

  try {
    const mod = await import(game.module);
    api = await mod.default.init(mount, {
      lang,
      t: (key) => T(lang, key),
      audio,
      storage,
      onScore: (id, value) => {
        const mk = `${id}:meta`;
        const meta = storage.get(mk, { plays: 0 });
        meta.plays = (meta.plays || 0) + 1;
        storage.set(mk, meta);
        storage.set("meta:gamesPlayed", storage.get("meta:gamesPlayed", 0) + 1);
        eventBus.emit("profile:update");
      },
    });
  } catch (e) {
    mount.innerHTML = `<p style="color:var(--danger)">Failed to load game. Check console.</p>`;
    console.error(e);
  }

  const close = () => {
    mdl.close();
    api?.destroy?.();
  };
  back.addEventListener("click", close);
  document.addEventListener("keydown", onEsc);
  restart.addEventListener("click", () => {
    audio.play("click");
    api?.restart?.();
  });

  function onEsc(e) {
    if (e.key === "Escape") {
      close();
      document.removeEventListener("keydown", onEsc);
    }
  }
}

function showProfile() {
  audio.play("click");
  const data = aggregateProfile();

  const box = el("div");
  const h = el("h3");
  h.textContent = "Player Profile";
  const g = el("p");
  g.innerHTML = `<strong>${data.gamesPlayed}</strong> total games played`;

  const s = el("div", { class: "profile-grid" });
  s.style.display = "grid";
  s.style.gridTemplateColumns = "repeat(auto-fit, minmax(180px, 1fr))";
  s.style.gap = "12px";

  s.appendChild(infoCard("Snake High Score", data.best.snake ?? 0));
  s.appendChild(
    infoCard(
      "Minesweeper Best Time",
      data.best.minesweeper ? `${data.best.minesweeper}s` : "—"
    )
  );
  s.appendChild(infoCard("Hangman Best", data.best.hangman ?? 0));
  s.appendChild(
    infoCard(
      "Sudoku Best Time",
      data.best.sudoku ? `${data.best.sudoku}s` : "—"
    )
  );
  s.appendChild(
    infoCard(
      "Memory Best Time",
      data.best.memory ? `${data.best.memory}s` : "—"
    )
  );
  s.appendChild(infoCard("Wordle Best Streak", data.best.wordle ?? 0));
  s.appendChild(infoCard("Typing Best WPM", data.best.typing ?? 0));

  const chartWrap = el("div");
  const chTitle = el("h4");
  chTitle.textContent = "Typing Speed History";
  const canvas = el("canvas");
  canvas.style.width = "100%";
  canvas.style.height = "60px";
  chartWrap.append(chTitle, canvas);

  box.append(h, g, s, chartWrap);
  const mdl = modal({ title: "Profile", content: box });

  sparkline(canvas, data.typingHistory || [], "--accent");

  const unsub = eventBus.on("profile:update", () => {
    const d = aggregateProfile();
    sparkline(canvas, d.typingHistory || [], "--accent");
  });

  const close = mdl.close;
  mdl.close = () => {
    unsub();
    close();
  };
}

function infoCard(title, value) {
  const c = el("div", { class: "info-card" });
  const t = el("h5");
  t.textContent = title;
  const v = el("p");
  v.textContent = value;
  c.append(t, v);
  return c;
}
