import { describe, it } from "node:test";
import assert from "node:assert/strict";
import {
  LocalGroundingProvider,
  ContextWindowGroundingProvider,
  WebGroundingProvider,
  selectGroundingProvider,
  applyGrounding,
} from "../core/grounding.js";

describe("LocalGroundingProvider", () => {
  const provider = new LocalGroundingProvider();

  it("returns capabilities", () => {
    const caps = provider.getCapabilities();
    assert.ok(caps.includes("entity-cross-ref"));
  });

  it("returns low confidence with no evidence", () => {
    const result = provider.verify(
      { text: "test claim" },
      { entities: [], relations: [], evidences: [] },
    );
    assert.equal(result.basis, "insufficient-evidence");
    assert.ok(result.confidence < 0.5);
  });

  it("increases confidence with multi-source evidence", () => {
    const evidences = [
      { id: "ev-1", sourceRuleId: "rule-a", confidence: 0.8 },
      { id: "ev-2", sourceRuleId: "rule-b", confidence: 0.7 },
    ];
    const result = provider.verify(
      { text: "claim", evidenceIds: ["ev-1", "ev-2"] },
      { entities: [], relations: [], evidences },
    );
    assert.ok(result.confidence > 0.5);
    assert.ok(result.basis.includes("multi-source"));
  });

  it("boosts confidence for well-connected entities", () => {
    const relations = [
      { source: "e-1", target: "e-2" },
      { source: "e-1", target: "e-3" },
    ];
    const result = provider.verify(
      { text: "claim", entityId: "e-1", evidenceIds: [] },
      { entities: [], relations, evidences: [] },
    );
    assert.ok(result.confidence > 0.3);
  });

  it("caps confidence at 0.95", () => {
    const evidences = [
      { id: "ev-1", sourceRuleId: "rule-a", confidence: 1.0 },
      { id: "ev-2", sourceRuleId: "rule-b", confidence: 1.0 },
    ];
    const relations = [
      { source: "e-1", target: "e-2" },
      { source: "e-1", target: "e-3" },
    ];
    const result = provider.verify(
      { text: "claim", entityId: "e-1", evidenceIds: ["ev-1", "ev-2"] },
      { entities: [], relations, evidences, inferenceGaps: [{ affectedIds: ["e-1"] }] },
    );
    assert.ok(result.confidence <= 0.95);
  });
});

describe("ContextWindowGroundingProvider", () => {
  it("boosts confidence with session memory hits", () => {
    const provider = new ContextWindowGroundingProvider([
      { text: "test claim about physics" },
    ]);
    const result = provider.verify(
      { text: "test claim about physics" },
      { entities: [], relations: [], evidences: [] },
    );
    assert.ok(result.basis.includes("session-memory"));
  });
});

describe("selectGroundingProvider", () => {
  it("returns LocalGroundingProvider by default", () => {
    assert.ok(selectGroundingProvider("local") instanceof LocalGroundingProvider);
  });

  it("returns ContextWindowGroundingProvider for session mode", () => {
    assert.ok(selectGroundingProvider("session") instanceof ContextWindowGroundingProvider);
  });

  it("returns WebGroundingProvider for web mode with searchFn", () => {
    const provider = selectGroundingProvider("web", { searchFn: () => [] });
    assert.ok(provider instanceof WebGroundingProvider);
  });

  it("falls back to local for web mode without searchFn", () => {
    assert.ok(selectGroundingProvider("web") instanceof LocalGroundingProvider);
  });
});

describe("applyGrounding", () => {
  it("attaches grounding results to insights", () => {
    const provider = new LocalGroundingProvider();
    const insights = [
      { compressed: "test insight", densityScore: 0.6, supportingEvidence: [] },
    ];
    const context = { entities: [], relations: [], evidences: [] };
    const result = applyGrounding(provider, insights, context);
    assert.equal(result.length, 1);
    assert.ok(result[0].grounding);
    assert.ok("adjustedConfidence" in result[0]);
  });
});
