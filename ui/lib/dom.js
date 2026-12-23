/** Construction du DOM. Toute donnée passe par un nœud texte : rien de ce qui vient d'une source n'est lu comme du HTML. */
const SVG = "http://www.w3.org/2000/svg";
const SVG_TAGS = new Set(["svg", "g", "path", "circle", "rect", "line", "text", "polyline", "polygon", "ellipse", "title", "defs", "clipPath", "tspan"]);

export function h(tag, props = {}, ...children) {
  const el = SVG_TAGS.has(tag) ? document.createElementNS(SVG, tag) : document.createElement(tag);
  for (const [k, v] of Object.entries(props ?? {})) {
    if (v === null || v === undefined || v === false) continue;
    if (k.startsWith("on")) el.addEventListener(k.slice(2).toLowerCase(), v);
    else if (k === "style") for (const [p, x] of Object.entries(v)) el.style.setProperty(p, x);
    else if (k === "value" || k === "checked" || k === "disabled" || k === "selected") el[k] = v;
    else el.setAttribute(k === "class" ? "class" : k, v === true ? "" : v);
  }
  append(el, children);
  return el;
}

export function append(el, children) {
  for (const c of children.flat(4)) if (c !== null && c !== undefined && c !== false && c !== "") el.append(c instanceof Node ? c : String(c));
  return el;
}

/** Remplace le contenu en gardant le focus et le défilement quand l'élément actif existe encore. */
export function fill(el, ...children) {
  const active = document.activeElement;
  const key = active && el.contains(active) ? (active.dataset?.key ?? active.id) : null;
  const caret = key && "selectionStart" in active ? active.selectionStart : null;
  const scrolls = [...el.querySelectorAll("[data-scroll]")].map((s) => [s.dataset.scroll, s.scrollTop, s.scrollLeft]);
  el.replaceChildren();
  append(el, children);
  for (const [name, top, left] of scrolls) {
    const s = el.querySelector(`[data-scroll="${name}"]`);
    if (s) {
      s.scrollTop = top;
      s.scrollLeft = left;
    }
  }
  if (key) {
    const next = el.querySelector(`[data-key="${CSS.escape(key)}"]`) ?? document.getElementById(key);
    next?.focus({ preventScroll: true });
    if (caret !== null)
      try {
        next?.setSelectionRange(caret, caret);
      } catch {
        /* champ sans curseur */
      }
  }
  return el;
}

export const button = (label, onclick, props = {}) => h("button", { type: "button", onclick, ...props, class: `btn ${props.class ?? ""}`.trim() }, label);
export const empty = (text, action) => h("div", { class: "empty" }, h("p", {}, text), action);
