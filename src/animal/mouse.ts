import { z } from 'zod';
import { animalBaseShape } from './common.js';
import { makeRodentCatalog, rodentShape } from './rodent.js';
import type { BreedDef, SpeciesCatalog } from './catalog.js';

/**
 * The Mouse spec: the shared animal base + the rodent anatomy base (see
 * `rodent.ts`). Distinct from the rat chiefly in size and fancy-mouse varieties.
 */

export const mouseSpecSchema = z
  .object({
    species: z.literal('mouse').optional(),
    ...animalBaseShape,
    ...rodentShape,
  })
  .strict();
export type MouseSpec = z.infer<typeof mouseSpecSchema>;

const F = 18;

/** Fancy-mouse varieties. */
export const MOUSE_BREEDS: Record<string, BreedDef> = {
  'house-mouse': {
    label: 'House mouse',
    size: 'toy',
    weight: 2,
    overlay: {
      coatType: { standard: F },
      earSize: { large: F },
      tailType: { 'long-smooth': F },
      primaryColor: { grey: F, brown: F / 2 },
      pattern: { solid: F, ticked: F / 2 },
    },
  },
  'fancy-self': {
    label: 'Fancy mouse (self)',
    size: 'toy',
    overlay: {
      coatType: { standard: F, satin: F / 2 },
      earSize: { large: F },
      tailType: { 'long-smooth': F },
      primaryColor: { black: F, chocolate: F, cream: F, silver: F / 2 },
      pattern: { solid: F },
    },
  },
  'fancy-broken': {
    label: 'Fancy mouse (broken-marked)',
    size: 'toy',
    overlay: {
      coatType: { standard: F },
      earSize: { large: F },
      tailType: { 'long-smooth': F },
      primaryColor: { white: F },
      secondaryColor: { black: F, brown: F, tan: F / 2 },
      pattern: { piebald: F, bicolor: F / 2 },
    },
  },
  albino: {
    label: 'Albino mouse',
    size: 'toy',
    overlay: {
      coatType: { standard: F },
      earSize: { large: F },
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

export const mouseCatalog: SpeciesCatalog = makeRodentCatalog({
  species: 'mouse',
  noun: 'mouse',
  babyNoun: 'pup',
  breeds: MOUSE_BREEDS,
});
