/** Design tokens for the whole web app (colors, fonts, radius, shadows). */
export default {
  content: ["./index.html", "./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        brand: { 900: "#0C2E23", 800: "#123D2F", 700: "#1E4A3A", 600: "#2E5E4C" },
        accent: { DEFAULT: "#B6E25A", hover: "#A3D148", soft: "#F1F9E1" },
        bg: "#F6F8F7",
        line: "#E3EAE6",
        ink: { DEFAULT: "#17261F", 2: "#5B7368", 3: "#8A9C93" },
      },
      fontFamily: {
        sans: ["Inter", "system-ui", "sans-serif"],
        display: ['"Space Grotesk"', "Inter", "sans-serif"],
      },
      borderRadius: { md: "8px", lg: "12px", xl: "16px" },
      boxShadow: {
        card: "0 1px 2px rgba(12,46,35,0.06)",
        pop: "0 8px 24px rgba(12,46,35,0.12)",
      },
    },
  },
  plugins: [],
};
