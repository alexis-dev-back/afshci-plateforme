/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{js,ts,jsx,tsx}"],
  theme: {
    extend: {
      colors: {
        brand: {
          50: "#F9F3FC",
          100: "#F2E6F8",
          200: "#E5CEF1",
          300: "#D0A8E4",
          400: "#B67BD1",
          500: "#9A53BA",
          600: "#80379F",
          700: "#692A84",
          800: "#54206A",
          900: "#421953",
          950: "#2A0B3B",
        },
        gold: {
          50: "#FDF8EC",
          100: "#FAEDCC",
          200: "#F4D997",
          300: "#EDC25F",
          400: "#E8A93B",
          500: "#D68C22",
          600: "#B96F1D",
          700: "#95531C",
          800: "#7A431E",
          900: "#68391D",
        },
        ink: {
          50: "#F8F7FA",
          100: "#F0EEF4",
          200: "#E4E0EA",
          300: "#C9C5D3",
          400: "#A39DAF",
          500: "#817A8F",
          600: "#655E74",
          700: "#4D465C",
          800: "#332D42",
          900: "#211C2E",
        },
        canvas: "#F5F4F8",
      },
      screens: {
        "3xl": "1650px",
      },
      fontFamily: {
        sans: [
          '"Plus Jakarta Sans Variable"',
          '"Plus Jakarta Sans"',
          '"Inter Variable"',
          "Inter",
          "ui-sans-serif",
          "system-ui",
          "-apple-system",
          "Segoe UI",
          "sans-serif",
        ],
      },
      backgroundImage: {
        sidebar:
          "radial-gradient(115% 48% at 0% 0%, rgba(190, 102, 208, 0.28) 0%, rgba(190, 102, 208, 0) 62%), linear-gradient(180deg, #3B0D4E 0%, #330E44 44%, #341046 100%)",
      },
      boxShadow: {
        card: "0 4px 20px -8px rgba(43, 11, 59, 0.08), 0 1px 2px rgba(43, 11, 59, 0.04)",
        raised:
          "0 18px 42px -18px rgba(43, 11, 59, 0.24), 0 4px 12px rgba(43, 11, 59, 0.05)",
        sidebar: "8px 0 36px rgba(26, 6, 38, 0.18)",
      },
      keyframes: {
        "fade-in": {
          from: { opacity: "0" },
          to: { opacity: "1" },
        },
        "hero-in": {
          from: { opacity: "0", transform: "translateY(18px)" },
          to: { opacity: "1", transform: "translateY(0)" },
        },
        "hero-zoom": {
          from: { transform: "scale(1.02)" },
          to: { transform: "scale(1.1)" },
        },
        "scale-in": {
          from: { opacity: "0", transform: "translateY(8px) scale(0.985)" },
          to: { opacity: "1", transform: "translateY(0) scale(1)" },
        },
        "slide-in-right": {
          from: { opacity: "0", transform: "translateX(16px)" },
          to: { opacity: "1", transform: "translateX(0)" },
        },
        "fade-up": {
          from: { opacity: "0", transform: "translateY(6px)" },
          to: { opacity: "1", transform: "translateY(0)" },
        },
      },
      animation: {
        "fade-in": "fade-in 160ms ease-out",
        "hero-in": "hero-in 700ms cubic-bezier(0.22, 1, 0.36, 1) both",
        "hero-zoom": "hero-zoom 9s ease-out both",
        "scale-in": "scale-in 180ms ease-out",
        "slide-in-right": "slide-in-right 220ms ease-out",
        "fade-up": "fade-up 220ms ease-out",
      },
    },
  },
  plugins: [],
};
