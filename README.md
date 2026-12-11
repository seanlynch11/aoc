# Advent of Code

This repository holds solutions for multiple Advent of Code years in one
TypeScript project. It uses Node.js directly to run TypeScript, with a small
local CLI instead of a puzzle-runner framework.

## Requirements and installation

- Node.js 22.6 or newer
- pnpm

Install the TypeScript compiler and Node.js type definitions:

```sh
pnpm install
```

## Quick start: the live session

```sh
./aoc            # or: npm start / pnpm aoc
./aoc 4          # pin day 4 (current year) to start
```

Leave it open in a spare terminal pane. It follows whichever `index.ts` (or
sample file) you save last, so there is no day or year to type:

1. Every save runs that day's samples in a worker thread, so an infinite loop
   in half-written code never freezes the session; saving again kills it.
2. If a part's samples pass, it then runs your real input and shows the answer
   and timing. Failing samples show expected vs. actual.
3. `s` submits the next unsolved part (it checks the puzzle page for which
   one), `1` / `2` force a part, then `y` confirms. Rejected answers and
   rate-limit lockouts are remembered in `answers.json`, so it never resubmits
   a known-wrong answer. An accepted answer updates the year's timing table.
4. If a day has no samples, a draft is scraped from the puzzle page into
   `samples/scraped-1` (`f` re-scrapes, e.g. once part 2 unlocks). Scraping is
   a heuristic, so check it against the puzzle text.

Everything your solution prints with `console.log` goes to `.aoc/live.log`
(cleared on screen at the start of each run) instead of the session screen, so
heavy logging stays fast. To watch it live:

- **Rex or tmux:** the session splits a log pane for you; pass `--no-pane` to
  skip that.
- **Anywhere else (e.g. VS Code):** `npm run logs` in a second terminal.

Scraped samples and `answers.json` are git-ignored. `./aoc check` re-runs every
accepted answer against its real input to catch refactors that break old days.

## Commands

| Command | What it does |
| --- | --- |
| `./aoc [year] [day]` | The live session above. `npm start` and `pnpm aoc` do the same. |
| `./aoc check [year] [day]` | Re-run every accepted answer against its real input. `npm test` does the same. |
| `./aoc help` | Print usage. |
| `pnpm typecheck` | Strict, no-output TypeScript check over helpers, template and solutions. |

A new day is created from [`template/template.ts`](./template/template.ts)
the first time you open it (an empty `samples/` directory is created too), and
its `input.txt` is downloaded if missing.

### Samples

Every file in a day's `samples/` directory is a sample. Expected answers go in
frontmatter and the raw example input below the separator:

```text
---
part1: 42
part2: "#"
---
paste the sample input here
```

Answer values use JSON syntax and the input is trimmed and dedented
automatically. A part only runs the samples that define an expected value for
it.

## Advent of Code session

To download missing inputs or submit answers, create a root `.env` file
containing your Advent of Code session cookie value:

```dotenv
AOC_SESSION_KEY=your-session-cookie-value
```

The key is read locally only when an authenticated request is needed; it is
not printed. The root `.env` file and all puzzle `input.txt` files are ignored
by Git. Do not commit the session key.

## Layout and adding solutions

Years contain zero-padded day folders. Each day exports a `day` definition
with `part1` and `part2` solvers, and can declare sample tests alongside the
solution:

```text
helpers/
  run.ts      entry point (argument parsing)
  live.ts     the live session and `check`
  worker.ts   runs a solution off the main thread
  aoc.ts      AoC plumbing: inputs, samples, submission, timings
  utils.ts
template/
  template.ts
years/
  2025/
    days/
      03/
        index.ts
        input.txt
```

Use [`helpers/utils.ts`](./helpers/utils.ts) for reusable, problem-independent
functions. The yearly READMEs contain the solution timing tables updated by
the live session. Per-day statement READMEs are ignored to avoid copying puzzle
text into the repository.
