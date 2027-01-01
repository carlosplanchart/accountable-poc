// PreToolUse hook for the reviewer subagent: lets a Bash command run only if every part of it just reads.
// It allows what it knows and blocks the rest. Exit code 2 blocks the call, and the reviewer is shown what's on stderr.
import { json } from "node:stream/consumers";

const READERS = new Set(
  "basename cat cd cut diff dirname echo grep head ls nl printf pwd sort tail tr true wc".split(" "),
);
const GIT_READERS = new Set(
  (
    "blame branch cat-file describe diff diff-tree grep log ls-files ls-tree merge-base name-rev rev-list rev-parse " +
    "shortlog show show-ref status"
  ).split(" "),
);
// Git accepts shortened options, so block everything that starts like --output or --open-files-in-pager.
const GIT_RUNS_OR_WRITES = /^--(?:o(?!neline$|nly-matching$|r$|thers$)|ext-diff)/;
const BRANCH_LISTS = /^(?:-[arv]+|--(?:all|list|remotes|show-current|merged|no-merged))$/;
const SORT_READS = /^(?:[^-].*|-[bcdfghinruMRVz]+|-k[\d.,bdfghinrMRV]*|-t.?|--(?:reverse|unique|numeric-sort))$/;

// Discarding output or joining stderr to stdout writes no file.
const HARMLESS_REDIRECT = /^(?:&>|\d?>>?)[ \t]*(?:\/dev\/null|&[12])(?=$|[\s;|&])/;
const EXPANSION = /^(?:`|\$[\w({[*@#?!$-])/;
const REVISION_BRACES = /^[@^]\{[\w/-]*\}/; // HEAD@{1}, HEAD^{commit}
const QUOTED = /^'([^']*)'|^"((?:[^"\\]|\\[^])*)"/;

class Blocked extends Error {}

function readQuoted(rest) {
  const match = rest.match(QUOTED);
  if (!match) throw new Blocked("a quote isn't closed");
  const [source, single, double] = match;
  if (single !== undefined) return { source, text: single };
  for (let i = 0; i < double.length; i++) {
    if (double[i] === "\\") i++;
    else if (EXPANSION.test(double.slice(i))) throw new Blocked("$ and backticks need single quotes around them");
  }
  return { source, text: double.replace(/\\\n/g, "").replace(/\\([$`"\\])/g, "$1") };
}

function readPlain(rest) {
  const braces = rest.match(REVISION_BRACES);
  if (braces) return { source: braces[0], text: braces[0] };
  if (rest[0] === "\\") return { source: rest.slice(0, 2), text: rest[1] === "\n" ? "" : (rest[1] ?? "") };
  if (EXPANSION.test(rest) || /^\$['"]/.test(rest)) throw new Blocked("$ and backticks need single quotes around them");
  if (/^[<>(){}]/.test(rest))
    throw new Blocked(`"${rest[0]}" can write files or run other commands, unless it's quoted`);
  return { source: rest[0], text: rest[0] };
}

// Splits a command line into its simple commands, each a list of words with the quotes taken off.
function parse(line) {
  const commands = [[]];
  let word = null;
  const endWord = () => {
    if (word !== null) commands.at(-1).push(word);
    word = null;
  };
  for (let rest = line; rest;) {
    const gap = rest.match(/^[ \t]+/) ?? (word === null && (rest.match(HARMLESS_REDIRECT) ?? rest.match(/^#[^\n]*/)));
    const separator = rest.match(/^(?:&(?!>)|[;|\n])+/);
    if (gap || separator || HARMLESS_REDIRECT.test(rest)) {
      endWord();
      if (separator) commands.push([]);
      rest = rest.slice((gap || separator || [""])[0].length);
      continue;
    }
    const { source, text } = /^['"]/.test(rest) ? readQuoted(rest) : readPlain(rest);
    word = (word ?? "") + text;
    rest = rest.slice(source.length);
  }
  endWord();
  return commands.filter((command) => command.length > 0);
}

function checkGit(args) {
  let rest = args;
  while (rest[0] === "--no-pager" || rest[0] === "-C") rest = rest.slice(rest[0] === "-C" ? 2 : 1);
  const [subcommand, ...options] = rest;
  if (!GIT_READERS.has(subcommand)) throw new Blocked(`"git ${subcommand ?? ""}" isn't on the list`);
  const unsafe = options.find(
    (option) =>
      GIT_RUNS_OR_WRITES.test(option) ||
      (subcommand === "grep" && /^-[a-zA-Z]*O/.test(option)) ||
      (subcommand === "branch" && !BRANCH_LISTS.test(option)),
  );
  if (unsafe) throw new Blocked(`"git ${subcommand} ${unsafe}" can do more than read`);
}

function check([name, ...args]) {
  if (name === "git") return checkGit(args);
  if (!READERS.has(name)) throw new Blocked(`"${name}" isn't on the list`);
  const unsafe = name === "sort" && args.find((arg) => !SORT_READS.test(arg));
  if (unsafe) throw new Blocked(`"sort ${unsafe}" can do more than read`);
}

try {
  const { tool_input: input } = await json(process.stdin);
  parse(input.command).forEach(check);
} catch (error) {
  // Any other exit code would let the command run, so a mistake in this file blocks it too.
  console.error(
    `Blocked: the reviewer only runs commands that read, and ${error.message}. ` +
      `Allowed: ${[...READERS].join(", ")}, and git ${[...GIT_READERS].join(", ")}. ` +
      "Join them with pipes, && or ;. The Read, Grep and Glob tools work too.",
  );
  process.exitCode = 2;
}
