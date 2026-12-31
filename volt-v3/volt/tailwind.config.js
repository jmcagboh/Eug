/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        ink: '#080A0D',
        metal: '#A7ADB5',
        electric: '#3478F6',
        panel: '#171B22',
      },
      fontFamily: {
        display: ['"Space Grotesk"', 'Sora', 'sans-serif'],
        body: ['Inter', 'sans-serif'],
      },
    },
  },
  plugins: [],
}