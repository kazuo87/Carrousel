/** Traductions : chaque clé porte ses trois langues, dans l'ordre français, anglais, arabe. */
import { TEXTS } from "./texts.js";

export const LANGS = ["fr", "en", "ar"];
let current = "fr";
export const lang = () => current;
export function setLang(l) {
  current = LANGS.includes(l) ? l : "fr";
  document.documentElement.lang = current;
  document.documentElement.dir = current === "ar" ? "rtl" : "ltr";
}

export const has = (key) => key in TEXTS;
export function t(key, params = {}) {
  const row = TEXTS[key];
  if (!row) {
    console.error(`traduction absente : ${key}`);
    return key;
  }
  return row[LANGS.indexOf(current)].replace(/\{(\w+)\}/g, (_, k) => params[k] ?? "");
}
/** Texte porté par les données elles-mêmes sous forme { fr, en, ar }. */
export const pick = (o) => (typeof o === "string" ? o : (o?.[current] ?? o?.fr ?? o?.en ?? ""));
/** Accord en nombre. En arabe : un, deux, trois à dix, puis onze et plus. */
export function plural(key, n, shown = n) {
  const forms = t(key).split("|");
  const i =
    current === "ar" && forms.length > 2
      ? n === 1
        ? 0
        : n === 2
          ? 1
          : n % 100 >= 3 && n % 100 <= 10
            ? 2
            : 3
      : current === "fr"
        ? n < 2
          ? 0
          : 1
        : n === 1
          ? 0
          : 1;
  return (forms[i] ?? forms.at(-1)).replace("#", shown);
}
