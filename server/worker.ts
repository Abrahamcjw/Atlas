import { createAuthoringApp } from './app.js';
import type { D1DatabaseLike } from './db-types.js';

interface WorkerEnv {
  readonly DB: D1DatabaseLike;
}

const app = createAuthoringApp((env) => (env as WorkerEnv).DB);

export default app;
