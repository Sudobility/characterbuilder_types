import { z } from 'zod';

export const LOOKALIKE_LEVELS = ['low', 'medium', 'high'] as const;
export const lookalikeLevelSchema = z.enum(LOOKALIKE_LEVELS);
export type LookalikeLevel = z.infer<typeof lookalikeLevelSchema>;

export const DEFAULT_LOOKALIKE_LEVEL: LookalikeLevel = 'low';

export const LOOKALIKE_PROMPT_START =
  'Create a portrait with a softened resemblance to the reference photo.';

export const LOOKALIKE_PROFILES = {
  low: {
    referenceMaxDimension: 96,
    direction:
      'Make the subject remotely recognizable. Keep one or two broad visual cues. Change at least three unedited visible features, such as eye spacing, nose contour, cheek shape, mouth shape or jawline. The same pose and outfit should still read as a different face.',
  },
  medium: {
    referenceMaxDimension: 320,
    direction:
      'Keep a clear resemblance through the overall facial structure and several recognizable features. Make two noticeable, natural changes to unedited features such as the nose, cheeks, mouth or jaw. The portrait should feel related while remaining visibly distinct from the reference.',
  },
  high: {
    referenceMaxDimension: 768,
    direction:
      'Keep the subject highly recognizable through facial proportions, feature placement, and distinctive visual cues. Make a fresh portrait with a small but visible change to one or two unedited facial features, such as the cheek contour or nose tip. Do not produce a pixel copy, and make the distinction visible beyond pose, clothing or lighting.',
  },
} satisfies Record<
  LookalikeLevel,
  { referenceMaxDimension: number; direction: string }
>;
