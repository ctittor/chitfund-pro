/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,jsx,ts,tsx}"
  ],
  theme: {
    extend: {
      colors: {
        primary: {
          100: "#E0F2FE",
          200: "#BAE6FD",
          500: "#3B82F6",
          700: "#1D4ED8",
          800: "#1E40AF"
        },
      },
    },
  },
  plugins: [],
}
