/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{js,jsx}"],
  theme: {
    extend: {
      colors: {
        // Yer/hosil mavzusidagi asosiy palitra — Telegram theme o'zgaruvchilari bilan birga ishlaydi
        harvest: {
          50: "#F7F5EE",
          100: "#EDE8D6",
          200: "#D9CFA8",
          600: "#8A6E3C",
        },
        leaf: {
          400: "#7CA35C",
          500: "#5C8A3A",
          600: "#456B29",
          700: "#334F1F",
        },
        clay: {
          500: "#C1602F",
          600: "#A34E24",
        },
        tomato: {
          500: "#D9502C",
        },
      },
      fontFamily: {
        display: ["'Fraunces'", "serif"],
        body: ["'Inter'", "sans-serif"],
      },
      borderRadius: {
        card: "18px",
      },
    },
  },
  plugins: [],
}
