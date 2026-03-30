/**
 * timings.schema.ts — Zod validation tests
 */
import { TimingsSchema } from "../timings.schema";

describe("TimingsSchema", () => {
  it("accepts a valid timings array", () => {
    const valid = [
      { word: "Once", start: 0.0, end: 0.42, index: 0 },
      { word: "upon", start: 0.45, end: 0.78, index: 1 },
    ];
    expect(() => TimingsSchema.parse(valid)).not.toThrow();
  });

  it("rejects an object missing required fields", () => {
    const invalid = [{ word: "Once", start: 0.0 }]; // missing end, index
    expect(() => TimingsSchema.parse(invalid)).toThrow();
  });

  it("rejects non-numeric start/end/index", () => {
    const invalid = [{ word: "Once", start: "0.0", end: "0.42", index: "0" }];
    expect(() => TimingsSchema.parse(invalid)).toThrow();
  });

  it("accepts an empty array (no timings = no highlighting)", () => {
    expect(() => TimingsSchema.parse([])).not.toThrow();
  });

  it("infers TimingsEntry type correctly", () => {
    const entries = TimingsSchema.parse([
      { word: "test", start: 1.0, end: 2.0, index: 0 },
    ]);
    expect(typeof entries[0]?.word).toBe("string");
    expect(typeof entries[0]?.start).toBe("number");
    expect(typeof entries[0]?.end).toBe("number");
    expect(typeof entries[0]?.index).toBe("number");
  });
});
