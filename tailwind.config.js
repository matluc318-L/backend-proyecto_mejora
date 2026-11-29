/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      fontFamily: {
        sans: ['Plus Jakarta Sans', 'sans-serif'],
      },
      colors: {
        navy: '#0b2140',
        'navy-deep': '#081a33',
        blue: '#006fff',
        'blue-bright': '#005ce6',
        'blue-soft': '#eaf2ff',
        ink: '#0b2140',
        muted: '#5f7391',
        line: 'rgba(11, 33, 64, 0.12)',
        surface: '#ffffff',
        'surface-2': '#f3f6fb',
      },
      keyframes: {
        float: {
          '0%, 100%': { transform: 'translateY(0)' },
          '50%': { transform: 'translateY(-5px)' },
        },
        'bubble-pulse': {
          '0%': { transform: 'scale(1)', opacity: '0.55' },
          '70%, 100%': { transform: 'scale(1.5)', opacity: '0' },
        },
        'chat-in': {
          '0%': { opacity: '0', transform: 'translateY(12px) scale(0.97)' },
          '100%': { opacity: '1', transform: 'translateY(0) scale(1)' },
        },
      },
      animation: {
        float: 'float 3s ease-in-out infinite',
        'bubble-pulse': 'bubble-pulse 2.6s ease-out infinite',
        'chat-in': 'chat-in 220ms ease-out',
      },
    },
  },
  plugins: [],
}
