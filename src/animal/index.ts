import { z } from 'zod';
import { faceSpecSchema } from '../face/index.js';
import { dogSpecSchema } from './dog.js';
import type { CharacterKind } from './kinds.js';

/**
 * Animal characters: a `kind`/`species` discriminator plus per-species specs.
 * Barrel for the whole `animal/` module tree.
 */
export * from './common.js';
export * from './kinds.js';
export * from './demographics.js';
export * from './catalog.js';
export * from './dog.js';
export * from './registry.js';

/**
 * The spec schemas per animal species. Adding a species adds one entry here (and
 * its catalog in `registry.ts`). Kept as a map so {@link specSchemaForKind} can
 * resolve the exact schema for a `kind` without an ambiguous bare union.
 */
export const ANIMAL_SPEC_SCHEMAS = {
  dog: dogSpecSchema,
} as const;

/** Union of every animal species spec (grows as species are added). */
export const animalSpecSchema = dogSpecSchema;
export type AnimalSpec = z.infer<typeof animalSpecSchema>;

/** A Character's spec is a human FaceSpec OR one of the animal species specs. */
export const characterSpecSchema = z.union([faceSpecSchema, dogSpecSchema]);
export type CharacterSpec = z.infer<typeof characterSpecSchema>;

/**
 * Resolve the Zod schema that validates a spec for a given `kind`. Human → the
 * classic FaceSpec; an animal species → its own spec. Falls back to FaceSpec for
 * a species not yet implemented, so unknown kinds never crash validation.
 */
export function specSchemaForKind(kind: CharacterKind): z.ZodTypeAny {
  if (kind === 'human') return faceSpecSchema;
  const schema = ANIMAL_SPEC_SCHEMAS[kind as keyof typeof ANIMAL_SPEC_SCHEMAS];
  return schema ?? faceSpecSchema;
}
