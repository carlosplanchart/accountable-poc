// Stop hook: runs the quick checks when Claude finishes a turn, and sends a failure back to it.
// Exit code 2 keeps Claude working, and it's shown what's on stderr.
import { spawnSync } from "node:child_process";
import { json } from "node:stream/consumers";
import { stripVTControlCharacters } from "node:util";

const MAX_LINES = 60; // for each failed check

const { stop_hook_active: alreadyBlocked } = await json(process.stdin);

// Claude has been sent back once already. Let it stop, so that it can't loop forever.
if (alreadyBlocked) process.exit(0);

const result = spawnSync("npm run check:quick", {
  cwd: process.env.CLAUDE_PROJECT_DIR,
  shell: true,
  encoding: "utf8",
  maxBuffer: 64 * 1024 * 1024,
});

if (result.status !== 0) {
  const lines = stripVTControlCharacters(`${result.stdout}\n${result.stderr}`).split(/\r?\n/);
  // concurrently starts each line with the check's name: "[eslint] ...".
  const failed = lines.flatMap((line) => line.match(/^\[(.+?)\] .* exited with code (?!0$)/)?.[1] ?? []);
  const reports = failed.map((name) =>
    lines
      .filter((line) => line.startsWith(`[${name}]`))
      .slice(-MAX_LINES)
      .join("\n"),
  );
  const report = reports.join("\n\n") || lines.slice(-MAX_LINES).join("\n");
  console.error(`npm run check:quick failed. Fix this without weakening a rule or skipping a test:\n\n${report}`);
  process.exitCode = 2;
}
