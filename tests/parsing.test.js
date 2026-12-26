import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { normalizeRecords, parseCSV } from "../utils/parsing.js";

describe("normalizeRecords", () => {
  it("returns array input as-is", () => {
    const input = [{ a: 1 }];
    assert.deepEqual(normalizeRecords(input), input);
  });

  it("extracts first array-of-objects from an object", () => {
    const input = { data: [{ a: 1 }], meta: "info" };
    assert.deepEqual(normalizeRecords(input), [{ a: 1 }]);
  });

  it("wraps single object in array", () => {
    const input = { name: "test" };
    assert.deepEqual(normalizeRecords(input), [{ name: "test" }]);
  });

  it("returns empty array for non-object", () => {
    assert.deepEqual(normalizeRecords("hello"), []);
    assert.deepEqual(normalizeRecords(null), []);
  });

  it("handles csv type with array", () => {
    const rows = [{ a: 1 }];
    assert.deepEqual(normalizeRecords(rows, "csv"), rows);
  });

  it("handles csv type with rows property", () => {
    assert.deepEqual(normalizeRecords({ rows: [{ a: 1 }] }, "csv"), [{ a: 1 }]);
  });
});

describe("parseCSV", () => {
  it("parses simple CSV", () => {
    const csv = "name,age\nAlice,30\nBob,25";
    const result = parseCSV(csv);
    assert.equal(result.length, 2);
    assert.equal(result[0].name, "Alice");
    assert.equal(result[0].age, 30);
    assert.equal(result[1].name, "Bob");
  });

  it("handles quoted fields", () => {
    const csv = 'name,bio\nAlice,"likes, commas"';
    const result = parseCSV(csv);
    assert.equal(result[0].bio, "likes, commas");
  });

  it("handles escaped quotes inside quoted fields", () => {
    const csv = 'name,quote\nAlice,"she said ""hello"""';
    const result = parseCSV(csv);
    assert.equal(result[0].quote, 'she said "hello"');
  });

  it("converts numeric strings to numbers", () => {
    const csv = "val\n42\n-3.14";
    const result = parseCSV(csv);
    assert.equal(result[0].val, 42);
    assert.equal(result[1].val, -3.14);
  });

  it("returns empty for single-line input", () => {
    assert.deepEqual(parseCSV("just-headers"), []);
  });

  it("handles Windows line endings", () => {
    const csv = "a,b\r\n1,2\r\n3,4";
    const result = parseCSV(csv);
    assert.equal(result.length, 2);
  });

  it("handles missing trailing cells", () => {
    const csv = "a,b,c\n1";
    const result = parseCSV(csv);
    assert.equal(result[0].a, 1);
    assert.equal(result[0].b, "");
    assert.equal(result[0].c, "");
  });
});
