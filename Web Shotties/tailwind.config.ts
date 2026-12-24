const v = (name: string) => `rgb(var(--c-${name}) / <alpha-value>)`;
export default { content: ["./src/**/*.{ts,tsx}"], theme: { extend: {
  colors: {
    // Giá trị thật của từng màu (tối và sáng) nằm ở src/app/themes.css. Màu gốc lấy từ logo SHOTTIES.
    white: v("white"), ink: v("ink"), navy: v("navy"), surface: v("surface"), neon: v("neon"), azure: v("azure"), lav: v("lav"), pink: v("pink"), blush: v("blush"), coral: v("coral"), gold: v("gold"), teal: v("teal"), cyan: v("cyan"), danger: v("danger"), ok: v("ok"), muted: v("muted"), soft: v("soft"), "tint-violet": v("tint-violet"), "tint-pink": v("tint-pink"), "tint-coral": v("tint-coral"), "tint-gold": v("tint-gold"), "tint-teal": v("tint-teal"), "tint-cyan": v("tint-cyan"), "tint-green": v("tint-green"), "tint-red": v("tint-red"), "on-accent": v("on-accent"), violet: "#9A3FEA", deep: "#35105B" },
  fontFamily: { display: ["var(--display)"] },
  boxShadow: { glow: "0 0 0 1px rgba(196,91,255,.35), 0 18px 50px -14px rgba(154,63,234,.6)", lift: "0 22px 44px -20px rgba(0,0,0,.75)", pinkglow: "0 14px 34px -12px rgba(255,105,180,.7)" },
} } };
