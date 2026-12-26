import { describe, it } from "node:test";
import assert from "node:assert/strict";
import {
  buildTrace,
  collectTrace,
  refineRun,
  suggestImprovements,
  applyOverrides,
  buildSessionRecap,
  compareToRecent,
} from "../core/learning.js";

function makeResult(overrides = {}) {
  return {
    complexity: { level: "moderate" },
    modeSettings: { passCount: 2 },
    confidenceReport: { overallScore: 0.8, avgConfidence: 0.75, gapCount: 1 },
    contextLenses: [{ id: "physics", label: "Physics", score: 0.6, role: "primary" }],
    primaryLens: { id: "physics", label: "Physics" },
    invariantPatterns: [],
    ...overrides,
  };
}

function makeRecords(n = 3) {
  return Array.from({ length: n }, (_, i) => ({
    path: `src/file${i}.js`,
    name: `file${i}.js`,
    directory: "src",
    churn: 10 + i,
    additions: 8,
    deletions: 2,
    vector: "refactor",
    vectors: ["refactor"],
    extension: "js",
  }));
}

function emptyHistory() {
  return {
    version: 1,
    runs: 0,
    fileIndex: {},
    patternIndex: {},
    confidenceTrend: [],
    lensHistory: {},
    improvements: [],
    thresholds: {},
  };
}

describe("buildTrace", () => {
  it("builds trace from records and result", () => {
    const trace = buildTrace(makeRecords(), makeResult(), { source: "test", elapsed: 50 });
    assert.equal(trace.fileCount, 3);
    assert.equal(trace.source, "test");
    assert.equal(trace.elapsed, 50);
    assert.equal(trace.complexity, "moderate");
    assert.ok(trace.ts);
  });

  it("handles empty records", () => {
    const trace = buildTrace([], makeResult());
    assert.equal(trace.fileCount, 0);
    assert.equal(trace.totalChurn, 0);
  });
});

describe("collectTrace", () => {
  it("increments run count", () => {
    const history = emptyHistory();
    const trace = buildTrace(makeRecords(), makeResult());
    collectTrace(history, trace);
    assert.equal(history.runs, 1);
  });

  it("indexes files", () => {
    const history = emptyHistory();
    const trace = buildTrace(makeRecords(), makeResult());
    collectTrace(history, trace);
    assert.ok(history.fileIndex["src/file0.js"]);
    assert.equal(history.fileIndex["src/file0.js"].appearances, 1);
  });

  it("tracks lens history", () => {
    const history = emptyHistory();
    const trace = buildTrace(makeRecords(), makeResult());
    collectTrace(history, trace);
    assert.equal(history.lensHistory.physics.appearances, 1);
  });

  it("caps confidence trend at 50 entries", () => {
    const history = emptyHistory();
    for (let i = 0; i < 55; i++) {
      collectTrace(history, buildTrace(makeRecords(), makeResult()));
    }
    assert.equal(history.confidenceTrend.length, 50);
  });
});

describe("refineRun", () => {
  it("returns isFirstRun for initial run", () => {
    const history = emptyHistory();
    history.runs = 1;
    const trace = buildTrace(makeRecords(), makeResult());
    const report = refineRun(history, trace);
    assert.equal(report.isFirstRun, true);
  });

  it("computes confidence delta after multiple runs", () => {
    const history = emptyHistory();
    history.runs = 5;
    history.confidenceTrend = [
      { ts: "t1", overall: 0.7, avg: 0.7, gaps: 1, files: 3 },
      { ts: "t2", overall: 0.75, avg: 0.75, gaps: 1, files: 3 },
      { ts: "t3", overall: 0.8, avg: 0.8, gaps: 0, files: 3 },
    ];
    const trace = buildTrace(makeRecords(), makeResult());
    const report = refineRun(history, trace);
    assert.ok(typeof report.confidenceDelta === "number");
  });
});

describe("suggestImprovements", () => {
  it("returns empty for fewer than 5 runs", () => {
    const history = emptyHistory();
    history.runs = 3;
    const { applied } = suggestImprovements(history, {});
    assert.equal(applied.length, 0);
  });
});

describe("applyOverrides", () => {
  it("merges overrides into config defaults", () => {
    const config = { defaults: { a: 1 } };
    const result = applyOverrides(config, { b: 2 });
    assert.equal(result.defaults.a, 1);
    assert.equal(result.defaults.b, 2);
  });

  it("returns original config for empty overrides", () => {
    const config = { defaults: { a: 1 } };
    assert.equal(applyOverrides(config, {}), config);
  });
});

describe("buildSessionRecap", () => {
  it("produces recap lines", () => {
    const records = makeRecords();
    const result = makeResult();
    const refinement = { driftWarnings: [] };
    const lines = buildSessionRecap(records, result, refinement, { elapsed: 42 });
    assert.ok(lines.length >= 3);
    assert.ok(lines.some((l) => l.includes("3 files")));
  });
});

describe("compareToRecent", () => {
  it("returns empty summary with no history", () => {
    const history = emptyHistory();
    const trace = buildTrace(makeRecords(), makeResult());
    const { summary, details } = compareToRecent(history, trace);
    assert.equal(summary, "");
    assert.equal(details.hasHistory, false);
  });

  it("compares session against recent history", () => {
    const history = emptyHistory();
    history.confidenceTrend = Array.from({ length: 5 }, (_, i) => ({
      ts: `t${i}`, overall: 0.7, avg: 0.7, gaps: 1, files: 3, dirCount: 1,
      dirs: ["src"], vectorMix: { refactor: 3 },
    }));
    const trace = buildTrace(makeRecords(10), makeResult());
    const { summary, details } = compareToRecent(history, trace);
    assert.equal(details.hasHistory, true);
    assert.ok(summary.includes("vs last"));
  });
});
