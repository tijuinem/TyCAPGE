/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        scumm: {
          dark: '#111116',
          panel: '#1b1b22',
          border: '#3c3c4f',
          text: '#a0a0b0',
          hover: '#ffff55',
          active: '#55ffff'
        }
      }
    },
  },
  plugins: [],
}

