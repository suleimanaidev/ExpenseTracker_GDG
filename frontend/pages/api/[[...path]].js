/**
 * Single mount point for the whole Ledger API.
 *
 * Pages API routes receive real Node `http.IncomingMessage` / `http.ServerResponse`
 * objects, so the existing Express app can be mounted here unchanged — no
 * req/res adapter and no per-endpoint rewrite. This keeps the entire backend in
 * the same Next.js project, which means one Vercel deployment serves both the
 * site and the API on a single origin (so the httpOnly refresh cookie is
 * first-party and CORS is a no-op in production).
 *
 * The Express app is imported lazily inside the handler on purpose: `server.js`
 * validates the production environment at module load, and we do not want a
 * missing runtime secret to break `next build` (which analyses this module but
 * never calls the handler). Deferring the import also keeps build-time and
 * runtime secrets decoupled.
 *
 * - `bodyParser: false` lets Express parse JSON and multipart bodies itself
 *   (`express.json()` + multer), instead of Next pre-parsing them.
 * - `externalResolver: true` tells Next that Express owns routing, so paths the
 *   API does not define are not logged as unresolved Next routes.
 * - `maxDuration` covers the AI bill scan, which can exceed the 10s default.
 */
export const config = {
  api: {
    bodyParser: false,
    externalResolver: true,
  },
  maxDuration: 60,
};

let appPromise;

const loadApp = () => {
  appPromise ??= import('../../server/server.js').then((module) => module.default);
  return appPromise;
};

export default async function handler(req, res) {
  const app = await loadApp();
  return app(req, res);
}
