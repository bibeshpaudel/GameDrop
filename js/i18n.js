export const i18n = {
  en: {
    app: {
      title: "Retro Web Games",
      tagline: "Play classics with a modern twist — offline ready.",
      play: "Play",
      profile: "Profile",
      install: "Install",
      offlineReady: "Offline-ready.",
      clearData: "Clear Data",
      themeDark: "Dark",
      themeLight: "Light",
      close: "Close",
      restart: "Restart",
      back: "Back",
    },
    games: {
      snake: { name: "Snake", desc: "Slither, eat, grow. Avoid your tail." },
      minesweeper: {
        name: "Minesweeper",
        desc: "Open all safe tiles without detonating mines.",
      },
      hangman: { name: "Hangman", desc: "Guess the word before you hang." },
      sudoku: { name: "Sudoku", desc: "Fill the grid with 1–9. Logic only." },
      memory: { name: "Memory", desc: "Flip, match pairs. Test your recall." },
      wordle: {
        name: "Wordle Clone",
        desc: "Guess the 5-letter word in 6 tries.",
      },
      typing: {
        name: "Typing Challenge",
        desc: "Type fast and accurately. Track your WPM.",
      },
    },
    profile: {
      heading: "Player Profile",
      gamesPlayed: "Total games played",
      bestScores: "Best Scores",
      typingHistory: "Typing Speed History",
      empty: "No history yet — play some games!",
    },
  },
};

export function t(lang, keyPath, fallback = "") {
  const parts = keyPath.split(".");
  let cur = i18n[lang] || i18n.en;
  for (const p of parts) cur = cur?.[p];
  return cur ?? fallback ?? keyPath;
}
