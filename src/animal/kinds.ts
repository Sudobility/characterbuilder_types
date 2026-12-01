import { z } from 'zod';
import { enumOf } from './common.js';

/**
 * A Character is a HUMAN (the classic {@link FaceSpec}) or one of six ANIMAL
 * species. `kind` is the top-level discriminator stored on the character row and
 * carried on every generation request; for an animal it equals the species.
 */
export const ANIMAL_SPECIES = [
  'dog',
  'cat',
  'mouse',
  'rat',
  'bird',
  'snake',
] as const;
export const animalSpeciesSchema = enumOf(ANIMAL_SPECIES);
export type AnimalSpecies = z.infer<typeof animalSpeciesSchema>;

export const CHARACTER_KINDS = ['human', ...ANIMAL_SPECIES] as const;
export const characterKindSchema = enumOf(CHARACTER_KINDS);
export type CharacterKind = z.infer<typeof characterKindSchema>;

/** True when a kind denotes an animal species (anything but `human`). */
export function isAnimalKind(kind: CharacterKind): kind is AnimalSpecies {
  return kind !== 'human';
}
