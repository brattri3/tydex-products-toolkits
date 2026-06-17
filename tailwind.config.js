/** @type {import('tailwindcss').Config} */
export default {
  darkMode: 'class',
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        // Deep Midnight & Dusty Teal Color Palette
        midnight: {
          900: '#0B111E', // Base Deep Background
          800: '#131B2B', // Surfaces / Panels
          700: '#1A2639', // Card / Element Background
          600: '#25344C', // Borders / Accents
          400: '#899DB7', // Muted Text
          100: '#E4EAF1', // Primary Text
        },
        dusty: {
          900: '#F0F4F8', // Light Base Background (Cool pearl)
          800: '#FFFFFF', // Light Surfaces
          700: '#F8FAFC', // Light Elevated
          600: '#DDE4ED', // Light Borders
          400: '#64748B', // Light Muted Text
          100: '#1E293B', // Light Primary Text
        },
        teal: {
          DEFAULT: '#009CD7', // Primary Brand
          hover: '#007CAE',   // Primary Brand Hover
          light: '#E5F5FA',   // Light background (Light mode)
          dark: '#003245',    // Dark background (Dark mode)
        }
      }
    },
  },
  plugins: [],
}
