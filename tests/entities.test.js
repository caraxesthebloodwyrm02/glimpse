import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { buildEntities } from "../analysis/entities.js";

const minConfig = {
  taxonomy: { domains: [{ id: "physics", keywords: ["force", "energy"] }] },
  semantic_packs: { tone_cues: {}, dimension_aliases: {}, query_aliases: {} },
};

const minProfile = {
  columns: ["name", "year", "type"],
  descriptors: [
    { name: "name", type: "string" },
    { name: "year", type: "number" },
    { name: "type", type: "string" },
  ],
  dimensionMap: { time: ["year"] },
};

describe("buildEntities", () => {
  it("creates entities from records", () => {
    const records = [
      { name: "Alpha", year: 2020, type: "artifact" },
      { name: "Beta", year: 2021, type: "person" },
    ];
    const entities = buildEntities(records, minProfile, minConfig);
    assert.equal(entities.length, 2);
    assert.equal(entities[0].name, "Alpha");
    assert.equal(entities[1].name, "Beta");
  });

  it("generates stable IDs from slugified names", () => {
    const records = [{ name: "Test Entity" }];
    const entities = buildEntities(records, minProfile, minConfig);
    assert.equal(entities[0].id, "e-test-entity");
  });

  it("handles duplicate names by appending counter", () => {
    const records = [
      { name: "Same", year: 2020 },
      { name: "Same", year: 2021 },
    ];
    const entities = buildEntities(records, minProfile, minConfig);
    assert.equal(entities[0].name, "Same");
    assert.equal(entities[1].name, "Same (2)");
  });

  it("extracts numeric metrics from descriptors", () => {
    const records = [{ name: "A", year: 2020 }];
    const entities = buildEntities(records, minProfile, minConfig);
    assert.equal(entities[0].metrics.year, 2020);
  });

  it("sets dimensions from profile dimensionMap", () => {
    const records = [{ name: "A", year: 1990 }];
    const entities = buildEntities(records, minProfile, minConfig);
    assert.equal(entities[0].dimensions.time, 1990);
  });

  it("falls back to Record N for missing entity column", () => {
    const noNameProfile = { ...minProfile, dimensionMap: {} };
    const records = [{ other: "data" }];
    const entities = buildEntities(records, noNameProfile, minConfig);
    assert.ok(entities[0].name.startsWith("Record"));
  });
});
