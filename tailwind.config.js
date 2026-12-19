/** @type {import('tailwindcss').Config} */
const v = (name) => `rgb(var(--${name}) / <alpha-value>)`;
export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  darkMode: 'class',
  theme: {
    extend: {
      colors: {
        bg: v('bg'),
        surface: v('surface'),
        ink: v('ink'),
        muted: v('muted'),
        line: v('line'),
        gold: { DEFAULT: v('gold'), soft: v('gold-soft'), deep: v('gold-deep') },
        emerald: { DEFAULT: v('emerald'), soft: v('emerald-soft') },
        danger: v('danger')
      },
      fontFamily: {
        sans: ['Tajawal', 'system-ui', 'sans-serif'],
        display: ['"El Messiri"', 'Tajawal', 'serif']
      },
      boxShadow: {
        glass: '0 1px 0 0 rgb(255 255 255 / 0.05) inset, 0 20px 40px -20px rgb(0 0 0 / 0.45)',
        gold: '0 0 0 1px rgb(var(--gold) / 0.35), 0 10px 30px -10px rgb(var(--gold) / 0.35)'
      },
      keyframes: {
        rise: { '0%': { opacity: 0, transform: 'translateY(8px)' }, '100%': { opacity: 1, transform: 'none' } },
        shimmer: { '0%': { backgroundPosition: '200% 0' }, '100%': { backgroundPosition: '-200% 0' } }
      },
      animation: { rise: 'rise .45s cubic-bezier(.2,.7,.2,1) both', shimmer: 'shimmer 6s linear infinite' }
    }
  },
  plugins: []
};
