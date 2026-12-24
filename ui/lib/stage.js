/**
 * La lame : une seule scène pour toute l'application. Les huit organismes vivent dans la même toile et se
 * déplacent quand on change de vue. Un grain ne part que pour un événement réel du moteur.
 */
import { paintDust, paintOrganism } from "./organism.js";

export const FIELDS = {
  genesis: ["#1d4a63", "#12304a", "#0a1626"],
  council: ["#3d3a70", "#25234a", "#131228"],
  discovery: ["#145551", "#0e3a3b", "#071f22"],
  molecularis: ["#4e2b60", "#341d43", "#1a0e24"],
  clinica: ["#1d5340", "#13372b", "#091d17"],
  veritas: ["#612734", "#401922", "#200c12"],
  scriptoria: ["#fbfdfa", "#edf2ee", "#d5dfda"],
  visualis: ["#4b4522", "#332f17", "#1a180b"],
  mnemosyne: ["#2d3d70", "#1e2950", "#0f152b"],
};
/** Champ clair : le même filtre coloré, vu en pleine lumière. */
export const FIELDS_LIGHT = {
  genesis: ["#f4f9fb", "#e4eef3", "#cbdbe4"],
  council: ["#f7f6fc", "#eae9f6", "#d5d3ea"],
  discovery: ["#f2faf8", "#e0f0ed", "#c5dedb"],
  molecularis: ["#fbf6fc", "#f0e6f4", "#dfcfe6"],
  clinica: ["#f3faf6", "#e2f0e8", "#c8ded2"],
  veritas: ["#fdf6f6", "#f5e6e8", "#e6cfd3"],
  scriptoria: FIELDS.scriptoria,
  visualis: ["#fbf9f0", "#f1ecd9", "#dfd8bd"],
  mnemosyne: ["#f5f7fc", "#e5eaf6", "#ccd5ea"],
};
const rgb = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
const SLEEP_MS = 20_000;
const lerp = (a, b, k) => a + (b - a) * k;

export class Stage {
  constructor(canvas) {
    this.canvas = canvas;
    this.g = canvas.getContext("2d", { alpha: false });
    this.bodies = new Map();
    this.flights = [];
    this.rings = [];
    this.scene = { view: "genesis", civ: null };
    this.field = FIELDS.genesis.map(rgb);
    this.fieldTarget = this.field;
    this.reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
    this.last = 0;
    this.scroll = 0;
    new ResizeObserver(() => this.resize()).observe(canvas);
    document.addEventListener("visibilitychange", () => this.wake());
    this.active = performance.now();
    for (const type of ["pointermove", "keydown", "wheel"])
      addEventListener(
        type,
        () => {
          this.active = performance.now();
          this.wake();
        },
        { passive: true },
      );
  }

  palette(civ) {
    const set = this.light ? FIELDS_LIGHT : FIELDS;
    return set[civ] ?? set.genesis;
  }

  setLight(on) {
    if (this.light === on) return;
    this.light = on;
    this.fieldTarget = this.palette(this.scene.civ).map(rgb);
    this.active = performance.now();
    this.wake();
  }

  setReduced(on) {
    this.reduced = on || matchMedia("(prefers-reduced-motion: reduce)").matches;
    this.wake();
  }

  /** Met à jour les civilisations : taille selon le travail accompli, vitesse et éclat selon l'activité réelle. */
  setCivilizations(list) {
    for (const c of list) {
      const b = this.bodies.get(c.id) ?? { id: c.id, x: null, y: null, r: 20, a: 0, angle: Math.random() * 6, glow: 0 };
      const repaint = JSON.stringify(b.identity) !== JSON.stringify(c.identity);
      Object.assign(b, { identity: c.identity, activity: c.activity, done: c.stats.completed, relations: c.relations });
      if (repaint) {
        b.small = null;
        b.large = null;
      }
      this.bodies.set(c.id, b);
    }
    for (const id of [...this.bodies.keys()]) if (!list.some((c) => c.id === id)) this.bodies.delete(id);
    this.layout();
  }

  show(view, civ = null) {
    if (this.scene.view === view && this.scene.civ === civ) return;
    this.scene = { view, civ };
    this.active = performance.now();
    this.fieldTarget = this.palette(civ).map(rgb);
    this.layout();
  }

  resize() {
    const d = Math.min(devicePixelRatio || 1, 2);
    this.w = this.canvas.clientWidth;
    this.h = this.canvas.clientHeight;
    this.d = d;
    this.canvas.width = this.w * d;
    this.canvas.height = this.h * d;
    this.dust = this.w ? paintDust(this.w, this.h) : null;
    this.layout(true);
  }

  get rtl() {
    return document.documentElement.dir === "rtl";
  }

