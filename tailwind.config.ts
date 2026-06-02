import type { Config } from "tailwindcss";

const config: Config = {
  darkMode: "class",
  content: [
    "./src/pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/components/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/app/**/*.{js,ts,jsx,tsx,mdx}"
  ],
  theme: {
    extend: {
      colors: {
        ink: {
          50: "#f7f8fa",
          100: "#eceff3",
          200: "#d7dce5",
          300: "#afb8c8",
          400: "#838fa4",
          500: "#657186",
          600: "#515b6f",
          700: "#424a5b",
          800: "#303746",
          900: "#202633",
          950: "#111620"
        },
        signal: {
          blue: "#2563eb",
          cyan: "#06b6d4",
          emerald: "#10b981",
          amber: "#f59e0b",
          rose: "#f43f5e",
          violet: "#7c3aed"
        }
      },
      boxShadow: {
        soft: "0 24px 60px rgba(17, 24, 39, 0.08)",
        glow: "0 0 0 1px rgba(37, 99, 235, 0.10), 0 18px 50px rgba(37, 99, 235, 0.14)"
      },
      fontFamily: {
        sans: [
          "Inter",
          "ui-sans-serif",
          "system-ui",
          "-apple-system",
          "BlinkMacSystemFont",
          "Segoe UI",
          "sans-serif"
        ]
      }
    }
  },
  plugins: []
};

export default config;
