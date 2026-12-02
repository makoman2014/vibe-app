// Runs before any test module is imported: AppModule validates the env at import time.
import { applyTestEnv } from './helpers-env';

applyTestEnv();
