import type { FontKey } from "../shared/protocol";
import { CJK_FALLBACK, FONT_FAMILIES } from "../shared/styles";
import { FONT_DATA } from "./font-data";

const WEIGHT_RANGE: Record<FontKey, string> = {
  "display-heavy": "400",
  "editorial-serif": "400",
  grotesk: "300 700",
  "body-sans": "100 1000",
  mono: "100 800",
};

export function fontFaceCss(fontKeys: readonly FontKey[]): string {
  return fontKeys
    .map(
      (key) =>
        `@font-face{font-family:${FONT_FAMILIES[key]};font-style:normal;font-weight:${WEIGHT_RANGE[key]};font-display:swap;src:url(${FONT_DATA[key]}) format("woff2");}`,
    )
    .join("");
}

export function injectFonts(html: string, fontKeys: readonly FontKey[]): string {
  if (fontKeys.length === 0) return html;
  const style = `<style data-atoms-fonts>${fontFaceCss(fontKeys)}</style>`;
  const head = /<head[^>]*>/i.exec(html);
  if (head !== null) {
    const at = head.index + head[0].length;
    return html.slice(0, at) + style + html.slice(at);
  }
  const htmlTag = /<html[^>]*>/i.exec(html);
  if (htmlTag !== null) {
    const at = htmlTag.index + htmlTag[0].length;
    return `${html.slice(0, at)}<head>${style}</head>${html.slice(at)}`;
  }
  return style + html;
}

export const PREVIEW_CSP = [
  "sandbox allow-scripts allow-forms",
  "default-src 'none'",
  "script-src 'unsafe-inline'",
  "style-src 'unsafe-inline'",
  "img-src data:",
  "font-src data:",
  "connect-src 'none'",
  "form-action 'none'",
  "base-uri 'none'",
].join("; ");

export const CJK_STACK = CJK_FALLBACK;