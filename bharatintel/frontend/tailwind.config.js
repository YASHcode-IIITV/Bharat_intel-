/** @type {import('tailwindcss').Config} */
module.exports = {
  content: ['./src/**/*.{js,ts,jsx,tsx,mdx}'],
  theme: {
    extend: {
      fontFamily: { sans: ['var(--font-syne)', 'sans-serif'], mono: ['var(--font-mono)', 'monospace'] },
      colors: {
        bg:      '#0a0c12',
        bg2:     '#111420',
        bg3:     '#181c2a',
        accent:  '#5b6fff',
        accent2: '#a78bfa',
        green:   '#22d3a0',
        red:     '#ff5370',
        amber:   '#ffb547',
        teal:    '#38bdf8',
        muted:   '#7a7f96',
        text:    '#e8eaf0',
        border:  'rgba(255,255,255,0.07)',
      },
    },
  },
  plugins: [],
}
