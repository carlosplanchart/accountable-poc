// PreToolUse hook: blocks any edit to .env, by the file tools or by a shell command.
// Exit code 2 blocks the call, and Claude is shown what's on stderr.
import { basename } from "node:path";
import { json } from "node:stream/consumers";

// .env itself, in any folder and any case (Windows ignores it), but not .env.example.
const ENV_FILE = String.raw`(?:[^\s"'<>|;&]*[\\/])?\.env(?![\w.-])`;
const REDIRECT = new RegExp(String.raw`>[>|]?\s*["']?${ENV_FILE}`, "i");
const MENTION = new RegExp(String.raw`(?:^|[\s"'=:,(])${ENV_FILE}`, "i");
const WRITES =
  /^\W*(?:sudo\s+)?(?:(?:sed|perl)\s.*-\w*i|(?:tee|cp|mv|rm|touch|truncate|dd|ln|install|del|copy|move|ren|sc|ac|ni|ri|rename-item|(?:set|add|clear)-content|(?:new|remove|copy|move)-item|out-file|tee-object)\b)/i;

function editsEnv({ tool_name: tool, tool_input: input = {} }) {
  if (tool === "Bash" || tool === "PowerShell") {
    const parts = String(input.command ?? "").split(/&&|\|\||[;|\n]/);
    return REDIRECT.test(input.command) || parts.some((part) => WRITES.test(part) && MENTION.test(part));
  }
  const path = String(input.file_path ?? input.notebook_path ?? "").replaceAll("\\", "/");
  return basename(path).toLowerCase() === ".env";
}

if (editsEnv(await json(process.stdin))) {
  console.error(
    "Blocked: .env holds the user's secrets, so don't edit it. Tell the user what to change in it instead.",
  );
  process.exitCode = 2;
}
