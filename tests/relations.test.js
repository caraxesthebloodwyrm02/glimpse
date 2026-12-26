import { describe, it } from "node:test";
import assert from "node:assert/strict";
import {
  createEvidence,
  buildBaseRelations,
  buildDatasetScope,
  createEvidenceIndex,
} from "../analysis/relations.js";

describe("createEvidence", () => {
  it("creates evidence with defaults", () => {
    const ev = createEvidence({ id: "ev-1", reason: "test" });
    assert.equal(ev.id, "ev-1");
    assert.equal(ev.confidence, 0.6);
    assert.equal(ev.scope, "dataset");
    assert.equal(ev.reason, "test");
    assert.deepEqual(ev.affects, []);
  });

  it("generates random id when not provided", () => {
    const ev = createEvidence({});
    assert.ok(ev.id.startsWith("ev-"));
  });

  it("respects provided values", () => {
    const ev = createEvidence({
      id: "ev-custom",
      confidence: 0.9,
      scope: "entity",
      sourceRuleId: "rule-x",
      targetId: "e-1",
    });
    assert.equal(ev.confidence, 0.9);
    assert.equal(ev.scope, "entity");
    assert.equal(ev.sourceRuleId, "rule-x");
  });
});

describe("buildBaseRelations", () => {
  it("creates influence relations from explicit columns", () => {
    const entities = [
      { id: "e-a", name: "Alpha", properties: { influenced_by: "Beta" }, dimensions: {} },
      { id: "e-b", name: "Beta", properties: {}, dimensions: {} },
    ];
    const { relations } = buildBaseRelations(entities);
    assert.ok(relations.length >= 1);
    const infRel = relations.find((r) => r.type === "influenced");
    assert.ok(infRel);
    assert.equal(infRel.source, "e-b");
    assert.equal(infRel.target, "e-a");
  });

  it("returns empty for entities with no connections", () => {
    const entities = [
      { id: "e-a", name: "Alpha", properties: {}, dimensions: {} },
    ];
    const { relations } = buildBaseRelations(entities);
    assert.equal(relations.length, 0);
  });
});

describe("createEvidenceIndex", () => {
  it("indexes evidences by id", () => {
    const evidences = [
      createEvidence({ id: "ev-1", targetId: "e-a" }),
      createEvidence({ id: "ev-2", targetId: "e-a" }),
      createEvidence({ id: "ev-3", targetId: "e-b" }),
    ];
    const index = createEvidenceIndex(evidences);
    assert.equal(index["ev-1"].targetId, "e-a");
    assert.equal(index["ev-3"].targetId, "e-b");
    assert.equal(Object.keys(index).length, 3);
  });
});
