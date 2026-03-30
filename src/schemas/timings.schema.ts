import { z } from "zod";

export const TimingsEntrySchema = z.object({
  word: z.string(),
  start: z.number(),
  end: z.number(),
  index: z.number(),
});

export const TimingsSchema = z.array(TimingsEntrySchema);

export type TimingsEntry = z.infer<typeof TimingsEntrySchema>;
export type Timings = z.infer<typeof TimingsSchema>;
