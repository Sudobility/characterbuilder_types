import {
  castAnimalSpecWith,
  composeAnimalPromptWith,
  sanitizeAnimalSpecWith,
  type AnimalCastOptions,
  type AnimalCastResult,
  type SpeciesCatalog,
} from './catalog.js';
import type { AnimalDemographics } from './demographics.js';
import type { AnimalSpecies } from './kinds.js';
import { dogCatalog } from './dog.js';

/**
 * The species catalog registry: the single place that knows which species are
 * built. Adding a species = import its catalog and add one line here (plus its
 * spec schema in `index.ts` and feature groups in the lib).
 */
export const ANIMAL_CATALOGS: Partial<Record<AnimalSpecies, SpeciesCatalog>> = {
  dog: dogCatalog,
};

/** The species that currently have a full implementation. */
export function implementedSpecies(): AnimalSpecies[] {
  return Object.keys(ANIMAL_CATALOGS) as AnimalSpecies[];
}

export function getAnimalCatalog(species: AnimalSpecies): SpeciesCatalog {
  const catalog = ANIMAL_CATALOGS[species];
  if (!catalog)
    throw new Error(`No catalog registered for animal species: ${species}`);
  return catalog;
}

/** The enum feature catalog for a species (keys the caster/validator care about). */
export function animalFeatureValues(
  species: AnimalSpecies
): Record<string, readonly string[]> {
  return getAnimalCatalog(species).featureValues;
}

/** Breed/variety options for a species, as `{ key, label }[]` for a picker. */
export function animalBreeds(
  species: AnimalSpecies
): { key: string; label: string }[] {
  return Object.entries(getAnimalCatalog(species).breeds).map(([key, def]) => ({
    key,
    label: def.label,
  }));
}

/** Cast a complete spec for `species` from a partial + breed-weighted odds. */
export function castAnimalSpec(
  species: AnimalSpecies,
  partial: Record<string, unknown> = {},
  demo: AnimalDemographics = {},
  opts: AnimalCastOptions = {}
): AnimalCastResult {
  return castAnimalSpecWith(getAnimalCatalog(species), partial, demo, opts);
}

/** Compose an image prompt for `species` from a (complete) spec. */
export function composeAnimalPrompt(
  species: AnimalSpecies,
  spec: Record<string, unknown>,
  opts: { pose?: string; expression?: string } = {}
): string {
  return composeAnimalPromptWith(getAnimalCatalog(species), spec, opts);
}

/** Clean an untrusted (LLM) spec for `species` to known keys + allowed values. */
export function sanitizeAnimalSpec(
  species: AnimalSpecies,
  raw: unknown
): Record<string, unknown> {
  return sanitizeAnimalSpecWith(getAnimalCatalog(species), raw);
}
