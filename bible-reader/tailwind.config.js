/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./*.{js,ts,jsx,tsx}",
    "./components/**/*.{js,ts,jsx,tsx}",
    "./hooks/**/*.{js,ts,jsx,tsx}",
    "./utils/**/*.{js,ts,jsx,tsx}",
  ],
  darkMode: 'class',
  theme: {
    extend: {
      colors: {
        background: 'var(--bg-color)',
        surface: 'var(--surface-color)',
        primary: 'var(--accent-color)',
        'primary-light': 'var(--accent-color-light)',
        'text-main': 'var(--text-color)',
        'text-muted': 'var(--text-color-muted)',
        border: 'var(--border-color)',
      },
      fontFamily: {
        serif: ['var(--reader-font)', 'serif'],
        sans: ['Inter', 'sans-serif'],
      },
      animation: {
        'fade-in': 'fade-in 0.3s ease-out forwards',
        'slide-up': 'slide-up 0.3s ease-out forwards',
        'pop-in': 'pop-in 0.3s cubic-bezier(0.175, 0.885, 0.32, 1.275) forwards',
        'shimmer': 'shimmer 2s infinite linear',
        'scale-in': 'scale-in 0.2s ease-out forwards',
        'slide-in-bottom': 'slide-in-bottom 0.3s ease-out forwards',
        'slide-in-right': 'slide-in-right 0.2s ease-out forwards',
        'slide-in-left': 'slide-in-left 0.2s ease-out forwards',
      }
    },
  },
  plugins: [],
}