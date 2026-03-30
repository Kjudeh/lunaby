import { getStoryAssetUrl } from "./cdn";

describe("getStoryAssetUrl", () => {
  beforeAll(() => {
    process.env["EXPO_PUBLIC_CDN_URL"] = "https://d1abc.cloudfront.net";
  });

  afterAll(() => {
    delete process.env["EXPO_PUBLIC_CDN_URL"];
  });

  it("builds audio URL with language suffix", () => {
    expect(getStoryAssetUrl("story_001", "audio", { language: "en" })).toBe(
      "https://d1abc.cloudfront.net/stories/story_001/audio_en.aac",
    );
  });

  it("builds Spanish audio URL", () => {
    expect(getStoryAssetUrl("story_001", "audio", { language: "es" })).toBe(
      "https://d1abc.cloudfront.net/stories/story_001/audio_es.aac",
    );
  });

  it("builds illustration URL with zero-padded index", () => {
    expect(
      getStoryAssetUrl("story_001", "illustration", { illustrationIndex: 3 }),
    ).toBe(
      "https://d1abc.cloudfront.net/stories/story_001/illustration_03.webp",
    );
  });

  it("builds metadata URL without language suffix", () => {
    expect(getStoryAssetUrl("story_001", "metadata")).toBe(
      "https://d1abc.cloudfront.net/stories/story_001/metadata.json",
    );
  });

  it("builds timings URL with language suffix", () => {
    expect(getStoryAssetUrl("story_001", "timings", { language: "en" })).toBe(
      "https://d1abc.cloudfront.net/stories/story_001/timings_en.json",
    );
  });

  it("defaults illustration index to 01 when not specified", () => {
    expect(getStoryAssetUrl("story_001", "illustration")).toBe(
      "https://d1abc.cloudfront.net/stories/story_001/illustration_01.webp",
    );
  });
});
