/** Graphe de l'atlas : disposition par forces écrite pour Genesis, dessin sur toile, navigation souris et clavier. */
import { FAMILIES, familyOf } from "./parts.js";

const SHAPES = {
  circle: (g, r) => g.arc(0, 0, r, 0, 7),
  square: (g, r) => g.rect(-r * 0.88, -r * 0.88, r * 1.76, r * 1.76),
  diamond: (g, r) => poly(g, r * 1.2, 4, -Math.PI / 2),
  triangle: (g, r) => poly(g, r * 1.25, 3, -Math.PI / 2),
  hexagon: (g, r) => poly(g, r * 1.08, 6, 0),
};
function poly(g, r, n, turn) {
  for (let i = 0; i < n; i++) {
    const a = turn + (i / n) * Math.PI * 2;
    g[i ? "lineTo" : "moveTo"](Math.cos(a) * r, Math.sin(a) * r);
  }
  g.closePath();
}
export function drawShape(g, family, r) {
  g.beginPath();
  SHAPES[FAMILIES[family][1]](g, r);
}

export class Graph {
  constructor(canvas, { nodes, edges, focus }, { onopen, reduced }) {
    this.canvas = canvas;
    this.g = canvas.getContext("2d");
    this.onopen = onopen;
    this.reduced = reduced;
    this.nodes = nodes.map((n, i) => ({
      ...n,
      family: familyOf(n.type),
      x: Math.cos(i * 2.4) * 22 * Math.sqrt(i + 1),
      y: Math.sin(i * 2.4) * 22 * Math.sqrt(i + 1),
      vx: 0,
      vy: 0,
      degree: 0,
    }));
    const by = new Map(this.nodes.map((n) => [n.id, n]));
    this.edges = edges.map((e) => ({ ...e, a: by.get(e.from), b: by.get(e.to) })).filter((e) => e.a && e.b);
    for (const e of this.edges) {
      e.a.degree += 1;
      e.b.degree += 1;
    }
    for (const n of this.nodes) n.r = 5 + Math.min(13, Math.sqrt(n.degree) * 2.4) + (n.id === focus ? 4 : 0);
    this.picked = by.get(focus) ?? null;
    this.view = { x: 0, y: 0, k: 1 };
    this.heat = 1;
    this.css = getComputedStyle(document.body);
    this.colors = Object.fromEntries(Object.entries(FAMILIES).map(([f, [v]]) => [f, this.css.getPropertyValue(v).trim()]));
    this.ink = this.css.getPropertyValue("--ink").trim();
    this.solid = this.css.getPropertyValue("--solid").trim();
    this.accent = this.css.getPropertyValue("--accent").trim();
    for (let i = 0; i < (reduced ? 320 : 140); i++) this.step();
    this.observer = new ResizeObserver(() => {
      this.size();
      this.fit();
      this.paint();
    });
    this.observer.observe(canvas);
    this.bind();
    if (!reduced) this.loop();
  }

  step() {
    const { nodes, edges } = this;
    const heat = this.heat;
    for (let i = 0; i < nodes.length; i++) {
      const a = nodes[i];
      for (let j = i + 1; j < nodes.length; j++) {
        const b = nodes[j];
        let dx = a.x - b.x;
        let dy = a.y - b.y;
        const d2 = Math.max(dx * dx + dy * dy, 30);
        const f = (2600 / d2) * heat;
        const d = Math.sqrt(d2);
        dx /= d;
        dy /= d;
        a.vx += dx * f;
        a.vy += dy * f;
        b.vx -= dx * f;
        b.vy -= dy * f;
      }
      a.vx -= a.x * 0.0052 * heat;
      a.vy -= a.y * 0.0075 * heat;
    }
    for (const { a, b } of edges) {
      const dx = b.x - a.x;
      const dy = b.y - a.y;
      const d = Math.hypot(dx, dy) || 1;
      const f = ((d - 74) * 0.05 * heat) / Math.sqrt(Math.max(1, Math.min(a.degree, b.degree)));
      a.vx += (dx / d) * f;
      a.vy += (dy / d) * f;
      b.vx -= (dx / d) * f;
      b.vy -= (dy / d) * f;
    }
    for (const n of nodes) {
      if (n === this.dragged) {
        n.vx = n.vy = 0;
        continue;
      }
      n.x += Math.max(-24, Math.min(24, n.vx));
      n.y += Math.max(-24, Math.min(24, n.vy));
      n.vx *= 0.62;
      n.vy *= 0.62;
    }
    this.heat = Math.max(0, heat * 0.988 - 0.0004);
  }

