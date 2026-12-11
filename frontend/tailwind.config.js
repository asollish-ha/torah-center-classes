import path from "node:path";
import { fileURLToPath } from "node:url";

const configDir = path.dirname(fileURLToPath(import.meta.url));

// Every colour is a CSS variable (defined in src/index.css) so the whole app
// switches between the light and dark themes by flipping one attribute.
/** @type {import('tailwindcss').Config} */
export default {
  content: [path.join(configDir, "index.html"), path.join(configDir, "src/**/*.{js,jsx}")],
  theme: {
    extend: {
      colors: {
        bg: "var(--bg)",
        surface: "var(--surface)",
        fill: "var(--fill)",
        ink: "var(--ink)",
        ink2: "var(--ink2)",
        ink3: "var(--ink3)",
        line: "var(--line)",
        accent: "var(--accent)",
        primary: "var(--primary)",
        onprimary: "var(--on-primary)",
        tint: "var(--tint)",
        deep: "#06314F",
        navy: "#094873",
        teal: "#067A89",
      },
      fontFamily: {
        sans: ["Inter", "system-ui", "-apple-system", "Segoe UI", "Roboto", "sans-serif"],
      },
    },
  },
  plugins: [],
};
