import { fileURLToPath } from 'node:url';
import { defineConfig } from 'vitest/config';

/**
 * Vitest config for the Ledger API that now lives inside the Next.js project
 * (`frontend/server`). These are Node-side tests: no DOM, no React plugin, and
 * they must not be picked up by the root (jsdom) config.
 */
const serverRoot = fileURLToPath(new URL('.', import.meta.url));

export default defineConfig({
  test: {
    root: serverRoot,
    environment: 'node',
    include: ['tests/**/*.test.js'],
    // Tests stub `fetch` for Gemini. A real key from .env would route the backup
    // path through that stub, so provider keys are blanked here.
    env: { ANTHROPIC_API_KEY: '', OPENAI_API_KEY: '', GROQ_API_KEY: '', AI_PROVIDER_ORDER: '' },
    // Integration suites share one in-memory Supabase mock; running them
    // concurrently is slower and flaky on resource-constrained machines.
    fileParallelism: false,
    // Auth tests run many bcrypt rounds (bcryptjs is pure JS); the login
    // rate-limit suites do 20-25 comparisons and need headroom past 15s.
    testTimeout: 60_000,
    hookTimeout: 60_000,
  },
});
