/** @type {import('tailwindcss').Config} */
module.exports = {
  content: ['./app/**/*.{js,jsx,ts,tsx}', './components/**/*.{js,jsx,ts,tsx}'],
  presets: [require('nativewind/preset')],
  darkMode: 'class',
  theme: {
    extend: {
      fontFamily: {
        sans: ['PlusJakartaSans_400Regular'],
        'sans-medium': ['PlusJakartaSans_500Medium'],
        'sans-semibold': ['PlusJakartaSans_600SemiBold'],
        'sans-bold': ['PlusJakartaSans_700Bold'],
        display: ['PlayfairDisplay_700Bold'],
        'display-regular': ['PlayfairDisplay_400Regular'],
      },
      colors: {
        background: '#0e0e17',
        foreground: '#e8eaf0',
        card: '#1a1a2e',
        primary: { DEFAULT: '#8b5cf6', foreground: '#ffffff' },
        secondary: { DEFAULT: '#4361ee', foreground: '#ffffff' },
        accent: { DEFAULT: '#9d4edd', foreground: '#ffffff' },
        muted: { DEFAULT: '#1f1f35', foreground: '#6b7299' },
        amber: { DEFAULT: '#f59e0b', foreground: '#000000' },
        teal: { DEFAULT: '#2dd4bf', foreground: '#000000' },
        destructive: { DEFAULT: '#dc2626', foreground: '#ffffff' },
        border: '#252540',
        input: '#252540',
        ring: '#8b5cf6',
      },
      borderRadius: {
        '2xl': '16px',
        '3xl': '24px',
        '4xl': '32px',
      },
    },
  },
  plugins: [],
};
