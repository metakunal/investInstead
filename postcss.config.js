import autoprefixer from "autoprefixer";
import tailwindcss from "tailwindcss";

/**
 * Converts `rem` units inside Shadow DOM content styles to fixed `px` (1rem = 16px)
 * so merchant site root font-size overrides (e.g. `html { font-size: 62.5% }`)
 * cannot shrink or bloat the injected badge and card.
 */
const shadowDomRemToPx = {
  postcssPlugin: "shadow-dom-rem-to-px",
  OnceExit(root) {
    const file = (root.source?.input?.file || "")
      .split("?")[0]
      .replace(/\\/g, "/");
    if (!file.endsWith("src/styles/content.css")) return;
    root.walkDecls((decl) => {
      if (decl.value.includes("rem")) {
        decl.value = decl.value.replace(
          /(-?\d*\.?\d+)rem\b/g,
          (_, num) => `${Math.round(parseFloat(num) * 16 * 1000) / 1000}px`,
        );
      }
    });
  },
};

export default {
  plugins: [tailwindcss(), autoprefixer(), shadowDomRemToPx],
};
