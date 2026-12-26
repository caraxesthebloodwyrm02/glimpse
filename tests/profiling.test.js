import { describe, it } from "node:test";
import assert from "node:assert/strict";
import {
  buildDataProfile,
  scoreTaxonomy,
  detectTones,
  chooseEntityColumn,
  chooseTypeColumn,
  inferEntityType,
} from "../analysis/profiling.js";

const minConfig = {
  taxonomy: {
    domains: [
      { id: "physics", keywords: ["force", "energy", "mass"] },
      { id: "art", keywords: ["painting", "sculpture"] },
    ],
  },
  semantic_packs: {
    dimension_aliases: { time: ["year", "date"], agent: ["name", "character"] },
    query_aliases: {},
    synonym_groups: {},
    phonetics: {},
    literary_variants: {},
    tone_cues: { urgent: ["critical", "urgent"], calm: ["gentle", "steady"] },
  },
};

describe("buildDataProfile", () => {
  it("profiles records with column types and dimensions", () => {
    const records = [
      { name: "Alpha", year: 2020, score: 85 },
      { name: "Beta", year: 2021, score: 90 },
    ];
    const profile = buildDataProfile(records, minConfig);
    assert.equal(profile.recordCount, 2);
    assert.ok(profile.columns.includes("name"));
    assert.ok(profile.columns.includes("year"));
  });

  it("detects time dimension via aliases", () => {
    const records = [{ year: 2020 }, { year: 2021 }];
    const profile = buildDataProfile(records, minConfig);
    assert.ok(profile.dimensionMap.time?.includes("year"));
  });

  it("sets flags correctly", () => {
    const records = [{ year: 2020, name: "Test entity with long description text" }];
    const profile = buildDataProfile(records, minConfig);
    assert.equal(profile.flags.has_time_dimension, true);
    assert.equal(profile.flags.has_metric_dimension, true);
  });

  it("computes time range", () => {
    const records = [{ year: 1990 }, { year: 2020 }];
    const profile = buildDataProfile(records, minConfig);
    assert.equal(profile.timeRange.min, 1990);
    assert.equal(profile.timeRange.max, 2020);
  });
});

describe("scoreTaxonomy", () => {
  it("scores domain keyword hits", () => {
    const scores = scoreTaxonomy("force and energy in motion", minConfig);
    assert.equal(scores.physics, 2);
    assert.equal(scores.art, 0);
  });

  it("handles empty text", () => {
    const scores = scoreTaxonomy("", minConfig);
    assert.equal(scores.physics, 0);
  });
});

describe("detectTones", () => {
  it("counts tone cue hits", () => {
    const tones = detectTones("this is critical and urgent", minConfig);
    assert.equal(tones.urgent, 2);
    assert.equal(tones.calm, 0);
  });
});

describe("chooseEntityColumn", () => {
  it("picks name column when available", () => {
    const profile = {
      columns: ["id", "name", "year"],
      descriptors: [{ name: "name", type: "string" }],
      dimensionMap: { agent: ["name"] },
    };
    assert.equal(chooseEntityColumn(profile), "name");
  });

  it("falls back to first string column", () => {
    const profile = {
      columns: ["score", "label"],
      descriptors: [
        { name: "score", type: "number" },
        { name: "label", type: "string" },
      ],
      dimensionMap: {},
    };
    assert.equal(chooseEntityColumn(profile), "label");
  });
});

describe("chooseTypeColumn", () => {
  it("finds type-like column", () => {
    const profile = {
      descriptors: [
        { name: "name", type: "string" },
        { name: "type", type: "string" },
      ],
    };
    assert.equal(chooseTypeColumn(profile), "type");
  });

  it("returns null when no type column exists", () => {
    const profile = {
      descriptors: [{ name: "name", type: "string" }],
    };
    assert.equal(chooseTypeColumn(profile), null);
  });
});

describe("inferEntityType", () => {
  it("detects person", () => {
    assert.equal(inferEntityType("the protagonist spoke"), "person");
  });

  it("detects artifact", () => {
    assert.equal(inferEntityType("the telephone was invented"), "artifact");
  });

  it("defaults to object", () => {
    assert.equal(inferEntityType("some random thing"), "object");
  });
});
