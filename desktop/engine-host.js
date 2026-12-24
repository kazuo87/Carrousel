/** Hôte du moteur : ouvre Genesis avec les réglages transmis par le processus principal. */
import fs from "node:fs";
import path from "node:path";
import { Genesis } from "../src/genesis/genesis.js";
import { createGenesisRouter } from "../src/genesis/router.js";
import { SOURCES } from "../src/genesis/sources/http.js";
import { toCsv } from "../src/genesis/ledger.js";

export async function startEngine({ dataDir, runtimeDir = null, env = {}, secrets = {}, onEvent }) {
  const genesis = await Genesis.open({ dataDir, runtimeDir, secrets, ...overrides(env) });
  // Le processus principal ne transmet les clés payantes que si l'utilisateur a quitté la politique stricte.
  const policy = () => onEvent({ type: "policy", strict: genesis.governor.strict });
  policy();
  genesis.settings.onChange((changed) => changed.includes("costPolicy") && policy());
  genesis.bus.on((event) => {
    onEvent({ type: "genesis", event });
    // Forme attendue par l'interface classique.
    if (event.type === "article.published") onEvent({ type: "article", article: genesis.archive.article(event.payload.articleId) });
  });
  genesis.start();
  return {
    genesis,
    handle: createGenesisRouter(genesis),
    commands: {
      /** Reprise d'un dossier « data » de la version précédente, choisi par l'utilisateur. Lecture seule. */
      import: ({ dir }) => {
        const found = [dir, path.join(dir, "data")].find((d) => fs.existsSync(path.join(d, "articles.json")));
        return found ? { ok: true, ...genesis.importFolder(found) } : { ok: false, error: "absent" };
      },
      /** Modèle déjà téléchargé par l'utilisateur, choisi dans une boîte de dialogue. */
      adoptModel: ({ file }) => genesis.install.adopt(file),
      exportLedger: ({ file }) => {
        const data = genesis.ledger.export();
        fs.writeFileSync(file, /\.csv$/i.test(file) ? toCsv(data.operations) : JSON.stringify(data, null, 2));
        return { ok: true, operations: data.operations.length };
      },
      backup: async ({ file }) => {
        await genesis.db.backupTo(file);
        return { ok: true };
      },
    },
    setSecrets: (s) => genesis.setSecrets(s),
    onPower: (e) => genesis.onPower(e),
    stop: () => genesis.stop(),
  };
}

/** Réglages d'essai, déjà filtrés par le processus principal (adresses sur la boucle locale uniquement). */
function overrides(env) {
  const settings = {};
  if (env.INTERVAL_MINUTES) settings.intervalMinutes = Number(env.INTERVAL_MINUTES);
  if (env.AUTO_RUN) settings.autoRun = env.AUTO_RUN === "true";
  if (env.COST_POLICY) settings.costPolicy = env.COST_POLICY;
  if (env.AUTO_PUBLISH) settings.autoPublish = env.AUTO_PUBLISH === "true";
  const bases = {};
  if (env.PUBMED_BASE_URL) bases.pubmed = env.PUBMED_BASE_URL;
  if (env.SOURCES_BASE_URL) for (const [id, s] of Object.entries(SOURCES)) if (s.base) bases[id] = `${env.SOURCES_BASE_URL}/${s.base.replace("https://", "")}`;
  return { settings, bases };
}
