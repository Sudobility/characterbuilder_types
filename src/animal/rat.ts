import { z } from 'zod';
import { animalBaseShape } from './common.js';
import { makeRodentCatalog, rodentShape } from './rodent.js';
import type { BreedDef, SpeciesCatalog } from './catalog.js';

/**
 * The Rat spec: the shared animal base + the rodent anatomy base (see
 * `rodent.ts`). Larger than the mouse, with fancy-rat varieties (dumbo, hooded…).
 */

export const ratSpecSchema = z
  .object({
    species: z.literal('rat').optional(),
    ...animalBaseShape,
    ...rodentShape,
  })
  .strict();
export type RatSpec = z.infer<typeof ratSpecSchema>;

const F = 18;

/** Fancy-rat varieties. */
export const RAT_BREEDS: Record<string, BreedDef> = {
  standard: {
    label: 'Standard rat',
    size: 'small',
    weight: 2,
    overlay: {
      coatType: { standard: F },
      earSize: { medium: F },
      tailType: { 'long-smooth': F },
      primaryColor: { grey: F, brown: F / 2 },
      pattern: { solid: F, ticked: F / 2 },
    },
  },
  dumbo: {
    label: 'Dumbo rat',
    size: 'small',
    overlay: {
      coatType: { standard: F, rex: F / 2 },
      earSize: { large: F },
      tailType: { 'long-smooth': F },
      primaryColor: { grey: F, cream: F, black: F / 2 },
      pattern: { solid: F, bicolor: F / 2 },
    },
  },
  hooded: {
    label: 'Hooded rat',
    size: 'small',
    overlay: {
      coatType: { standard: F },
      earSize: { medium: F },
      tailType: { 'long-smooth': F },
      primaryColor: { white: F },
      secondaryColor: { black: F, brown: F, tan: F / 2 },
      pattern: { piebald: F, bicolor: F / 2 },
    },
  },
  rex: {
    label: 'Rex rat',
    size: 'small',
    overlay: {
      coatType: { rex: F },
      earSize: { medium: F },
      tailType: { 'long-smooth': F },
      primaryColor: { fawn: F, cream: F, grey: F / 2 },
      pattern: { solid: F },
    },
  },
  albino: {
    label: 'Albino rat',
    size: 'small',
    overlay: {
      coatType: { standard: F },
      earSize: { medium: F },
      tailType: { 'long-smooth': F },
      eyeColor: { copper: F },
      primaryColor: { white: F },
      pattern: { solid: F },
    },
  },
  mixed: {
    label: 'mixed variety',
    weight: 1,
    overlay: {},
  },
};

export const ratCatalog: SpeciesCatalog = makeRodentCatalog({
  species: 'rat',
  noun: 'rat',
  babyNoun: 'pup',
  breeds: RAT_BREEDS,
});
