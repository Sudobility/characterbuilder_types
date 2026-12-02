import { z } from 'zod';
import {
  ANIMAL_BASE_FEATURE_VALUES,
  ANIMAL_BASE_PRIORS,
  animalBaseShape,
  enumOf,
} from './common.js';
import type { BreedDef, SpeciesCatalog } from './catalog.js';
import type { Rng } from '../casting/rng.js';

/**
 * The Cat spec: the shared animal base plus feline-specific anatomy (coat length,
 * ear type, face shape, tail). Mirrors `dog.ts` — every field optional, the
 * caster fills the rest from breed-weighted odds.
 */

/* ───────────────────────────── Cat-specific enums ─────────────────────────── */

export const CAT_COAT_LENGTHS = [
  'hairless',
  'short',
  'medium',
  'long',
] as const;
export const catCoatLengthSchema = enumOf(CAT_COAT_LENGTHS);

export const CAT_EAR_TYPES = [
  'pointed',
  'rounded',
  'folded', // Scottish Fold
  'curled', // American Curl
  'tufted', // Maine Coon / lynx tips
] as const;
export const catEarTypeSchema = enumOf(CAT_EAR_TYPES);

export const CAT_FACE_SHAPES = [
  'round',
  'wedge', // Siamese / Oriental
  'triangular',
  'flat', // brachycephalic Persian
] as const;
export const catFaceShapeSchema = enumOf(CAT_FACE_SHAPES);

export const CAT_TAIL_TYPES = [
  'long',
  'medium',
  'short',
  'bobbed', // Manx / bobtail
  'kinked',
  'plumed',
] as const;
export const catTailTypeSchema = enumOf(CAT_TAIL_TYPES);

/* ─────────────────────────────── The spec ─────────────────────────────────── */

export const catSpecSchema = z
  .object({
    species: z.literal('cat').optional(),
    ...animalBaseShape,
    coatLength: catCoatLengthSchema.optional(),
    earType: catEarTypeSchema.optional(),
    faceShape: catFaceShapeSchema.optional(),
    tailType: catTailTypeSchema.optional(),
  })
  .strict();
export type CatSpec = z.infer<typeof catSpecSchema>;

export const CAT_FEATURE_VALUES = {
  ...ANIMAL_BASE_FEATURE_VALUES,
  coatLength: CAT_COAT_LENGTHS,
  earType: CAT_EAR_TYPES,
  faceShape: CAT_FACE_SHAPES,
  tailType: CAT_TAIL_TYPES,
} as const;

/* ───────────────────────────── Breed taxonomy ─────────────────────────────── */

const F = 18;

