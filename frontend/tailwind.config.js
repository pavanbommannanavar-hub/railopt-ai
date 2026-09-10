/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{js,ts,jsx,tsx}"],
  theme: {
    extend: {
      colors: {
        rail: {
          bg: '#0a0f0d',
          panel: '#101714',
          panel2: '#141d19',
          line: '#22322b',
          amber: '#f2a93b',
          green: '#3fd67a',
          red: '#ef4a4a',
          text: '#e7efe9',
          muted: '#7d9186',
        },
      },
      fontFamily: {
        display: ['"Space Grotesk"', 'sans-serif'],
        mono: ['"IBM Plex Mono"', 'monospace'],
        body: ['"Inter"', 'sans-serif'],
      },
    },
  },
  plugins: [],
}
