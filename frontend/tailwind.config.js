/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        fada: {
          dark: '#0a1628',
          navy: '#0f1c32',
          blue: '#1e3a5f',
          primary: '#0ea5e9',
          accent: '#38bdf8',
          light: '#e0f2fe',
          success: '#10b981',
          warning: '#f59e0b',
          danger: '#ef4444',
        }
      },
      fontFamily: {
        sans: ['Inter', 'system-ui', 'sans-serif'],
      },
      boxShadow: {
        'fada': '0 4px 24px rgba(14, 165, 233, 0.15)',
      }
    },
  },
  plugins: [],
}
