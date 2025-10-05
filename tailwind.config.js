/** @type {import('tailwindcss').Config} */
module.exports = {
  darkMode: 'class',
  content: [
    './pages/**/*.{js,jsx,ts,tsx}',
    './components/**/*.{js,jsx,ts,tsx}',
    './frontend/**/*.{js,jsx,ts,tsx}'
  ],
  theme: {
    extend: {
      fontFamily: { sans: ['Inter','ui-sans-serif','system-ui'] },
      colors: {
        space: {
          50:'#f0f6ff',100:'#dae9ff',200:'#b3d3ff',300:'#85b9ff',400:'#569aff',500:'#2d79f6',600:'#185fce',700:'#154ba2',800:'#143e80',900:'#123566'
        }
      },
      boxShadow: { 'focus-ring': '0 0 0 3px rgba(45,121,246,0.35)' },
      backgroundImage: { 'gradient-text': 'linear-gradient(90deg,#569aff,#185fce)' }
    }
  },
  plugins: []
};