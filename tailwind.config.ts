import type { Config } from 'tailwindcss'

export default {
  darkMode: ['class', 'html'],
  content: [
    './src/pages/**/*.{ts,tsx}',
    './src/components/**/*.{ts,tsx}',
    './src/app/**/*.{ts,tsx}',
  ],
  theme: {
    extend: {
      container: { center: true, padding: '1rem' },
      borderRadius: { '2xl': '1rem' },
    },
  },
  plugins: [],
} satisfies Config