  loop() {
    this.frame = requestAnimationFrame(() => {
      if (this.heat > 0.01) {
        this.step();
        this.fitSoft();
        this.paint();
      }
      this.loop();
    });
  }
  size() {
    const d = Math.min(devicePixelRatio, 2);
    this.w = this.canvas.clientWidth;
    this.h = this.canvas.clientHeight;
    this.d = d;
    this.canvas.width = this.w * d;
    this.canvas.height = this.h * d;
  }

  target() {
    const xs = this.nodes.map((n) => n.x);
    const ys = this.nodes.map((n) => n.y);
    if (!xs.length) return this.view;
    const x0 = Math.min(...xs) - 70;
    const x1 = Math.max(...xs) + 70;
    const y0 = Math.min(...ys) - 40;
    const y1 = Math.max(...ys) + 40;
    const top = 170;
    const bottom = 60;
    const k = Math.min(1.9, this.w / (x1 - x0), (this.h - top - bottom) / (y1 - y0));
    return { k, x: this.w / 2 - ((x0 + x1) / 2) * k, y: top + (this.h - top - bottom) / 2 - ((y0 + y1) / 2) * k };
  }
  fit() {
    this.view = this.target();
  }
  fitSoft() {
    if (this.touched) return;
    const t = this.target();
    for (const k of ["x", "y", "k"]) this.view[k] += (t[k] - this.view[k]) * 0.08;
  }

  paint() {
    const { g, view } = this;
    if (!this.w) return;
    g.setTransform(this.d, 0, 0, this.d, 0, 0);
    g.clearRect(0, 0, this.w, this.h);
    const near = this.picked
      ? new Set([this.picked, ...this.edges.filter((e) => e.a === this.picked || e.b === this.picked).flatMap((e) => [e.a, e.b])])
      : null;
    const at = (n) => [n.x * view.k + view.x, n.y * view.k + view.y];
    for (const e of this.edges) {
      const on = near && (e.a === this.picked || e.b === this.picked);
      g.globalAlpha = near ? (on ? 0.9 : 0.1) : 0.34;
      g.strokeStyle = this.ink;
      g.lineWidth = Math.min(3, 0.8 + (e.sources - 1) * 0.5);
      g.setLineDash(e.status === "verified" ? [] : [4, 5]);
      g.beginPath();
      g.moveTo(...at(e.a));
      g.lineTo(...at(e.b));
      g.stroke();
    }
    g.setLineDash([]);
    const boxes = [];
    const order = [...this.nodes].sort((a, b) => (b === this.picked) - (a === this.picked) || b.degree - a.degree);
    for (const n of [...order].reverse()) {
      const [x, y] = at(n);
      g.save();
      g.translate(x, y);
      g.globalAlpha = near && !near.has(n) ? 0.2 : 1;
      drawShape(g, n.family, n.r);
      g.fillStyle = n.status === "verified" ? this.colors[n.family] : this.solid;
      g.fill();
      g.lineWidth = n === this.picked ? 3 : 2;
      g.strokeStyle = n === this.picked ? this.accent : n.status === "verified" ? this.solid : this.colors[n.family];
      g.stroke();
      g.restore();
    }
    g.textAlign = "center";
    g.textBaseline = "top";
    g.direction = "ltr";
    for (const n of order) {
      if (near && !near.has(n)) continue;
      const [x, y] = at(n);
      const strong = n === this.picked || n === this.hover;
      const size = strong ? 15 : 13.5;
      g.font = `${strong ? 600 : 400} ${size}px ${this.css.getPropertyValue("--ui")}`;
      const label = n.label.length > 26 ? `${n.label.slice(0, 25)}…` : n.label;
      const w = g.measureText(label).width;
      const box = [x - w / 2 - 4, y + n.r + 2, x + w / 2 + 4, y + n.r + 6 + size];
      if (!strong && boxes.some((b) => box[0] < b[2] && box[2] > b[0] && box[1] < b[3] && box[3] > b[1])) continue;
      boxes.push(box);
      g.globalAlpha = 1;
      g.lineWidth = 4;
      g.lineJoin = "round";
      g.strokeStyle = this.solid;
      g.strokeText(label, x, y + n.r + 4);
      g.fillStyle = this.ink;
      g.fillText(label, x, y + n.r + 4);
    }
    g.globalAlpha = 1;
  }

