/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      colors: {
        flame: {
          50: '#fff4ee',
          100: '#ffe5d6',
          200: '#ffc6a3',
          300: '#ff9f71',
          400: '#ff7b4e',
          500: '#f8602d',
          600: '#e24614',
          700: '#bc3410',
          800: '#962b14',
          900: '#7a2715'
        },
        ocean: '#0f4c5c',
        ink: '#111827'
      },
      boxShadow: {
        glow: '0 20px 50px rgba(31, 41, 55, 0.12)'
      }
    },
  },
  plugins: [],
};
