// Media Faktory Ops v5 — Tailwind build config (npm run build:css)
// Colours point at CSS variables in css/theme.css so one class set serves dark and light themes.
module.exports = {
  darkMode: "class",
  content: ["./index.html", "./js/*.js"],
  safelist: [{ pattern: /^(bg|text|border)-(emerald|amber|red|sky|cyan|purple|rose|slate|brand)-(300|400|500|600)(\/(10|15|20|30|40))?$/ }],
  theme: {
    colors: require("./tailwind.colors.js"),
    extend: {
      fontFamily: {
        sans: ["Inter", "ui-sans-serif", "system-ui", "Segoe UI", "Roboto", "sans-serif"],
        mono: ["JetBrains Mono", "ui-monospace", "SFMono-Regular", "Menlo", "monospace"]
      },
      fontSize: { xs: ["0.8125rem", { lineHeight: "1.15rem" }] }
    }
  }
};
