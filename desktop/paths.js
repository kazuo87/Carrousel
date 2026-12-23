/**
 * Emplacements de l'application de bureau. Les données ne sont jamais dans le dossier d'installation.
 *  - version installée : %APPDATA%\CARROUSEL GENESIS
 *  - version portable  : dossier « GenesisData » à côté de l'exécutable, si « portable.txt » y est présent ou s'il
 *    s'agit de l'exécutable en un seul fichier (le lanceur indique alors son propre dossier)
 *  - GENESIS_DATA_DIR  : dossier imposé (tests, sauvegarde)
 */
import fs from "node:fs";
import path from "node:path";

export function resolveUserData({ env, exePath, defaultDir, isPackaged }) {
  if (env.GENESIS_DATA_DIR) return { dir: path.resolve(env.GENESIS_DATA_DIR), mode: "imposé" };
  const exeDir = env.PORTABLE_EXECUTABLE_DIR || path.dirname(exePath);
  if (isPackaged && (env.PORTABLE_EXECUTABLE_DIR || fs.existsSync(path.join(exeDir, "portable.txt")))) {
    const dir = path.join(exeDir, "GenesisData");
    try {
      fs.mkdirSync(dir, { recursive: true });
      fs.accessSync(dir, fs.constants.W_OK);
      return { dir, mode: "portable" };
    } catch {
      // Support en lecture seule : retour au profil utilisateur.
    }
  }
  return { dir: defaultDir, mode: "installé" };
}
