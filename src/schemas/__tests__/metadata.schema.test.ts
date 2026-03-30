/**
 * Metadata schema tests
 */
import { MetadataSchema } from "../metadata.schema";

const VALID_BASE = {
  id: "story_001",
  title: "The Sleepy Fox",
  narrator: "Roxy",
  durationSeconds: 720,
  mood: "dreamy-sleepy",
};

describe("MetadataSchema", () => {
  it("accepts a valid metadata object with theme", () => {
    const result = MetadataSchema.safeParse({
      ...VALID_BASE,
      theme: "magical-dreams",
    });
    expect(result.success).toBe(true);
  });

  it("defaults theme to dreamy-sleepy when field is absent", () => {
    const result = MetadataSchema.safeParse(VALID_BASE);
    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.data.theme).toBe("dreamy-sleepy");
    }
  });

  it("accepts all 6 valid theme values", () => {
    const themes = [
      "cozy-calm",
      "magical-dreams",
      "giggles",
      "nature-animals",
      "brave-kind",
      "dreamy-sleepy",
    ];
    themes.forEach((theme) => {
      const result = MetadataSchema.safeParse({ ...VALID_BASE, theme });
      expect(result.success).toBe(true);
    });
  });

  it("rejects an unknown theme value", () => {
    const result = MetadataSchema.safeParse({
      ...VALID_BASE,
      theme: "neon-chaos",
    });
    expect(result.success).toBe(false);
  });

  it("rejects when required fields are missing", () => {
    const result = MetadataSchema.safeParse({ title: "Incomplete" });
    expect(result.success).toBe(false);
  });
});
