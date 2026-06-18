/** @type {import("tailwindcss").Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        background: "#f2f3fb",
        primary: "#6040d1",
        accent: "#655baa",
        light: "#d7d5dc",
        muted: "#bab0c1",
        black: "#000000",
      },
    },
  },
  plugins: [],
}
