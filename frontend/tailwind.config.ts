import type { Config } from "tailwindcss";

const config: Config = {
  content: [
    "./src/pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/components/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/app/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      colors: {
        win: {
          cream: "#F1EDE5",
          gray: "#c0c0c0",
          dark: "#808080",
          darker: "#404040",
          black: "#000000",
          white: "#ffffff",
          navy: "#000080",
          blue: "#1084d0",
        },
        brand: {
          50: "#f4f1ea",
          100: "#e7dfd0",
          200: "#cfc1a7",
          300: "#b39f78",
          400: "#927e59",
          500: "#6f6045",
          600: "#554a35",
          700: "#3c3528",
          800: "#27231d",
          900: "#171513",
        },
        accent: {
          pink: "#8b6f5a",
          coral: "#a45f3d",
          teal: "#596b5a",
          lime: "#8c8a63",
        },
        surface: {
          light: "#f1ede5",
          DEFAULT: "#e4ddd0",
          dark: "#151515",
        },
      },
      fontFamily: {
        sans: ["var(--font-inter)", "system-ui", "sans-serif"],
        retro: ["Tahoma", "MS Sans Serif", "sans-serif"],
      },
      borderRadius: {
        "2xl": "1rem",
        "3xl": "1.5rem",
      },
      boxShadow: {
        soft: "0 18px 50px -30px rgba(0, 0, 0, 0.45)",
        lifted: "0 28px 70px -35px rgba(0, 0, 0, 0.65)",
      },
    },
  },
  plugins: [],
};

export default config;