export const CAT_BREEDS: Record<string, BreedDef> = {
  'domestic-shorthair': {
    label: 'Domestic Shorthair',
    size: 'small',
    weight: 3,
    overlay: {
      coatLength: { short: F },
      earType: { pointed: F },
      faceShape: { round: F },
      tailType: { long: F, medium: F / 2 },
      pattern: { tabby: F, solid: F / 2, bicolor: F / 2 },
    },
  },
  siamese: {
    label: 'Siamese',
    size: 'small',
    overlay: {
      coatLength: { short: F },
      earType: { pointed: F },
      faceShape: { wedge: F },
      tailType: { long: F },
      eyeColor: { blue: F },
      primaryColor: { cream: F, fawn: F / 2 },
      secondaryColor: { brown: F, chocolate: F / 2 },
      pattern: { pointed: F },
    },
  },
  persian: {
    label: 'Persian',
    size: 'medium',
    overlay: {
      coatLength: { long: F },
      earType: { rounded: F },
      faceShape: { flat: F },
      tailType: { plumed: F, medium: F / 2 },
      primaryColor: { white: F, cream: F, grey: F / 2 },
      pattern: { solid: F },
    },
  },
  'maine-coon': {
    label: 'Maine Coon',
    size: 'large',
    overlay: {
      coatLength: { long: F },
      earType: { tufted: F },
      faceShape: { wedge: F, triangular: F / 2 },
      tailType: { plumed: F },
      primaryColor: { brown: F, grey: F / 2 },
      pattern: { tabby: F },
    },
  },
  bengal: {
    label: 'Bengal',
    size: 'medium',
    overlay: {
      coatLength: { short: F },
      earType: { rounded: F },
      faceShape: { wedge: F },
      tailType: { medium: F },
      primaryColor: { golden: F, tan: F / 2 },
      pattern: { spotted: F, merle: F / 2 },
    },
  },
  sphynx: {
    label: 'Sphynx',
    size: 'small',
    overlay: {
      coatLength: { hairless: F },
      earType: { pointed: F },
      faceShape: { wedge: F },
      tailType: { long: F },
      pattern: { solid: F },
    },
  },
  ragdoll: {
    label: 'Ragdoll',
    size: 'large',
    overlay: {
      coatLength: { long: F, medium: F / 2 },
      earType: { rounded: F },
      faceShape: { round: F },
      tailType: { plumed: F },
      eyeColor: { blue: F },
      primaryColor: { cream: F, white: F / 2 },
      secondaryColor: { grey: F, brown: F / 2 },
      pattern: { pointed: F, bicolor: F / 2 },
    },
  },
  'scottish-fold': {
    label: 'Scottish Fold',
    size: 'small',
    overlay: {
      coatLength: { short: F, medium: F / 2 },
      earType: { folded: F },
      faceShape: { round: F },
      tailType: { medium: F },
      pattern: { tabby: F, solid: F / 2 },
    },
  },
  mixed: {
    label: 'mixed breed',
    weight: 2,
    overlay: {},
  },
};

/* ─────────────────────────────── Prompt data ──────────────────────────────── */

const CAT_PHRASES: Record<string, Record<string, string>> = {
  size: {
    toy: 'a toy-sized frame',
    small: 'a small frame',
    medium: 'a medium frame',
    large: 'a large frame',
    giant: 'a giant frame',
  },
  build: {
    slight: 'a slight build',
    lean: 'a lean, athletic build',
    average: 'an average build',
    stocky: 'a stocky, compact build',
    muscular: 'a muscular build',
    heavy: 'a heavy, cobby build',
  },
  coatLength: {
    hairless: 'a hairless coat',
    short: 'a short coat',
    medium: 'a medium-length coat',
    long: 'a long, flowing coat',
  },
  earType: {
    pointed: 'pointed, upright ears',
    rounded: 'rounded ears',
    folded: 'folded ears',
    curled: 'back-curled ears',
    tufted: 'tufted, lynx-tipped ears',
  },
  faceShape: {
    round: 'a round face',
    wedge: 'a wedge-shaped face',
    triangular: 'a triangular face',
    flat: 'a flat, brachycephalic face',
  },
  tailType: {
    long: 'a long tail',
    medium: 'a medium tail',
    short: 'a short tail',
    bobbed: 'a bobbed tail',
    kinked: 'a kinked tail',
    plumed: 'a plumed, bushy tail',
  },
  eyeColor: {
    brown: 'brown eyes',
    amber: 'amber eyes',
    hazel: 'hazel eyes',
    green: 'green eyes',
    blue: 'blue eyes',
    copper: 'copper eyes',
    yellow: 'yellow eyes',
    'odd-eyes': 'odd-colored eyes (heterochromia)',
  },
};

const CAT_FEATURE_ORDER = [
  'size',
  'build',
  'faceShape',
  'earType',
  'eyeColor',
  'coatLength',
  'tailType',
];

function constrainCat(spec: Record<string, unknown>, _rng: Rng): void {
  // A solid pattern has no distinct secondary color.
  if (spec.pattern === 'solid') delete spec.secondaryColor;
}

export const catCatalog: SpeciesCatalog = {
  species: 'cat',
  noun: 'cat',
  babyNoun: 'kitten',
  featureValues: CAT_FEATURE_VALUES,
  priors: ANIMAL_BASE_PRIORS,
  breeds: CAT_BREEDS,
  phrases: CAT_PHRASES,
  featureOrder: CAT_FEATURE_ORDER,
  constrain: constrainCat,
};
