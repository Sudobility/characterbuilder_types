import { z } from 'zod';
import { enumOf } from './common.js';

/**
 * A Character is a HUMAN (the classic {@link FaceSpec}) or an ANIMAL. Animals are
 * either one of six rich, per-species specs or the open-ended `other` category,
 * where the user names the animal and describes it in free text. `kind` is the
 * top-level discriminator stored on the character row and carried on every
 * generation request; for an animal it equals the species (or `other`).
 */
export const ANIMAL_SPECIES = [
  'dog',
  'cat',
  'mouse',
  'rat',
  'bird',
  'snake',
  'other',
] as const;
export const animalSpeciesSchema = enumOf(ANIMAL_SPECIES);
export type AnimalSpecies = z.infer<typeof animalSpeciesSchema>;

/** The open-ended animal category: any animal the user types in by name. */
export const OTHER_ANIMAL_KIND = 'other' as const;

export const CHARACTER_KINDS = ['human', ...ANIMAL_SPECIES] as const;
export const characterKindSchema = enumOf(CHARACTER_KINDS);
export type CharacterKind = z.infer<typeof characterKindSchema>;

/** True when a kind denotes an animal (anything but `human`). */
export function isAnimalKind(kind: CharacterKind): kind is AnimalSpecies {
  return kind !== 'human';
}

/**
 * True for the open-ended `other` animal — the one kind with no fixed trait
 * vocabulary or breeds, driven instead by a free-text name + description.
 */
export function isOtherAnimalKind(kind: CharacterKind): boolean {
  return kind === OTHER_ANIMAL_KIND;
}
