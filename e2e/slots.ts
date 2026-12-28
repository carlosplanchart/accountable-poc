/** The tests' own today: a Wednesday afternoon. The sample data and the browser's clock both use it. */
export const TODAY = "2026-12-23";
/** GitHub's runner has few CPUs, and four browsers and apps at once are too slow there. */
export const WORKERS = process.env.CI ? 2 : 4;

/** The ports and the database file of one worker: backend 8001 and up, frontend 5174 and up. */
export function slot(index: number) {
  const env = {
    API_PORT: String(8001 + index),
    WEB_PORT: String(5174 + index),
    ACCOUNTABLE_DB: index === 0 ? "data/test.db" : `data/test-${index + 1}.db`,
  };
  return { env, api: `http://127.0.0.1:${env.API_PORT}`, web: `http://localhost:${env.WEB_PORT}` };
}
