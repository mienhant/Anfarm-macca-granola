import type { Config } from 'tailwindcss';

const config: Config = {
  content: [
    './src/pages/**/*.{js,ts,jsx,tsx,mdx}',
    './src/components/**/*.{js,ts,jsx,tsx,mdx}',
    './src/app/**/*.{js,ts,jsx,tsx,mdx}',
  ],
  theme: {
    extend: {
      colors: {
        cream: {
          50: '#FDFBF7',
          100: '#F9F4EB',
          200: '#F2E8D8',
          300: '#E6D6BE',
        },
        nut: {
          100: '#EFE4D6',
          300: '#C9A882',
          500: '#8B5E3C',
          700: '#6B4423',
          800: '#4E3119',
          900: '#35200F',
        },
        sage: {
          50: '#F3F7F0',
          100: '#E5EDE0',
          200: '#C9DBC0',
          400: '#8DAE7D',
          500: '#6F935E',
          600: '#587849',
          700: '#435D37',
        },
      },
      fontFamily: {
        sans: ['var(--font-be-vietnam-pro)', 'system-ui', 'sans-serif'],
        serif: ['var(--font-lora)', 'Georgia', 'serif'],
      },
    },
  },
  plugins: [],
};

export default config;
