import { formatError } from "#helpers/aoc.ts";

const USAGE = `Usage: aoc [year] [day]
       aoc check [year] [day]

  aoc            live session on today's puzzle (December) or the day you
                 edited last; it follows whichever day you save afterwards
  aoc 4          live session starting on day 4 (add a year to pick one)
  aoc check      re-run every accepted answer against its real input
  aoc help       show this message

console.log output from your solution streams into a split pane (Rex or tmux)
and to .aoc/live.log; pass --no-pane to skip opening the pane.

Year defaults to the current/latest year. Day numbers need no leading zero.`;

async function main(): Promise<void> {
  const args = process.argv.slice(2).map((arg) => arg.toLowerCase());
  if (args.some((arg) => ["-h", "--help", "help"].includes(arg))) {
    console.log(USAGE);
    return;
  }
  const check = args[0] === "check";
  let year: string | undefined;
  let day: string | undefined;
  let noPane = false;
  for (const arg of check ? args.slice(1) : args) {
    if (arg === "--no-pane") noPane = true;
    else if (/^\d{4}$/.test(arg) && year === undefined) year = arg;
    else if (/^\d{1,2}$/.test(arg) && day === undefined) day = arg;
    else throw new Error(`Unrecognized argument "${arg}".\n\n${USAGE}`);
  }

  const live = await import("#helpers/live.ts");
  if (check) await live.checkAnswers(year, day);
  else await live.liveSession(year, day, noPane);
}

main().catch((error: unknown) => {
  console.error(formatError(error));
  process.exitCode = 1;
});