  find(x, y) {
    let best = null;
    let d = 18;
    for (const n of this.nodes) {
      const k = Math.hypot(n.x * this.view.k + this.view.x - x, n.y * this.view.k + this.view.y - y) - n.r;
      if (k < d) {
        d = k;
        best = n;
      }
    }
    return best;
  }
  pick(n) {
    this.picked = n;
    this.paint();
    this.canvas.setAttribute("aria-label", n ? n.label : "");
    if (n) this.onopen(n.id);
  }

  bind() {
    const c = this.canvas;
    let start = null;
    c.onpointerdown = (e) => {
      c.setPointerCapture(e.pointerId);
      const n = this.find(e.offsetX, e.offsetY);
      start = { x: e.offsetX, y: e.offsetY, vx: this.view.x, vy: this.view.y, n, moved: false };
      if (n) this.dragged = n;
    };
    c.onpointermove = (e) => {
      if (!start) {
        const n = this.find(e.offsetX, e.offsetY);
        if (n !== this.hover) {
          this.hover = n;
          c.style.cursor = n ? "pointer" : "";
          this.paint();
        }
        return;
      }
      const dx = e.offsetX - start.x;
      const dy = e.offsetY - start.y;
      if (!start.moved && Math.hypot(dx, dy) < 4) return;
      start.moved = true;
      this.touched = true;
      if (start.n) {
        start.n.x = (e.offsetX - this.view.x) / this.view.k;
        start.n.y = (e.offsetY - this.view.y) / this.view.k;
        this.heat = Math.max(this.heat, 0.12);
        if (this.reduced) this.paint();
      } else {
        this.view.x = start.vx + dx;
        this.view.y = start.vy + dy;
        this.paint();
      }
    };
    c.onpointerup = () => {
      if (start && !start.moved) this.pick(start.n);
      start = null;
      this.dragged = null;
    };
    c.onwheel = (e) => {
      e.preventDefault();
      this.touched = true;
      const k = Math.exp(-e.deltaY * 0.0014);
      const nk = Math.max(0.25, Math.min(5, this.view.k * k));
      const f = nk / this.view.k;
      this.view.x = e.offsetX - (e.offsetX - this.view.x) * f;
      this.view.y = e.offsetY - (e.offsetY - this.view.y) * f;
      this.view.k = nk;
      this.paint();
    };
    c.onkeydown = (e) => {
      const dir = { ArrowRight: [1, 0], ArrowLeft: [-1, 0], ArrowDown: [0, 1], ArrowUp: [0, -1] }[e.key];
      if (e.key === "Enter" && this.picked) return this.onopen(this.picked.id);
      if (!dir) return;
      e.preventDefault();
      const from = this.picked ?? this.nodes[0];
      if (!from) return;
      const next = this.nodes
        .filter((n) => n !== from)
        .map((n) => {
          const dx = n.x - from.x;
          const dy = n.y - from.y;
          const along = dx * dir[0] + dy * dir[1];
          return { n, cost: along <= 0 ? Infinity : along + 2 * Math.abs(dx * dir[1] - dy * dir[0]) };
        })
        .sort((a, b) => a.cost - b.cost)[0];
      if (next && next.cost < Infinity) {
        this.picked = next.n;
        c.setAttribute("aria-label", next.n.label);
        this.paint();
      }
    };
  }
  destroy() {
    cancelAnimationFrame(this.frame);
    this.observer.disconnect();
  }
}
