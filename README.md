# Glimpse

A millisecond thought-probe visualizer. Subtle, synthetic, glanceable.

Glimpse takes a small pile of records and turns it into a quick read:
who is where, what matters, and what to look at next. It runs in
milliseconds, so it keeps up with you while you type.

This package is the logic layer. Presentation lives in `glimpse-workflow`.

## Requirements

- Node.js 18 or newer
- No dependencies

## Install

```bash
git clone https://github.com/caraxesthebloodwyrm02/glimpse.git
```

```bash
cd glimpse
```

To use the `glimpse` command anywhere on your machine:

```bash
npm link
```

## Quick start

Run a built-in scenario:

```bash
glimpse standup
```

You get a small framed snapshot in your terminal:

```
  ┌────────────────────────────────────┐
  │ GLIMPSE — Daily Standup            │
  └────────────────────────────────────┘

  Team Pulse
  ──────────
  ◉ Rahim      focused      → Start payment gateway integration ⚑
```

## Scenarios

| Name        | What it shows                    |
| ----------- | -------------------------------- |
| `standup`   | Daily team snapshot              |
| `energy`    | Personal energy and wellness map |
| `portfolio` | Project health review            |
| `lending`   | Personal financial decision      |
| `recommend` | What to work on next             |

## CLI

| Command                    | What it does                    |
| -------------------------- | ------------------------------- |
| `glimpse <scenario>`       | Run a built-in scenario         |
| `glimpse run <file>`       | Run on your own JSON or CSV     |
| `glimpse list`             | List the built-in scenarios     |
| `glimpse help`             | Show usage                      |

| Flag          | What it does                              |
| ------------- | ----------------------------------------- |
| `--interview` | Ask a few questions to calibrate results  |
| `--json`      | Print the raw result as JSON              |
| `--quiet`     | Print only the main signal                |
| `--brief`     | Skip patterns and deep engine details     |

Your own data works too. A JSON array of objects, or a CSV with a header:

```bash
glimpse run my-data.csv --brief
```

## Use it from code

```js
import { runContextPipeline } from "glimpse";

const records = [
  { name: "Ada", year: 1843, domain: "computing" },
  { name: "Alan", year: 1936, domain: "computing" },
  { name: "Claude", year: 1948, domain: "mathematics" },
];

const result = runContextPipeline(records, "json", {});

console.log(result.primaryLens.label);
```

The result holds entities, relations, clusters, lenses, and a
confidence report. Print `Object.keys(result)` to see all of it.

For the full session (learning, paths, interview), use the runner:

```js
import { runGlimpse } from "glimpse/runner";

const session = runGlimpse({ data: records, format: "json", config: {} });
```

Other entry points:

| Import                  | What you get                     |
| ----------------------- | -------------------------------- |
| `glimpse`               | Core pipeline and helpers        |
| `glimpse/runner`        | Full session runner              |
| `glimpse/scenarios`     | Built-in scenarios               |
| `glimpse/display`       | Terminal drawing helpers         |
| `glimpse/pipeline`      | Pipeline stages                  |
| `glimpse/analysis/*`    | Analysis modules                 |
| `glimpse/functions/*`   | Function registry modules        |

## How it works

Records flow through one pipeline, stage by stage:

1. **Entities** — find the things in your data
2. **Relations** — link them together
3. **Evidence** — collect facts that support each link
4. **Rules** — score context lenses in up to three passes
5. **Compression** — keep the strongest signals
6. **Confidence** — say how sure it is, and where it is weak
7. **Grounding** — tie insights back to real records
8. **Learning** — remember what worked across runs

See `UPGRADE-SUMMARY.md` for the longer story.

## Tests

```bash
npm test
```

A passing run prints one line. A failing run names each failure, and
nothing else.

## Demos

```bash
npm run demo
```

```bash
npm run demo:sales
```

Each scenario also has its own script, like `npm run demo:energy`.

## License

MIT. See `LICENSE`.

## Acknowledgements

The idea for Glimpse came from an interview between Cleo and Mark.
They talked about building visualizers at the speed of typing, so
kids could explore cartoons with them. Glimpse grew from that thought.

Thanks to Joji, whose music played the whole way through.
