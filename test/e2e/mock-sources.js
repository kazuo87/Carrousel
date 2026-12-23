/** Sert le réseau simulé des essais en HTTP local, pour l'application compilée : /<hôte>/<chemin>. */
import http from "node:http";
import { fakeNetwork, manyRecords } from "../genesis/world.js";

export async function startMockSources({ records = manyRecords(12, { today: new Date() }), ...options } = {}) {
  const network = fakeNetwork({ records, ...options });
  const server = http.createServer(async (req, res) => {
    const target = req.url.startsWith("/eutils") ? `https://eutils.ncbi.nlm.nih.gov${req.url.slice(7)}` : `https:/${req.url}`;
    try {
      const r = await network.fetchImpl(target);
      res.writeHead(r.status, { "Content-Type": r.headers.get("content-type") });
      res.end(await r.text());
    } catch {
      res.destroy();
    }
  });
  await new Promise((r) => server.listen(Number(process.env.MOCK_PORT) || 0, "127.0.0.1", r));
  const url = `http://127.0.0.1:${server.address().port}`;
  return {
    url,
    network,
    env: { GENESIS_ENV_PUBMED_BASE_URL: `${url}/eutils`, GENESIS_ENV_SOURCES_BASE_URL: url },
    close: () =>
      new Promise((r) => {
        server.closeAllConnections();
        server.close(r);
      }),
  };
}
