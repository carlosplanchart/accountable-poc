import { slot, WORKERS } from "./slots";

/** Waits until every worker's backend and frontend answer. */
export default async function ready() {
  const urls = Array.from({ length: WORKERS }, (_, index) => slot(index)).flatMap(({ api, web }) => [
    `${api}/api/health`,
    web,
  ]);
  const giveUp = Date.now() + 60_000;
  await Promise.all(
    urls.map(async (url) => {
      while (
        !(await fetch(url).then(
          (answer) => answer.ok,
          () => false,
        ))
      ) {
        if (Date.now() > giveUp) throw new Error(`${url} did not start`);
        await new Promise((resolve) => setTimeout(resolve, 200));
      }
    }),
  );
}
