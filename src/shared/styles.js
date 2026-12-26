export function applyStyles(root, css) {
  if ("adoptedStyleSheets" in root && typeof CSSStyleSheet !== "undefined") {
    try {
      const sheet = new CSSStyleSheet();
      sheet.replaceSync(css);
      root.adoptedStyleSheets = [...root.adoptedStyleSheets, sheet];
      return;
    } catch { /* Older browsers can use a style element. */ }
  }
  const style = document.createElement("style");
  style.textContent = css;
  (root.head || root).append(style);
}
