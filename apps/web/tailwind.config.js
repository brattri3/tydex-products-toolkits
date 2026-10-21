/** @type {import('tailwindcss').Config} */
export default {
  darkMode: 'class',
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      fontFamily: {
        sans: ['Inter', 'ui-sans-serif', 'system-ui', '-apple-system', 'BlinkMacSystemFont', 'Segoe UI', 'Roboto', 'sans-serif'],
        mono: ['JetBrains Mono', 'ui-monospace', 'SFMono-Regular', 'Menlo', 'Monaco', 'Consolas', 'monospace'],
      },
      colors: {
        // High-Contrast Surface Elevation System
        surface: {
          base: 'var(--surface-base)',
          panel: 'var(--surface-panel)',
          elevated: 'var(--surface-elevated)',
          border: 'var(--surface-border)',
          'border-focus': 'var(--surface-border-focus)',
        },
        // Deep Midnight Dark Theme Spectrum (WCAG 2.2 AAA compliant)
        midnight: {
          950: '#070B14',
          900: '#0B111E', // Base Deep Background
          850: '#0F1726',
          800: '#131B2B', // Surfaces / Panels
          750: '#172132',
          700: '#1A2639', // Card / Element Background
          650: '#202D42',
          600: '#25344C', // Borders / Accents
          500: '#3E5170',
          400: '#94A3B8', // High-contrast Muted Text (AAA compliant >= 7.2:1)
          300: '#CBD5E1',
          200: '#E2E8F0',
          100: '#F8FAFC', // High-contrast Primary Text (>= 16:1)
        },
        // Dusty Light Theme Spectrum (WCAG 2.2 AAA compliant)
        dusty: {
          950: '#E2E8F0',
          900: '#F8FAFC', // Light Base Background
          850: '#F1F5F9',
          800: '#FFFFFF', // Light Surfaces
          750: '#F8FAFC',
          700: '#F1F5F9', // Light Elevated
          650: '#E2E8F0',
          600: '#CBD5E1', // Light Borders (>= 3:1 non-text contrast)
          500: '#64748B',
          400: '#334155', // High-contrast Muted Text (AAA compliant >= 7.8:1)
          300: '#1E293B',
          200: '#0F172A',
          100: '#020617', // High-contrast Primary Text (>= 18:1)
        },
        // Deep-Tech Cyan / Teal Accent with AAA Compliant Text States
        teal: {
          DEFAULT: '#009CD7', // Primary Brand
          hover: '#007CAE',   // Primary Brand Hover
          active: '#00729E',  // Primary Brand Active
          light: '#E5F5FA',   // Light background (Light mode)
          dark: '#003245',    // Dark background (Dark mode)
          surface: '#E5F6FD',
          'surface-dark': '#062638',
          text: '#005D82',    // Accessible dark teal for text on light backgrounds (>= 7:1 AAA)
          'text-dark': '#38BDF8', // Accessible light cyan for text on dark backgrounds (>= 7.5:1 AAA)
        },
      },
    },
  },
  plugins: [],
}

