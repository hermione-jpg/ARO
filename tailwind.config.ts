import type { Config } from "tailwindcss";

const config: Config = {
  content: ["./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        sand: { DEFAULT: "#EDE4D1", deep: "#E2D6BD", line: "#D3C5A6", edge: "#C4B48F" },
        paper: "#F6F0E3",
        ink: { DEFAULT: "#2A2622", soft: "#5B5249", muted: "#857A6C" },
        sage: {
          100: "#DEE4D3", 200: "#C6D0B6", 300: "#AEBB9C", 400: "#96A683",
          500: "#7C8F69", 600: "#637552", 700: "#4E5E41", 800: "#3A4731",
        },
        clay: {
          100: "#F1D9CB", 200: "#E6BBA3", 300: "#D79B7C", 400: "#C77C58",
          500: "#B65F3C", 600: "#9C4C2E", 700: "#7C3B24", 800: "#5B2B1A",
        },
        flame: "#D9A23F",
      },
      fontFamily: {
        display: ['"Newsreader Variable"', "Georgia", "serif"],
        sans: ['"Instrument Sans Variable"', "system-ui", "sans-serif"],
        deva: ['"Tiro Devanagari Hindi"', "serif"],
      },
      boxShadow: {
        soft: "0 1px 0 rgba(42,38,34,.04), 0 8px 24px -12px rgba(92,70,40,.18)",
        lift: "0 2px 0 rgba(42,38,34,.05), 0 18px 36px -18px rgba(92,70,40,.32)",
      },
      keyframes: {
        flicker: {
          "0%,100%": { transform: "scale(1) translateY(0)", opacity: "1" },
          "40%": { transform: "scale(1.06,.94) translateY(.4px)", opacity: ".92" },
          "70%": { transform: "scale(.96,1.05) translateY(-.4px)", opacity: "1" },
        },
        bloom: {
          "0%": { transform: "scale(.2) rotate(-12deg)", opacity: "0" },
          "100%": { transform: "scale(1) rotate(0)", opacity: "1" },
        },
        settle: {
          "0%": { opacity: "0", transform: "translateY(6px)" },
          "100%": { opacity: "1", transform: "translateY(0)" },
        },
      },
      animation: {
        flicker: "flicker 2.4s ease-in-out infinite",
        bloom: "bloom .9s cubic-bezier(.2,.8,.2,1) both",
        settle: "settle .35s ease-out both",
      },
    },
  },
  plugins: [],
};
export default config;
