import { z } from "zod";

import { STORY_THEMES } from "@/constants/theme";

export const StoryThemeSchema = z.enum(
  STORY_THEMES as unknown as [string, ...string[]],
);

export const MetadataSchema = z.object({
  id: z.string(),
  title: z.string(),
  narrator: z.string(),
  durationSeconds: z.number(),
  mood: z.string(),
  theme: StoryThemeSchema.default("dreamy-sleepy"),
  ageBands: z.array(z.string()).optional(),
  languages: z.array(z.string()).optional(),
});

export type StoryMetadata = z.infer<typeof MetadataSchema>;
