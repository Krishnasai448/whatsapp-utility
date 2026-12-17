/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  darkMode: 'class',
  theme: {
    extend: {
      colors: {
        wa: {
          emerald: '#00A884',
          dark: '#008069',
          light: '#E7FCE3',
          bgDark: '#0B141A',
          cardDark: '#111B21',
          borderDark: '#222E35',
        },
      },
    },
  },
  plugins: [],
};
