/** Hôte du moteur : assemble l'application à partir des réglages transmis par le processus principal. */
import { createApp } from "../src/app.js";
import { createClassicRouter, publicArticle } from "../src/api/classic-router.js";

export async function startEngine({ dataDir, env = {}, secrets = {}, onEvent }) {
  const app = await createApp({
    env: { TIMEZONE: "Africa/Tunis", NCBI_TOOL: "carrousel-genesis", ...env, DATA_DIR: dataDir, NCBI_API_KEY: secrets.ncbi ?? "" },
    anthropicApiKey: secrets.anthropic ?? "",
  });
  const handle = createClassicRouter({
    ...app,
    runNow: () => app.scheduler.tick(),
    getQuota: () => app.pipeline.quota(),
  });
  app.store.onArticle((article) => onEvent({ type: "article", article: publicArticle(article) }));
  app.scheduler.start();
  return { handle, stop: () => app.scheduler.stop() };
}
