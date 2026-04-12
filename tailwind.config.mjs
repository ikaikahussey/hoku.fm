/** @type {import('tailwindcss').Config} */
export default {
  content: ['./src/**/*.{astro,html,js,jsx,ts,tsx}'],
  theme: {
    extend: {
      colors: {
        gold: '#D4A843',
        navy: '#0B1D3A',
        ocean: '#0E4D6B',
        sand: '#F2EDE4',
        offwhite: '#F8F6F2',
        charcoal: '#1C1C1C',
        slate: '#5A6B7D',
      },
      fontFamily: {
        sans: ['Helvetica Neue', 'Helvetica', 'Arial', 'sans-serif'],
      },
      maxWidth: {
        '8xl': '88rem',
      },
    },
  },
  plugins: [],
};
