export default async function* reporter(source) {
  let passed = 0;
  let failed = 0;
  const failures = [];
  let currentSuite = "";

  for await (const event of source) {
    if (event.type === "test:start" && event.data.nesting === 0) {
      currentSuite = event.data.name;
    }
    if (event.type === "test:pass" && event.data.nesting > 0) {
      passed++;
    }
    if (event.type === "test:fail" && event.data.nesting > 0) {
      failed++;
      const name = currentSuite
        ? `${currentSuite} > ${event.data.name}`
        : event.data.name;
      const cause = event.data.details?.error?.cause;
      let detail = "";
      if (cause && cause.actual !== undefined && cause.expected !== undefined) {
        detail = `expected ${JSON.stringify(cause.expected)}, got ${JSON.stringify(cause.actual)}`;
      } else if (cause && typeof cause === "object" && cause.message) {
        detail = cause.message;
      } else if (cause && typeof cause === "string") {
        detail = cause;
      } else if (event.data.details?.error?.message) {
        detail = event.data.details.error.message;
      }
      failures.push({ name, detail });
    }
  }

  for (const f of failures) {
    yield `  \u2717 ${f.name}${f.detail ? ` \u2014 ${f.detail}` : ""}\n`;
  }

  if (failed > 0) {
    yield `\n  ${failed} failed, ${passed} passed\n`;
  } else {
    yield `  \u2713 ${passed} passed\n`;
  }
}
