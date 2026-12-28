const SVG = "http://www.w3.org/2000/svg";
const picture = (svg: Element) =>
  `data:image/svg+xml,${encodeURIComponent(new XMLSerializer().serializeToString(svg))}`;

/** One of T3's drawn project icons as an image address, which the farm's own page can show. */
export function iconPicture(drawn: Element): string | null {
  const image = drawn.querySelector<HTMLImageElement>("img:not([hidden])");
  if (image) return image.src;

  const svg = drawn.querySelector("svg");
  if (svg) {
    const copy = svg.cloneNode(true) as SVGSVGElement;
    copy.removeAttribute("class");
    copy.setAttribute("xmlns", SVG);
    copy.setAttribute("width", "96");
    copy.setAttribute("height", "96");
    copy.style.color = getComputedStyle(svg).color;
    copy.style.fontFamily = "ui-monospace, Consolas, Menlo, monospace";
    // Letters come with their own tile; a line icon needs room inside ours.
    if (!svg.querySelector("text")) copy.setAttribute("viewBox", "-4 -4 32 32");
    return picture(copy);
  }

  const emoji = drawn.textContent?.trim();
  if (!emoji) return null;
  const root = document.createElementNS(SVG, "svg");
  root.setAttribute("viewBox", "0 0 32 32");
  root.setAttribute("width", "96");
  root.setAttribute("height", "96");
  const text = document.createElementNS(SVG, "text");
  text.setAttribute("x", "16");
  text.setAttribute("y", "17");
  text.setAttribute("font-size", "24");
  text.setAttribute("text-anchor", "middle");
  text.setAttribute("dominant-baseline", "central");
  text.textContent = emoji;
  root.append(text);
  return picture(root);
}
