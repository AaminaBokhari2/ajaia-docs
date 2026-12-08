import type { Config } from "tailwindcss";

export default {
  content: ["./app/**/*.{ts,tsx}", "./components/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        canvas: "#1B2142", deep: "#0E1230", ink: "#14131F",
        muted: "#A9B1D6", subtle: "#5B6573", line: "#D8DEE4",
        marigold: "#F5B83D", lagoon: "#2EC4B6", rose: "#FF7A9C", danger: "#FF9AA2",
      },
      fontFamily: {
        sans: ["var(--font-ui)", "system-ui", "sans-serif"],
        serif: ["var(--font-doc)", "Georgia", "serif"],
      },
    },
  },
  plugins: [],
} satisfies Config;
