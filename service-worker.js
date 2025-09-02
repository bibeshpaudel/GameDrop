const CACHE = "retro-games-v1";
const ASSETS = [
  "/",
  "/index.html",
  "/styles/main.css",
  "/js/main.js",
  "/js/utils.js",
  "/js/i18n.js",
  "/games/snake/game.js",
  "/games/snake/styles.css",
  "/games/minesweeper/game.js",
  "/games/minesweeper/styles.css",
  "/games/hangman/game.js",
  "/games/hangman/styles.css",
  "/games/sudoku/game.js",
  "/games/sudoku/styles.css",
  "/games/memory/game.js",
  "/games/memory/styles.css",
  "/games/wordle/game.js",
  "/games/wordle/styles.css",
  "/games/typing/game.js",
  "/games/typing/styles.css",
  "/assets/images/icon-192.png",
  "/assets/images/icon-512.png",
  "/assets/images/favicon.png",
  "/manifest.webmanifest",
];

self.addEventListener("install", (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(ASSETS)));
  self.skipWaiting();
});
self.addEventListener("activate", (e) => {
  e.waitUntil(self.clients.claim());
});
self.addEventListener("fetch", (e) => {
  const url = new URL(e.request.url);
  if (e.request.method !== "GET") return;
  e.respondWith(
    caches.match(e.request).then(
      (r) =>
        r ||
        fetch(e.request)
          .then((res) => {
            const resClone = res.clone();
            caches.open(CACHE).then((c) => c.put(e.request, resClone));
            return res;
          })
          .catch(() => caches.match("/index.html"))
    )
  );
});
