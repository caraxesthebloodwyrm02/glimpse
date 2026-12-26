import { describe, it } from "node:test";
import assert from "node:assert/strict";
import {
  slugify,
  normalizeName,
  findBestEntityMatch,
  escRegExp,
  unique,
  clone,
  flattenRecord,
  guessPrimitiveType,
  normalizeScalar,
  includesWord,
  clamp,
  resolvePath,
  compareFact,
  bucketYear,
  createSemanticIndex,
} from "../utils/utils.js";

describe("slugify", () => {
  it("lowercases and replaces non-alphanumeric chars", () => {
    assert.equal(slugify("Hello World!"), "hello-world");
  });

  it("trims leading/trailing hyphens", () => {
    assert.equal(slugify("--test--"), "test");
  });

  it("truncates to 48 chars", () => {
    const long = "a".repeat(60);
    assert.ok(slugify(long).length <= 48);
  });

  it("returns 'item' for empty input", () => {
    assert.equal(slugify(""), "item");
    assert.equal(slugify(null), "item");
    assert.equal(slugify(undefined), "item");
  });
});

describe("normalizeName", () => {
  it("lowercases and trims", () => {
    assert.equal(normalizeName("  Hello  World  "), "hello world");
  });

  it("handles null/undefined", () => {
    assert.equal(normalizeName(null), "");
    assert.equal(normalizeName(undefined), "");
  });
});

describe("findBestEntityMatch", () => {
  const entities = [
    { name: "React Component" },
    { name: "Vue Plugin" },
    { name: "Angular Service" },
  ];
  const byName = new Map([["react component", entities[0]]]);

  it("finds exact match via byName map", () => {
    assert.equal(findBestEntityMatch("React Component", entities, byName), entities[0]);
  });

  it("finds slug match", () => {
    assert.equal(findBestEntityMatch("vue-plugin", entities, byName), entities[1]);
  });

  it("finds partial match where input contains entity name", () => {
    assert.equal(findBestEntityMatch("my angular service test", entities, byName), entities[2]);
  });

  it("returns null for no match", () => {
    assert.equal(findBestEntityMatch("svelte store", entities, byName), null);
  });

  it("returns null for empty input", () => {
    assert.equal(findBestEntityMatch("", entities, byName), null);
  });
});

describe("escRegExp", () => {
  it("escapes special regex characters", () => {
    assert.equal(escRegExp("file.js"), "file\\.js");
    assert.equal(escRegExp("a+b*c"), "a\\+b\\*c");
  });
});

describe("unique", () => {
  it("deduplicates values", () => {
    assert.deepEqual(unique([1, 2, 2, 3]), [1, 2, 3]);
  });

  it("filters out null and empty strings", () => {
    assert.deepEqual(unique(["a", "", null, "b", undefined, "a"]), ["a", "b"]);
  });
});

describe("clone", () => {
  it("deep clones an object", () => {
    const obj = { a: { b: 1 } };
    const cloned = clone(obj);
    cloned.a.b = 2;
    assert.equal(obj.a.b, 1);
  });
});

describe("flattenRecord", () => {
  it("flattens key-value pairs into a string", () => {
    assert.equal(flattenRecord({ name: "test", value: 42 }), "name: test value: 42");
  });

  it("handles null/undefined", () => {
    assert.equal(flattenRecord(null), "");
  });
});

describe("guessPrimitiveType", () => {
  it("detects numbers", () => {
    assert.equal(guessPrimitiveType([1, 2, 3]), "number");
  });

  it("detects booleans", () => {
    assert.equal(guessPrimitiveType([true, false, true]), "boolean");
  });

  it("detects dates", () => {
    assert.equal(guessPrimitiveType(["2024", "2025-01", "2025-01-15"]), "date");
  });

  it("detects strings", () => {
    assert.equal(guessPrimitiveType(["hello", "world"]), "string");
  });

  it("returns unknown for empty array", () => {
    assert.equal(guessPrimitiveType([]), "unknown");
  });
});

describe("normalizeScalar", () => {
  it("converts numeric strings to numbers", () => {
    assert.equal(normalizeScalar("42"), 42);
    assert.equal(normalizeScalar("-3.14"), -3.14);
  });

  it("trims whitespace", () => {
    assert.equal(normalizeScalar("  hello  "), "hello");
  });

  it("returns empty string for empty input", () => {
    assert.equal(normalizeScalar("  "), "");
  });

  it("passes through non-strings", () => {
    assert.equal(normalizeScalar(42), 42);
    assert.equal(normalizeScalar(null), null);
  });
});

describe("includesWord", () => {
  it("matches whole words", () => {
    assert.equal(includesWord("hello world", "hello"), true);
    assert.equal(includesWord("hello world", "hell"), false);
  });
});

describe("clamp", () => {
  it("clamps to range", () => {
    assert.equal(clamp(5, 0, 10), 5);
    assert.equal(clamp(-1, 0, 10), 0);
    assert.equal(clamp(15, 0, 10), 10);
  });
});

describe("resolvePath", () => {
  it("resolves nested paths", () => {
    assert.equal(resolvePath({ a: { b: { c: 42 } } }, "a.b.c"), 42);
  });

  it("returns undefined for missing paths", () => {
    assert.equal(resolvePath({ a: 1 }, "b.c"), undefined);
  });

  it("handles null scope", () => {
    assert.equal(resolvePath(null, "a"), undefined);
  });
});

describe("compareFact", () => {
  it("checks exists", () => {
    assert.equal(compareFact("hello", "exists"), true);
    assert.equal(compareFact(null, "exists"), false);
    assert.equal(compareFact("", "exists"), false);
  });

  it("checks is", () => {
    assert.equal(compareFact("a", "is", "a"), true);
    assert.equal(compareFact("a", "is", "b"), false);
  });

  it("checks contains for strings", () => {
    assert.equal(compareFact("hello world", "contains", "world"), true);
  });

  it("checks contains for arrays", () => {
    assert.equal(compareFact([1, 2, 3], "contains", 2), true);
  });

  it("checks numeric comparisons", () => {
    assert.equal(compareFact(10, ">", 5), true);
    assert.equal(compareFact(10, "<", 5), false);
    assert.equal(compareFact(5, ">=", 5), true);
    assert.equal(compareFact(5, "<=", 5), true);
  });

  it("checks inequality", () => {
    assert.equal(compareFact("a", "!=", "b"), true);
    assert.equal(compareFact("a", "!=", "a"), false);
  });
});

describe("bucketYear", () => {
  it("buckets by decade", () => {
    assert.equal(bucketYear(2024), "2020s");
    assert.equal(bucketYear(1995), "1990s");
  });

  it("returns null for non-numbers", () => {
    assert.equal(bucketYear("2024"), null);
    assert.equal(bucketYear(null), null);
  });
});

describe("createSemanticIndex", () => {
  it("creates index from config", () => {
    const config = {
      semantic_packs: {
        dimension_aliases: { size: ["magnitude"] },
        query_aliases: { big: "large" },
        synonym_groups: {},
        phonetics: {},
        literary_variants: {},
        tone_cues: {},
      },
      taxonomy: { domains: [{ id: "physics" }] },
    };
    const index = createSemanticIndex(config);
    assert.deepEqual(index.dimensionAliases, { size: ["magnitude"] });
    assert.deepEqual(index.taxonomyDomains, [{ id: "physics" }]);
  });

  it("handles empty config", () => {
    const index = createSemanticIndex({});
    assert.deepEqual(index.dimensionAliases, {});
    assert.deepEqual(index.taxonomyDomains, []);
  });
});
