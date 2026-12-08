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

## Commands

### `pnpm start <year> <day>`

Initialize a day to work on:

```sh
pnpm start 2025 3
```

This creates `years/<year>/days/<day>/index.ts` from
[`template/template.ts`](./template/template.ts) and a `samples/` directory.
The index exports `part1` and `part2` functions. Day numbers are zero-padded in
the folder name. The command does not download input, run tests, or execute
either solution. It refuses to overwrite an existing `index.ts`.

### `pnpm test [year] [day] [part] [sample]`

Run sample tests without reading real input or contacting Advent of Code:

```sh
pnpm test
pnpm test 2025
pnpm test 2025 3
pnpm test 2025 3 2
pnpm test 2025 3 2 1
```

With no arguments, tests run for every available day. Pass a year to test all
days in that year, or pass both year and day to test one problem. Add `1` or
`2` to run only that part's tests. Add a sample name as the final argument to
run only that sample for the selected part. Every file in a day's `samples/`
directory is a sample; put expected answers in frontmatter and the raw puzzle
input below the separator:

```text
---
part1: 42
part2: "#"
---
paste the sample input here
```

Answer values use JSON syntax. Sample inputs are trimmed automatically. Each
part runs the samples that define an expected value for it; a failure exits the
command with an error.

### `pnpm solve <year> <day> [part]`

Run both parts using the real puzzle input:

```sh
pnpm solve 2025 3
pnpm solve 2025 3 2
```

Without `part`, the command runs both parts. Supply `1` or `2` to run only that
part. It reads `years/<year>/days/<day>/input.txt`; if missing, it downloads
the input from Advent of Code and saves it there. An existing input is reused.
Downloading requires the session setup described below. `solve` does not run sample tests, so use `pnpm test <year> <day>` separately
when desired.

Each part's solver logs are bracketed by colored `Running` and `Done` messages.
`Done` includes that part's runtime, and its answer is printed separately. The
timings are saved in the `Solution timings` section of
`years/<year>/README.md`. Re-running a part updates only that part's timing;
the other part's previous timing is preserved. Sample-test time, input
loading, and README writing are not included in the solution timings.

### `pnpm submit <year> <day> <part>`

Compute and submit one part's answer:

```sh
pnpm submit 2025 3 1
```

`part` must be `1` or `2`. The command uses the local input or downloads it if
missing, computes the selected part's answer, and asks for confirmation in an
interactive terminal. Only after confirmation does it send the answer to
Advent of Code. Cancelling sends nothing. Submission does not run sample tests;
run them separately with `pnpm test <year> <day>`.

### `pnpm typecheck`

Run the TypeScript compiler in strict, no-output mode over the helpers,
template, and all year solutions:

```sh
pnpm typecheck
```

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
  run.ts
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
`pnpm solve`. Per-day statement READMEs are ignored to avoid copying puzzle
text into the repository.
