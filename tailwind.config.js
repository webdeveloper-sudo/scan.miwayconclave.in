/** @type {import('tailwindcss').Config} */
module.exports = {
  content: [
    './app/**/*.{js,ts,jsx,tsx,mdx}',
    './components/**/*.{js,ts,jsx,tsx,mdx}',
    './lib/**/*.{js,ts,jsx,tsx,mdx}',
  ],
  theme: {
    extend: {
      fontFamily: {
        sans: ['Poppins', 'system-ui', '-apple-system', 'sans-serif'],
        serif: ['"Playfair Display"', 'serif'],
        mono: ['ui-monospace', 'SFMono-Regular', 'Menlo', 'monospace'],
      },
      colors: {
        brand: {
          blue: '#1565C0',
          blueDark: '#0D47A1',
          blueLight: '#E3F0FF',
          sky: '#2196F3',
          orange: '#E65100',
          orangeHover: '#BF360C',
          gold: '#FF6B35',
          goldSoft: '#FF9800',
          green: '#2E7D32',
          greenSoft: '#4CAF50',
          navy: '#0A1929',
          navyDark: '#050E1A',
          surface: '#0A1628',
          card: '#0F1D30',
        },
      },
      boxShadow: {
        glow: '0 0 25px -5px rgba(21, 101, 192, 0.4)',
        glowOrange: '0 0 25px -5px rgba(230, 81, 0, 0.4)',
        glowGreen: '0 0 25px -5px rgba(46, 125, 50, 0.4)',
      },
    },
  },
  plugins: [],
};
