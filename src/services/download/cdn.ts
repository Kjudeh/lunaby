// Constructs CloudFront CDN URLs for story package assets.
// Used by DownloadService (Story 6.x) and AudioService (Story 5.x).
// URL pattern: https://<CDN_BASE>/stories/<storyId>/<filename>

function getCdnBase(): string {
  const base = process.env["EXPO_PUBLIC_CDN_URL"] ?? "";
  if (!base && __DEV__) {
    console.warn(
      "[cdn] EXPO_PUBLIC_CDN_URL is not set. Story downloads will fail.",
    );
  }
  return base;
}

export type StoryAssetType =
  | "audio"
  | "timings"
  | "subtitles"
  | "illustration"
  | "metadata";

export function getStoryAssetUrl(
  storyId: string,
  assetType: StoryAssetType,
  options: { language?: string; illustrationIndex?: number } = {},
): string {
  const { language = "en", illustrationIndex = 1 } = options;
  const base = `${getCdnBase()}/stories/${storyId}`;

  switch (assetType) {
    case "audio":
      return `${base}/audio_${language}.aac`;
    case "timings":
      return `${base}/timings_${language}.json`;
    case "subtitles":
      return `${base}/subtitles_${language}.json`;
    case "illustration":
      return `${base}/illustration_${String(illustrationIndex).padStart(
        2,
        "0",
      )}.webp`;
    case "metadata":
      return `${base}/metadata.json`;
    default:
      throw new Error(`Unknown asset type: ${assetType satisfies never}`);
  }
}
