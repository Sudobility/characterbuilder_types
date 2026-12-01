import { z } from 'zod';
import {
  characterKindSchema,
  characterSpecSchema,
  type CharacterSpec,
} from '../animal/index.js';

/**
 * A saved Character: a named FaceSpec the user keeps and iterates on. This is the
 * CRUD entity persisted by `characterbuilder_api` (Postgres). Generated images
 * reference a character by id; `previewImageId` points at the user's chosen hero
 * image for the card/thumbnail.
 */
export interface Character {
  id: string;
  /**
   * The user-chosen name, or `null` for an unnamed character. A character is
   * created the moment the user names one of their generated images; clearing
   * the name ("delete") sets this back to `null`, which hides it from the
   * Characters list while keeping the row (and its image) intact.
   */
  name: string | null;
  /**
   * What kind of character this is: `human` (the classic {@link FaceSpec}) or an
   * animal species (`dog`, `cat`, …). Defaults to `human` for rows created before
   * animals existed, so the embedded `spec` is read as a FaceSpec unless stated.
   */
  kind: z.infer<typeof characterKindSchema>;
  role: string | null;
  notes: string | null;
  spec: CharacterSpec;
  previewImageId: string | null;
  createdAt: string;
  updatedAt: string;
}

export const createCharacterRequestSchema = z.object({
  name: z.string().trim().min(1).max(120),
  /** Defaults to `human`; set to a species for an animal character. */
  kind: characterKindSchema.default('human'),
  role: z.string().trim().max(200).optional(),
  notes: z.string().trim().max(4000).optional(),
  spec: characterSpecSchema.default({}),
  // The generated image this character is made from (its hero/preview image).
  previewImageId: z.string().optional(),
});
export type CreateCharacterRequest = z.infer<
  typeof createCharacterRequestSchema
>;

/** PATCH: every field optional; omitted fields are left unchanged. */
export const updateCharacterRequestSchema = z
  .object({
    // Nullable: passing `null` clears the name ("delete" = unname the character).
    name: z.string().trim().min(1).max(120).nullable().optional(),
    kind: characterKindSchema.optional(),
    role: z.string().trim().max(200).nullable().optional(),
    notes: z.string().trim().max(4000).nullable().optional(),
    spec: characterSpecSchema.optional(),
    previewImageId: z.string().nullable().optional(),
  })
  .refine((v) => Object.keys(v).length > 0, {
    message: 'At least one field must be provided',
  });
export type UpdateCharacterRequest = z.infer<
  typeof updateCharacterRequestSchema
>;

export const updateCharacterImageNoteSchema = z.object({
  note: z.string().trim().max(400).nullable(),
});
