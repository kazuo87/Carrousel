import { lang } from "./i18n.js";

// Chiffres occidentaux en arabe : les identifiants et les valeurs restent comparables à la source.
const locale = () => ({ fr: "fr-FR", en: "en-GB", ar: "ar-u-nu-latn" })[lang()];
let zone = "Africa/Tunis";
export const setZone = (z) => {
  zone = z;
};
const make =
  (cache = new Map()) =>
  (key, build) => {
    const k = `${lang()}|${zone}|${key}`;
    if (!cache.has(k)) cache.set(k, build());
    return cache.get(k);
  };
const memo = make();

export const num = (n, digits = 0) =>
  n === null || n === undefined ? "—" : memo(`n${digits}`, () => new Intl.NumberFormat(locale(), { maximumFractionDigits: digits })).format(n);
export const pct = (n) => memo("p", () => new Intl.NumberFormat(locale(), { style: "percent", maximumFractionDigits: 0 })).format(n ?? 0);
export const usd = (n) =>
  memo(
    n && Math.abs(n) < 1 ? "u3" : "u2",
    () =>
      new Intl.NumberFormat(lang() === "ar" ? "en" : locale(), {
        style: "currency",
        currency: "USD",
        currencyDisplay: "narrowSymbol",
        minimumFractionDigits: n && Math.abs(n) < 1 ? 3 : 2,
        maximumFractionDigits: n && Math.abs(n) < 1 ? 3 : 2,
      }),
  ).format(n ?? 0);
export const time = (iso) =>
  iso
    ? memo("t", () => new Intl.DateTimeFormat(locale(), { hour: "2-digit", minute: "2-digit", hourCycle: "h23", timeZone: zone })).format(new Date(iso))
    : "—";
export const dateTime = (iso) =>
  iso
    ? memo(
        "dt",
        () => new Intl.DateTimeFormat(locale(), { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit", hourCycle: "h23", timeZone: zone }),
      ).format(new Date(iso))
    : "—";
/** Date de publication : une année ou un mois seuls ne deviennent jamais un jour inventé. */
export function date(text) {
  if (!text) return "—";
  const [y, m, d] = String(text).slice(0, 10).split("-");
  if (!/^\d{4}$/.test(y)) return String(text);
  if (!m) return y;
  const opts = d ? { day: "numeric", month: "long", year: "numeric" } : { month: "long", year: "numeric" };
  const at = new Date(Date.UTC(+y, +m - 1, +(d ?? 1)));
  return Number.isNaN(at.getTime()) ? String(text) : memo(d ? "d3" : "d2", () => new Intl.DateTimeFormat(locale(), { ...opts, timeZone: "UTC" })).format(at);
}
export function ago(iso) {
  if (!iso) return "—";
  const s = (Date.parse(iso) - Date.now()) / 1000;
  const [n, unit] = Math.abs(s) < 60 ? [s, "second"] : Math.abs(s) < 3600 ? [s / 60, "minute"] : Math.abs(s) < 86400 ? [s / 3600, "hour"] : [s / 86400, "day"];
  return memo("r", () => new Intl.RelativeTimeFormat(locale(), { numeric: "auto" })).format(Math.round(n), unit);
}
export const seconds = (s) => (s === null || s === undefined ? "—" : s < 90 ? `${num(s, s < 10 ? 1 : 0)} s` : `${num(s / 60, 1)} min`);
export const bytes = (n) => {
  const [unit, size] = n < 1048576 ? ["kilobyte", 1024] : n < 1073741824 ? ["megabyte", 1048576] : ["gigabyte", 1073741824];
  return memo(unit, () => new Intl.NumberFormat(locale(), { style: "unit", unit, maximumFractionDigits: unit === "megabyte" ? 0 : 1 })).format(n / size);
};
