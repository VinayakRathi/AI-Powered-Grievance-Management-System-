/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
    "./src/*.{js,ts,jsx,tsx}"
  ],
  darkMode: 'class',
  theme: {
    extend: {
      colors: {
        gov: {
          purple: {
            light: '#d2e7d6', // Soft minty green
            DEFAULT: '#2d6a4f', // Leaf/Forest Green
            dark: '#1b4332', // Deep Forest Green
          },
          blue: {
            light: '#e0f2fe', // Soft Sky Blue
            DEFAULT: '#0077b6', // Clear Sky Blue
            dark: '#03045e', // Deep Lake Blue
          },
          orange: {
            light: '#fef3c7', // Soft Warm Gold
            DEFAULT: '#d97706', // Earthy Amber
            dark: '#92400e', // Deep Clay Brown
          }
        },
        nature: {
          cream: {
            light: '#fdfbf7', // Main cream white background
            DEFAULT: '#faf7f2', // Card cream background
            dark: '#f0ece1', // Sand border
          },
          moss: {
            light: '#2d3b32', // Dark Forest slate
            DEFAULT: '#1b241e', // Deep Moss Black
            dark: '#111713', // Deep Spruce Black
          }
        }
      },
      fontSize: {
        xs: 'var(--text-xs)',
        sm: 'var(--text-sm)',
        base: 'var(--text-base)',
        lg: 'var(--text-lg)',
        xl: 'var(--text-xl)',
        '2xl': 'var(--text-2xl)',
        '3xl': 'var(--text-3xl)',
        '4xl': 'var(--text-4xl)',
        '5xl': 'var(--text-5xl)',
      },
      backgroundImage: {
        'gov-gradient': 'linear-gradient(135deg, #2d6a4f 0%, #0077b6 50%, #d97706 100%)',
        'glass-gradient': 'linear-gradient(135deg, rgba(253, 251, 247, 0.8) 0%, rgba(253, 251, 247, 0.4) 100%)',
        'glass-dark': 'linear-gradient(135deg, rgba(27, 36, 30, 0.85) 0%, rgba(17, 23, 19, 0.75) 100%)',
      },
      backdropBlur: {
        xs: '2px',
      }
    },
  },
  plugins: [],
}
