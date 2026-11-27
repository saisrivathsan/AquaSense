/** @type {import("tailwindcss").Config} */
module.exports = {
  content: [
    "./pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./components/**/*.{js,ts,jsx,tsx,mdx}",
    "./app/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      colors: {
        eco: {
          50: "#f4f8ec",
          100: "#e6f0d4",
          200: "#cee2ad",
          300: "#b0ce7d",
          400: "#92b952",
          500: "#74a12f",
          600: "#5c8323",
          700: "#46641e",
          800: "#3a511c",
          900: "#32441c",
          950: "#18260b",
        },
        brand: {
          50: "#eff8ff", 100: "#dbeeff", 200: "#b8ddff",
          300: "#82c3ff", 400: "#44a0fb", 500: "#1a7df0",
          600: "#0d5fcb", 700: "#0d4ba4", 800: "#113f86",
          900: "#14376e", 950: "#0e234a",
        },
        darkrail: {
          900: "#12171e",
          950: "#0b0f15",
        },
        flood: { low:"#22c55e", medium:"#f59e0b", high:"#f97316", critical:"#ef4444" },
        trust: { bronze:"#cd7f32", silver:"#9ca3af", gold:"#f59e0b", platinum:"#60a5fa" },
      },
      fontFamily: {
        sans: ["var(--font-inter)", "system-ui", "sans-serif"],
        display: ["var(--font-display)", "system-ui", "sans-serif"],
      },
      boxShadow: {
        'glass': '0 8px 32px 0 rgba(0, 0, 0, 0.37)',
        'eco': '0 10px 25px -5px rgba(116, 161, 47, 0.3)',
      },
    },
  },
  plugins: [],
};