import { ref, watch } from "vue";

const STORAGE_KEY = "bravo-rh.theme";
const THEMES = ["light", "dark"];

function readStoredTheme() {
  try {
    const stored = localStorage.getItem(STORAGE_KEY);
    if (THEMES.includes(stored)) return stored;
  } catch {
    /* stockage indisponible (navigation privée) */
  }
  return "light";
}

/* Couleur de la barre du navigateur / de l'appli installée : celle de l'en-tête. */
const THEME_COLORS = { light: "#FFFFFF", dark: "#17202E" };

function applyTheme(value) {
  if (typeof document === "undefined") return;
  document.documentElement.classList.toggle("dark", value === "dark");
  document.querySelector('meta[name="theme-color"]')?.setAttribute("content", THEME_COLORS[value]);
}

const theme = ref(typeof window === "undefined" ? "light" : readStoredTheme());
applyTheme(theme.value);

watch(theme, (value) => {
  applyTheme(value);
  try {
    localStorage.setItem(STORAGE_KEY, value);
  } catch {
    /* ignoré */
  }
});

/** Thème d'affichage (clair / sombre), partagé et persisté localement. */
export function useTheme() {
  function setTheme(value) {
    if (THEMES.includes(value)) theme.value = value;
  }

  function toggleTheme() {
    setTheme(theme.value === "dark" ? "light" : "dark");
  }

  return { theme, setTheme, toggleTheme };
}
