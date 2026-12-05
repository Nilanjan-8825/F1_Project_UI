/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        f1: {
          red: '#E10600',
          'red-dark': '#B00500',
          black: '#0B0C10',
          surface: '#12141D',
          'surface-light': '#191C28',
          border: '#232736',
          cyan: '#00E5FF',
          white: '#FFFFFF',
          gray: '#94A3B8',
          'gray-dark': '#64748B',
        },
        rb: {
          dark: '#001021',
          navy: '#061a33',
          neon: '#00E5FF',
          yellow: '#FACC15',
        },
      },
      fontFamily: {
        heading: ['"Titillium Web"', 'sans-serif'],
        sans: ['Inter', 'sans-serif'],
        mono: ['"JetBrains Mono"', 'monospace'],
      },
      keyframes: {
        slideUp: {
          '0%': { transform: 'translateY(14px)', opacity: '0' },
          '100%': { transform: 'translateY(0)', opacity: '1' },
        },
        fadeIn: {
          '0%': { opacity: '0' },
          '100%': { opacity: '1' },
        },
        scaleIn: {
          '0%': { transform: 'scale(0.96)', opacity: '0' },
          '100%': { transform: 'scale(1)', opacity: '1' },
        },
      },
      animation: {
        'slide-up': 'slideUp 0.3s ease-out forwards',
        'fade-in': 'fadeIn 0.25s ease-out forwards',
        'scale-in': 'scaleIn 0.2s ease-out forwards',
      },
    },
  },
  plugins: [],
}
