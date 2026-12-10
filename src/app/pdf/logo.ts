// The logo for the PDFs (owner, 2026-12-10): src/app/brand/conflu-logo.svg, the same file the site shows, read into
// shapes that @react-pdf/renderer can draw (it can't place an SVG file as an image). Only what the logo uses is read:
// paths, circles and one group transform; anything else throws, so a new logo can't be drawn half.
import logoSvg from "../brand/conflu-logo.svg?raw";

export interface LogoShape {
  kind: "path" | "circle";
  d?: string; cx?: number; cy?: number; r?: number;
  fill?: string; fillRule?: "evenodd" | "nonzero"; stroke?: string; strokeWidth?: number;
  strokeLinecap?: "round" | "butt" | "square"; strokeLinejoin?: "round" | "miter" | "bevel";
  /** The enclosing <g>'s transform, if any. */
  transform?: string;
}

const attr = (tag: string, name: string) => new RegExp(`\\s${name}="([^"]*)"`).exec(tag)?.[1];

export function parseLogo(svg: string): { viewBox: string; shapes: LogoShape[] } {
  const viewBox = attr(/<svg\b[^>]*>/.exec(svg)?.[0] ?? "", "viewBox");
  if (!viewBox) throw new Error("logo: no viewBox");
  const shapes: LogoShape[] = [];
  const groups: (string | undefined)[] = [];
  for (const m of svg.matchAll(/<(\/?)([a-z]+)\b[^>]*>/g)) {
    const [tag, close, name] = m;
    if (name === "svg") continue;
    if (name === "g") { if (close) groups.pop(); else groups.push(attr(tag, "transform")); continue; }
    if (close) continue;
    if (name !== "path" && name !== "circle") throw new Error(`logo: can't draw <${name}>`);
    const num = (n: string) => { const v = attr(tag, n); return v === undefined ? undefined : Number(v); };
    const transform = groups.filter(Boolean).join(" ") || undefined;
    shapes.push({
      kind: name, ...(name === "path" ? { d: attr(tag, "d") } : { cx: num("cx"), cy: num("cy"), r: num("r") }),
      fill: attr(tag, "fill") === "none" ? undefined : attr(tag, "fill"),
      fillRule: attr(tag, "fill-rule") as LogoShape["fillRule"], stroke: attr(tag, "stroke"), strokeWidth: num("stroke-width"),
      strokeLinecap: attr(tag, "stroke-linecap") as LogoShape["strokeLinecap"], strokeLinejoin: attr(tag, "stroke-linejoin") as LogoShape["strokeLinejoin"],
      transform,
    });
  }
  return { viewBox, shapes };
}

export const LOGO = parseLogo(logoSvg);
