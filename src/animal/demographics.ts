import { z } from 'zod';
import {
  animalAgeStageSchema,
  animalSexSchema,
  animalSizeSchema,
} from './common.js';
import { animalSpeciesSchema } from './kinds.js';

/**
 * Demographic inputs that STEER the animal casting odds (the breed analog of the
 * human {@link Demographics}). `breed` selects a phenotype overlay; `mix` names
 * two breeds for a crossbreed (traits inherited per-feature from one parent).
 * Everything is optional — with nothing set the caster samples a breed so the
 * animal is still a coherent individual.
 */
export const animalBreedRefSchema = z
  .object({
    /** A breed key from the species catalog, or a free label the LLM resolves. */
    breed: z.string().trim().max(80).optional(),
  })
  .strict();

export const animalDemographicsSchema = z
  .object({
    species: animalSpeciesSchema.optional(),
    breed: z.string().trim().max(80).optional(),
    mix: z.array(animalBreedRefSchema).min(1).max(2).optional(),
    sex: animalSexSchema.optional(),
    ageStage: animalAgeStageSchema.optional(),
    size: animalSizeSchema.optional(),
  })
  .strict();
export type AnimalDemographics = z.infer<typeof animalDemographicsSchema>;

export const EMPTY_ANIMAL_DEMOGRAPHICS: AnimalDemographics = {};
