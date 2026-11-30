/** @type {import('tailwindcss').Config} */
export default {
  content: ["./src/**/*.{ts,tsx,html}", "./popup.html"],
  theme: {
    extend: {
      colors: {
        fare: {
          canvas: "#f4f5f0",
          rail: "#eaede6",
          tint: "#e8efe9",
          ink: "#131815",
          muted: "#444d46",
          rule: "#c8cfc4",
          pine: "#0d5c3d",
          cobalt: "#1d4ed8",
          crimson: "#991b1b",
        },
      },
      fontFamily: {
        sans: [
          "ui-sans-serif",
          "system-ui",
          "-apple-system",
          "BlinkMacSystemFont",
          "Segoe UI",
          "sans-serif",
        ],
      },
    },
  },
  plugins: [],
};
