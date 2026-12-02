import {
  ANIMAL_BASE_FEATURE_VALUES,
  ANIMAL_BASE_PRIORS,
  enumOf,
} from './common.js';
import type { BreedDef, SpeciesCatalog } from './catalog.js';
import type { AnimalSpecies } from './kinds.js';
import type { Rng } from '../casting/rng.js';

/**
 * Shared base for the two rodent species the user asked for as distinct kinds —
 * MOUSE and RAT. They share anatomy vocabulary (coat type, ear size, tail), so
 * the enums, spec shape, prompt phrasing and the catalog factory live here;
 * `mouse.ts` and `rat.ts` supply only their own breeds, size and nouns.
 */

/* ──────────────────────────── Rodent-shared enums ─────────────────────────── */

export const RODENT_COAT_TYPES = [
  'standard',
  'rex', // curly
  'longhair',
  'hairless',
  'satin', // high-sheen
] as const;
export const rodentCoatTypeSchema = enumOf(RODENT_COAT_TYPES);

export const RODENT_EAR_SIZES = ['small', 'medium', 'large'] as const;
export const rodentEarSizeSchema = enumOf(RODENT_EAR_SIZES);

export const RODENT_TAIL_TYPES = [
  'long-smooth',
  'long-furred',
  'short',
] as const;
export const rodentTailTypeSchema = enumOf(RODENT_TAIL_TYPES);

/** The rodent-specific fields (spread into each species' `.strict()` object). */
export const rodentShape = {
  coatType: rodentCoatTypeSchema.optional(),
  earSize: rodentEarSizeSchema.optional(),
  tailType: rodentTailTypeSchema.optional(),
} as const;

export const RODENT_FEATURE_VALUES = {
  ...ANIMAL_BASE_FEATURE_VALUES,
  coatType: RODENT_COAT_TYPES,
  earSize: RODENT_EAR_SIZES,
  tailType: RODENT_TAIL_TYPES,
} as const;

/* ─────────────────────────────── Prompt data ──────────────────────────────── */

export const RODENT_PHRASES: Record<string, Record<string, string>> = {
  size: {
    toy: 'a tiny frame',
    small: 'a small frame',
    medium: 'a medium frame',
    large: 'a large frame',
    giant: 'a large frame',
  },
  build: {
    slight: 'a slight build',
    lean: 'a lean build',
    average: 'an average build',
    stocky: 'a stocky build',
    muscular: 'a solid build',
    heavy: 'a heavy, rounded build',
  },
  coatType: {
    standard: 'a smooth standard coat',
    rex: 'a curly rex coat',
    longhair: 'a long coat',
    hairless: 'a hairless body',
    satin: 'a glossy satin coat',
  },
  earSize: {
    small: 'small ears',
    medium: 'medium, rounded ears',
    large: 'large, prominent ears',
  },
  tailType: {
    'long-smooth': 'a long, smooth tail',
    'long-furred': 'a long, furred tail',
    short: 'a short tail',
  },
  eyeColor: {
    brown: 'dark eyes',
    amber: 'amber eyes',
    hazel: 'dark eyes',
    green: 'dark eyes',
    blue: 'dark eyes',
    copper: 'ruby eyes',
    yellow: 'dark eyes',
    'odd-eyes': 'odd-colored eyes',
  },
};

export const RODENT_FEATURE_ORDER = [
  'size',
  'build',
  'earSize',
  'eyeColor',
  'coatType',
  'tailType',
];

function constrainRodent(spec: Record<string, unknown>, _rng: Rng): void {
  if (spec.pattern === 'solid') delete spec.secondaryColor;
  // Hairless rodents have no coat sheen/length to describe beyond "hairless".
}

/** Build a rodent species catalog from its own breeds + nouns (mouse / rat). */
export function makeRodentCatalog(args: {
  species: AnimalSpecies;
  noun: string;
  babyNoun?: string;
  breeds: Record<string, BreedDef>;
}): SpeciesCatalog {
  return {
    species: args.species,
    noun: args.noun,
    babyNoun: args.babyNoun,
    featureValues: RODENT_FEATURE_VALUES,
    priors: ANIMAL_BASE_PRIORS,
    breeds: args.breeds,
    phrases: RODENT_PHRASES,
    featureOrder: RODENT_FEATURE_ORDER,
    constrain: constrainRodent,
  };
}
