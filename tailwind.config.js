/** @type {import('tailwindcss').Config} */

/**
 * Design system BRAVO RH.
 * Chaque teinte pointe vers une variable CSS (src/assets/css/main.css) :
 * les valeurs claires sont dans :root, les valeurs sombres dans .dark.
 * Les classes utilitaires existantes (bg-neutral-50, text-primary-600…)
 * suivent donc automatiquement le thème.
 */
const SHADES = [50, 100, 200, 300, 400, 500, 600, 700, 800, 900];

function scale(name, shades = SHADES) {
  return Object.fromEntries(
    shades.map((shade) => [shade, `rgb(var(--c-${name}-${shade}) / <alpha-value>)`])
  );
}

const STATUS_SHADES = [50, 100, 200, 500, 600, 700, 800];

export default {
  darkMode: "class",
  content: ["./index.html", "./src/**/*.{vue,js,ts,jsx,tsx}"],
  theme: {
    extend: {
      colors: {
        navy: {
          DEFAULT: "#17243A",
          800: "#1E2D46",
          900: "#111B2C",
        },
        surface: "rgb(var(--c-surface) / <alpha-value>)",
        canvas: "rgb(var(--c-canvas) / <alpha-value>)",
        primary: scale("primary"),
        // Ancienne échelle violette : alignée sur la couleur primaire (plus de violet).
        secondary: scale("primary"),
        neutral: scale("neutral"),
        success: scale("success", STATUS_SHADES),
        warning: scale("warning", STATUS_SHADES),
        error: scale("error", STATUS_SHADES),
        danger: scale("error", STATUS_SHADES),
        info: scale("primary"),
      },
      spacing: {
        xs: "0.5rem",
        sm: "0.75rem",
        md: "1rem",
        lg: "1.5rem",
        xl: "2rem",
        "2xl": "2.5rem",
        "3xl": "3rem",
      },
      borderRadius: {
        xs: "0.125rem",
        sm: "0.1875rem",
        md: "0.25rem",
        lg: "0.3125rem",
        xl: "0.375rem",
        "2xl": "0.375rem",
        "3xl": "0.375rem",
      },
      boxShadow: {
        xs: "0 1px 2px rgb(15 23 42 / 0.04)",
        sm: "0 1px 2px rgb(15 23 42 / 0.05)",
        md: "0 4px 12px rgb(15 23 42 / 0.08)",
        lg: "0 8px 24px rgb(15 23 42 / 0.10)",
        xl: "0 12px 32px rgb(15 23 42 / 0.12)",
        "2xl": "0 16px 40px rgb(15 23 42 / 0.14)",
      },
      fontFamily: {
        sans: ["Inter", "system-ui", "sans-serif"],
      },
      fontSize: {
        "2xs": ["0.6875rem", { lineHeight: "1rem" }],
      },
    },
  },
  plugins: [],
};