  /** Positions de l'accueil : le COUNCIL au centre, les autres en couronne. Titre et chiffres gardent leur place libre. */
  homeLayout() {
    const rail = innerWidth > 760 ? 248 : 0;
    const w = this.w - rail;
    const mirror = (x) => (this.rtl ? this.w - x : x);
    const around = [...this.bodies.values()].filter((b) => b.id !== "council");
    const crowd = Math.min(1, 9 / (around.length + 2) + 0.12);
    const ry = Math.max(90, (this.h - 215) / 2.45);
    const r = Math.min(ry * 0.285, w * 0.07) * crowd;
    const cx = rail + w * 0.55;
    const cy = 26 + r * 1.1 + ry;
    const places = new Map([["council", { x: mirror(cx), y: cy, r: Math.min(ry * 0.4, w * 0.1) }]]);
    around.forEach((b, i) => {
      const a = -Math.PI / 2 + (i / around.length) * Math.PI * 2;
      places.set(b.id, {
        x: mirror(cx + Math.cos(a) * w * 0.355),
        y: cy + Math.sin(a) * ry,
        r: r * (0.84 + Math.min(0.26, Math.log10(1 + (b.done ?? 0)) * 0.1)),
      });
    });
    return places;
  }

  /** L'organisme d'une vue défile avec son contenu : il ne passe jamais sous le texte. */
  setScroll(top) {
    if (this.scroll !== top) {
      this.scroll = top;
      this.wake();
      if (this.reduced) this.settling = true;
    }
  }

  layout(jump = false) {
    if (!this.w) return;
    const home = this.homeLayout();
    const { view, civ } = this.scene;
    for (const b of this.bodies.values()) {
      const p = home.get(b.id);
      let t;
      if (view === "genesis") t = { ...p, a: 1 };
      else if (b.id === civ) {
        const r = Math.min(330, this.w * 0.25);
        t = { x: this.rtl ? r * 0.42 : this.w - r * 0.42, y: -r * 0.33, r, a: 1 };
      } else t = { x: p.x, y: p.y + this.h * 0.25, r: p.r * 0.6, a: 0 };
      b.target = t;
      if (b.x === null || jump || this.reduced) Object.assign(b, t);
    }
    this.onLayout?.(home);
    this.settling = true;
    this.wake();
  }

  /** Un échange réel entre deux civilisations. */
  flight(from, to) {
    this.active = performance.now();
    if (from === to || !this.bodies.has(from) || !this.bodies.has(to) || this.scene.view !== "genesis" || this.reduced) return;
    if (this.flights.length < 60) this.flights.push({ from, to, t: 0 });
    this.wake();
  }

  /** Onde autour d'une civilisation : fin de mission, publication. */
  ring(id, strong = false) {
    if (this.reduced || !this.bodies.has(id) || this.rings.length > 24) return;
    this.rings.push({ id, t: 0, strong });
    this.wake();
  }

  wake() {
    if (this.frame || document.hidden || !this.w) return;
    this.frame = requestAnimationFrame((t) => this.tick(t));
  }

  tick(now) {
    this.frame = null;
    const dt = Math.min(0.05, (now - this.last) / 1000 || 0.016);
    const lively = this.settling || this.flights.length || this.rings.length;
    // Sans geste ni événement depuis un moment, la lame s'endort : une application ouverte toute la journée ne doit rien coûter.
    if (!lively && now - this.active > SLEEP_MS) return;
    // Au repos, vingt images par seconde suffisent à une rotation lente.
    if (!lively && now - this.last < 48) {
      this.wake();
      return;
    }
    this.last = now;
    this.draw(dt);
    if (!this.reduced || this.settling) this.wake();
  }

  sprite(b) {
    const large = this.scene.civ === b.id;
    const size = Math.round((large ? b.target.r : Math.max(60, b.target.r)) * 2.5 * this.d);
    const slot = large ? "large" : "small";
    if (!b[slot] || Math.abs(b[slot].width - size) > size * 0.2) b[slot] = paintOrganism(b.identity, size);
    if (!large) b.large = null;
    return b[slot];
  }

