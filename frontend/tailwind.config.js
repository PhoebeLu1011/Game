/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        // 這裡可以定義配色，方便之後使用
        'monster-green': '#10b981',
      }
    },
  },
  plugins: [],
}