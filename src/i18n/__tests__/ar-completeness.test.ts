/**
 * ar.json key completeness test — Story 9.7 AC #5, #6.
 * Every key present in en.json must exist in ar.json.
 */
import en from "../en.json";
import ar from "../ar.json";

describe("ar.json completeness", () => {
  const enKeys = Object.keys(en);
  const arKeys = new Set(Object.keys(ar));

  it.each(enKeys)('ar.json has key "%s"', (key) => {
    expect(arKeys.has(key)).toBe(true);
  });

  it("ar.json has no extra keys not in en.json (no orphans)", () => {
    const enKeySet = new Set(Object.keys(en));
    Object.keys(ar).forEach((k) => {
      expect(enKeySet.has(k)).toBe(true);
    });
  });
});