  draw(dt) {
    const { g, w, h, d } = this;
    const k = this.reduced ? 1 : 1 - Math.exp(-dt * 6.5);
    let moving = false;
    this.field = this.field.map((c, i) =>
      c.map((v, j) => {
        const n = lerp(v, this.fieldTarget[i][j], k);
        if (Math.abs(n - this.fieldTarget[i][j]) > 0.6) moving = true;
        return n;
      }),
    );
    const css = this.field.map((c) => `rgb(${c.map(Math.round).join(" ")})`);
    g.setTransform(d, 0, 0, d, 0, 0);
    const cx = this.scene.view === "genesis" ? w * 0.55 : this.rtl ? w * 0.2 : w * 0.8;
    const cy = this.scene.view === "genesis" ? h * 0.46 : h * 0.12;
    const fill = g.createRadialGradient(cx, cy, 40, cx, cy, Math.hypot(w, h) * 0.66);
    fill.addColorStop(0, css[0]);
    fill.addColorStop(0.45, css[1]);
    fill.addColorStop(1, css[2]);
    g.fillStyle = fill;
    g.fillRect(0, 0, w, h);
    if (this.dust && !this.light && this.scene.civ !== "scriptoria") g.drawImage(this.dust, 0, 0);

    for (const b of this.bodies.values()) {
      const t = b.target;
      if (!t) continue;
      for (const key of ["x", "y", "r", "a"]) {
        b[key] = lerp(b[key], t[key], k);
        if (Math.abs(b[key] - t[key]) > (key === "a" ? 0.01 : 0.4)) moving = true;
      }
      b.angle += dt * (b.activity === "suspended" || this.reduced ? 0 : b.activity === "working" ? 0.22 : 0.045) * (b.identity.symmetry % 2 ? 1 : -1);
    }
    if (this.scene.view === "genesis") this.links();
    for (const b of this.bodies.values()) {
      if (b.a < 0.02) continue;
      const s = b.r * 2.5;
      const lift = this.scene.view === "genesis" ? 0 : this.scroll;
      if (b.y - lift + s / 2 < 0) continue;
      g.save();
      g.globalAlpha = b.a * (b.activity === "suspended" ? 0.28 : 1);
      g.translate(b.x, b.y - lift);
      // En plein jour, chaque organisme garde son champ noir, comme vu dans l'oculaire.
      if (this.light) {
        const lens = g.createRadialGradient(0, 0, 0, 0, 0, b.r * 1.16);
        lens.addColorStop(0, `oklch(0.3 0.05 ${b.identity.hue})`);
        lens.addColorStop(0.86, `oklch(0.2 0.045 ${b.identity.hue})`);
        lens.addColorStop(1, `oklch(0.2 0.045 ${b.identity.hue} / 0)`);
        g.fillStyle = lens;
        g.beginPath();
        g.arc(0, 0, b.r * 1.16, 0, 7);
        g.fill();
      }
      g.rotate(b.angle);
      g.drawImage(this.sprite(b), -s / 2, -s / 2, s, s);
      g.restore();
    }
    this.particles(dt);
    this.settling = moving;
  }

  curve(a, b) {
    return [(a.x + b.x) / 2 + (b.y - a.y) * 0.14, (a.y + b.y) / 2 - (b.x - a.x) * 0.14];
  }

  links() {
    const { g } = this;
    g.lineWidth = 1;
    g.strokeStyle = this.light ? "rgb(18 44 60 / .2)" : "rgb(214 232 240 / .14)";
    for (const a of this.bodies.values())
      for (const id of a.relations ?? []) {
        const b = this.bodies.get(id);
        if (!b) continue;
        g.beginPath();
        g.moveTo(a.x, a.y);
        g.quadraticCurveTo(...this.curve(a, b), b.x, b.y);
        g.stroke();
      }
  }

  particles(dt) {
    const { g } = this;
    this.rings = this.rings.filter((r) => {
      r.t += dt / (r.strong ? 1.6 : 0.9);
      const b = this.bodies.get(r.id);
      if (r.t >= 1 || !b || this.scene.view !== "genesis") return false;
      g.strokeStyle = `oklch(0.93 0.08 ${b.identity.hue} / ${(1 - r.t) * (r.strong ? 0.9 : 0.5)})`;
      g.lineWidth = r.strong ? 2.5 : 1.2;
      g.beginPath();
      g.arc(b.x, b.y, b.r * (1.04 + r.t * (r.strong ? 0.9 : 0.32)), 0, 7);
      g.stroke();
      return true;
    });
    this.flights = this.flights.filter((f) => {
      f.t += dt / 1.5;
      const a = this.bodies.get(f.from);
      const b = this.bodies.get(f.to);
      if (f.t >= 1 || !a || !b || this.scene.view !== "genesis") return false;
      const [mx, my] = this.curve(a, b);
      for (let i = 0; i < 9; i++) {
        const p = f.t - i * 0.014;
        if (p < 0) break;
        const q = 1 - p;
        g.fillStyle = `rgb(255 242 210 / ${(1 - i / 9) * Math.sin(Math.min(1, f.t) * Math.PI) ** 0.5})`;
        g.beginPath();
        g.arc(q * q * a.x + 2 * q * p * mx + p * p * b.x, q * q * a.y + 2 * q * p * my + p * p * b.y, 3.2 * (1 - i / 11), 0, 7);
        g.fill();
      }
      return true;
    });
  }
}
