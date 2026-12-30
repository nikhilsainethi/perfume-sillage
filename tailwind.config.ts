import type { Config } from 'tailwindcss';

// Colour lives in the glass. Every surface comes from one plaster-tinted
// neutral ramp; the single accent is apothecary blue because no scent
// family is blue, so an interactive colour can never read as a scent.
export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        page: 'var(--page)',
        card: 'var(--card)',
        raised: 'var(--raised)',
        stage: 'var(--stage)',
        ink: { DEFAULT: 'var(--ink)', 2: 'var(--ink-2)', hover: 'var(--ink-hover)' },
        muted: 'var(--muted)',
        line: 'var(--line)',
        accent: { DEFAULT: 'var(--accent)', soft: 'var(--accent-soft)' },
        warn: 'var(--warn)',
      },
      fontFamily: {
        display: ['"Newsreader Variable"', 'Georgia', 'serif'],
        sans: ['"Instrument Sans Variable"', 'system-ui', 'sans-serif'],
      },
      borderRadius: { control: '8px', card: '12px', panel: '16px' },
      boxShadow: {
        e1: '0 1px 2px rgba(29,28,25,0.05)',
        e2: '0 8px 24px rgba(29,28,25,0.08)',
        e3: '0 24px 64px rgba(29,28,25,0.18)',
      },
      transitionTimingFunction: { DEFAULT: 'cubic-bezier(0.22, 1, 0.36, 1)', enter: 'cubic-bezier(0.22, 1, 0.36, 1)' },
      transitionDuration: { DEFAULT: '160ms' },
      maxWidth: { shell: '1360px' },
    },
  },
  plugins: [],
} satisfies Config;
