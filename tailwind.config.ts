import type { Config } from "tailwindcss";

const config: Config = {
  content: [
    "./src/app/**/*.{ts,tsx}",
    "./src/components/**/*.{ts,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        attend: {
          DEFAULT: "#15803d",
          bg: "#dcfce7",
          border: "#15803d",
        },
        notattend: {
          DEFAULT: "#7f1d1d",
          bg: "#fee2e2",
          border: "#7f1d1d",
        },
        undecided: {
          DEFAULT: "#92400e",
          bg: "#fef3c7",
          border: "#92400e",
        },
        brand: {
          50: "#eff6ff",
          100: "#dbeafe",
          500: "#2563eb",
          600: "#1d4ed8",
          700: "#1e40af",
        },
      },
      fontFamily: {
        sans: [
          "Segoe UI",
          "Arial",
          "Helvetica Neue",
          "Noto Sans Hebrew",
          "sans-serif",
        ],
      },
      maxWidth: {
        content: "720px",
      },
    },
  },
  plugins: [],
};

export default config;
