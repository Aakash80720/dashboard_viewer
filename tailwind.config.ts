import type { Config } from "tailwindcss";

const config: Config = {
  content: [
    "./src/pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/components/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/app/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      colors: {
        bg: "#F8F7F4",
        surface: "#FFFFFF",
        "surface-2": "#F2F0EB",
        border: "#E5E2DA",
        "border-strong": "#C9C5BB",
        text: "#1A1916",
        "text-muted": "#6B6861",
        "text-subtle": "#9C9890",
        accent: "#C9920A",
        "accent-warm": "#D4A017",
        "accent-bg": "#FBF3DC",
        danger: "#D94F3D",
        "danger-bg": "#FDF1EF",
        success: "#3D7D5F",
        "success-bg": "#EEF7F3",
        info: "#2E6DA4",
        "info-bg": "#EDF3FB",
      },
      fontFamily: {
        display: ["var(--font-instrument)", "Georgia", "serif"],
        sans: ["var(--font-jakarta)", "system-ui", "sans-serif"],
        mono: ["var(--font-jetbrains)", "monospace"],
      },
      borderRadius: {
        sm: "4px",
        DEFAULT: "8px",
        md: "10px",
        lg: "14px",
        xl: "18px",
      },
      boxShadow: {
        card: "0 1px 3px rgba(26,25,22,0.06), 0 1px 2px rgba(26,25,22,0.04)",
        "card-hover": "0 4px 16px rgba(26,25,22,0.1), 0 1px 4px rgba(26,25,22,0.06)",
        widget: "0 2px 8px rgba(26,25,22,0.08), 0 1px 3px rgba(26,25,22,0.05)",
        "widget-drag": "0 16px 48px rgba(26,25,22,0.2), 0 4px 16px rgba(26,25,22,0.1)",
        modal: "0 24px 80px rgba(26,25,22,0.25), 0 4px 16px rgba(26,25,22,0.1)",
        accent: "0 4px 16px rgba(201,146,10,0.25)",
      },
      animation: {
        "fade-in": "fadeIn 0.3s ease forwards",
        "slide-up": "slideUp 0.4s cubic-bezier(0.16, 1, 0.3, 1) forwards",
        shimmer: "shimmer 1.5s infinite",
      },
      keyframes: {
        fadeIn: {
          from: { opacity: "0" },
          to: { opacity: "1" },
        },
        slideUp: {
          from: { opacity: "0", transform: "translateY(12px)" },
          to: { opacity: "1", transform: "translateY(0)" },
        },
        shimmer: {
          "0%": { backgroundPosition: "-200% 0" },
          "100%": { backgroundPosition: "200% 0" },
        },
      },
    },
  },
  plugins: [],
};

export default config;
