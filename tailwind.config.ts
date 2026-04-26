import type { Config } from 'tailwindcss';

export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        navy: '#1a2744',
        'navy-light': '#253563',
        'navy-lighter': '#e8ecf4',
      },
      boxShadow: {
        soft: '0 10px 30px rgba(26, 39, 68, 0.08)',
      },
    },
  },
  plugins: [],
} satisfies Config;
