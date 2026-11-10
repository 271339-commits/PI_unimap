/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        unifio: {
          navy: '#0f172a',
          blue: '#1e3a8a',
          accent: '#f97316',
        },
        occupancy: {
          free: '#22c55e',
          occupied: '#3b82f6',
          blocked: '#eab308',
          inactive: '#6b7280',
          unusable: '#ef4444',
        },
      },
    },
  },
  plugins: [],
};

