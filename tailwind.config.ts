import type { Config } from 'tailwindcss';

export default {
  content: ['./index.html', './src/**/*.{vue,js,ts,jsx,tsx}'],
  theme: {
    extend: {
      fontFamily: {
        sans: ['Montserrat', 'Inter', 'system-ui', '-apple-system', 'sans-serif'],
      },
      colors: {
        studio: {
          bg: '#0B0C0F',
          base: '#111216',
          surface: '#181A20',
          elevated: '#20232B',
        },
        brand: {
          dark: '#0B0C0F',
          card: '#181A20',
          border: 'rgba(255, 255, 255, 0.1)',
          accent: '#3B82F6',
          accentHover: '#2563EB',
        },
      },
    },
  },
  plugins: [],
} satisfies Config;
