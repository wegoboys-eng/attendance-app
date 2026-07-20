import type { Config } from "tailwindcss";

const config: Config = {
  content: ["./src/**/*.{js,ts,jsx,tsx,mdx}"],
  theme: {
    extend: {
      colors: {
        ink: "#1B2430",
        muted: "#667085",
        faint: "#98A2B3",
        border: "#E4E7EC",
        bg: "#F5F6F8",
        teal: "#1F6F63",
        slate: "#3E4C74",
        amber: "#96660F",
        amberBg: "#FDF3E1",
        amberRing: "#F0D8A8",
        red: "#B23A32",
        redBg: "#FBEAE9",
        redRing: "#EFC6C2",
        greenBg: "#E9F4EF",
        greenRing: "#BEE0D3",
      },
    },
  },
  plugins: [],
};
export default config;
