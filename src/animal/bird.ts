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
 * The Bird spec. Birds need their own color and pattern vocabulary (feathers come
 * in greens, blues, yellows the mammal palette lacks), so this spec OVERRIDES the
 * base `primaryColor`/`secondaryColor`/`pattern` fields with avian enums, then
 * adds plumage/beak/crest/tail/body anatomy.
 */

/* ───────────────────────────── Bird-specific enums ────────────────────────── */

export const BIRD_COLORS = [
  'black',
  'white',
  'grey',
  'brown',
  'tan',
  'yellow',
  'orange',
  'red',
  'green',
  'blue',
  'teal',
  'pink',
  'multicolor',
] as const;
export const birdColorSchema = enumOf(BIRD_COLORS);

export const BIRD_PATTERNS = [
  'solid',
  'barred',
  'mottled',
  'capped',
  'pied',
  'streaked',
  'iridescent',
] as const;
export const birdPatternSchema = enumOf(BIRD_PATTERNS);

export const BIRD_BODY_TYPES = [
  'songbird',
  'parrot',
  'raptor',
  'waterfowl',
  'gamebird',
  'wader',
] as const;
export const birdBodyTypeSchema = enumOf(BIRD_BODY_TYPES);

export const BIRD_BEAK_SHAPES = [
  'short-conical',
  'hooked',
  'long-pointed',
  'flat-broad',
  'long-slender',
] as const;
export const birdBeakShapeSchema = enumOf(BIRD_BEAK_SHAPES);

export const BIRD_CRESTS = ['none', 'small', 'prominent', 'plume'] as const;
export const birdCrestSchema = enumOf(BIRD_CRESTS);

export const BIRD_TAIL_SHAPES = [
  'short',
  'long',
  'fanned',
  'forked',
  'pointed',
  'streamer',
] as const;
export const birdTailShapeSchema = enumOf(BIRD_TAIL_SHAPES);

/* ─────────────────────────────── The spec ─────────────────────────────────── */

export const birdSpecSchema = z
  .object({
    species: z.literal('bird').optional(),
    ...animalBaseShape,
    // Override the mammal color/pattern base with avian vocabulary.
    primaryColor: birdColorSchema.optional(),
    secondaryColor: birdColorSchema.optional(),
    pattern: birdPatternSchema.optional(),
    bodyType: birdBodyTypeSchema.optional(),
    beakShape: birdBeakShapeSchema.optional(),
    crest: birdCrestSchema.optional(),
    tailShape: birdTailShapeSchema.optional(),
  })
  .strict();
export type BirdSpec = z.infer<typeof birdSpecSchema>;

export const BIRD_FEATURE_VALUES = {
  ...ANIMAL_BASE_FEATURE_VALUES,
  primaryColor: BIRD_COLORS,
  secondaryColor: BIRD_COLORS,
  pattern: BIRD_PATTERNS,
  bodyType: BIRD_BODY_TYPES,
  beakShape: BIRD_BEAK_SHAPES,
  crest: BIRD_CRESTS,
  tailShape: BIRD_TAIL_SHAPES,
} as const;

/* ───────────────────────────── Breed taxonomy ─────────────────────────────── */

const F = 18;

/** "Breed" here = kind of bird; the overlay pins its silhouette + palette. */
export const BIRD_BREEDS: Record<string, BreedDef> = {
  parakeet: {
    label: 'Parakeet / Budgerigar',
    size: 'toy',
    weight: 2,
    overlay: {
      bodyType: { parrot: F },
      beakShape: { 'short-conical': F, hooked: F / 2 },
      crest: { none: F },
      tailShape: { long: F, pointed: F / 2 },
      primaryColor: { green: F, blue: F, yellow: F / 2 },
      pattern: { barred: F, solid: F / 2 },
    },
  },
  cockatiel: {
    label: 'Cockatiel',
    size: 'small',
    overlay: {
      bodyType: { parrot: F },
      beakShape: { 'short-conical': F },
      crest: { prominent: F, plume: F / 2 },
      tailShape: { long: F, pointed: F / 2 },
      primaryColor: { grey: F, yellow: F / 2, white: F / 2 },
      pattern: { solid: F, capped: F / 2 },
    },
  },
  parrot: {
    label: 'Parrot (Amazon / Macaw)',
    size: 'medium',
    overlay: {
      bodyType: { parrot: F },
      beakShape: { hooked: F },
      crest: { none: F },
      tailShape: { long: F, fanned: F / 2 },
      primaryColor: { green: F, red: F, blue: F, multicolor: F },
      pattern: { solid: F, iridescent: F / 2 },
    },
  },
  canary: {
    label: 'Canary / Finch',
    size: 'toy',
    overlay: {
      bodyType: { songbird: F },
      beakShape: { 'short-conical': F },
      crest: { none: F },
      tailShape: { short: F, pointed: F / 2 },
      primaryColor: { yellow: F, orange: F / 2, white: F / 2 },
      pattern: { solid: F },
    },
  },
  robin: {
    label: 'Robin / Songbird',
    size: 'small',
    overlay: {
      bodyType: { songbird: F },
      beakShape: { 'short-conical': F, 'long-pointed': F / 2 },
      crest: { none: F },
      tailShape: { short: F, fanned: F / 2 },
      primaryColor: { brown: F, grey: F / 2 },
      secondaryColor: { orange: F, red: F / 2 },
      pattern: { solid: F, mottled: F / 2 },
    },
  },
  owl: {
    label: 'Owl / Raptor',
    size: 'medium',
    overlay: {
      bodyType: { raptor: F },
      beakShape: { hooked: F },
      crest: { small: F, none: F / 2 },
      tailShape: { short: F, fanned: F / 2 },
      primaryColor: { brown: F, grey: F, white: F / 2 },
      pattern: { mottled: F, barred: F / 2 },
    },
  },
  mixed: {
    label: 'mixed / other bird',
    weight: 1,
    overlay: {},
  },
};

/* ─────────────────────────────── Prompt data ──────────────────────────────── */

const BIRD_PHRASES: Record<string, Record<string, string>> = {
  size: {
    toy: 'a tiny frame',
    small: 'a small frame',
    medium: 'a medium frame',
    large: 'a large frame',
    giant: 'a very large frame',
  },
  build: {
    slight: 'a slender build',
    lean: 'a lean build',
    average: 'an average build',
    stocky: 'a stocky build',
    muscular: 'a powerful build',
    heavy: 'a heavy, broad build',
  },
  bodyType: {
    songbird: 'a small songbird silhouette',
    parrot: 'a parrot silhouette',
    raptor: 'a raptor silhouette',
    waterfowl: 'a waterfowl silhouette',
    gamebird: 'a gamebird silhouette',
    wader: 'a long-legged wading silhouette',
  },
  beakShape: {
    'short-conical': 'a short conical beak',
    hooked: 'a strong hooked beak',
    'long-pointed': 'a long pointed beak',
    'flat-broad': 'a flat, broad bill',
    'long-slender': 'a long slender bill',
  },
  crest: {
    none: '',
    small: 'a small crest',
    prominent: 'a prominent crest',
    plume: 'a sweeping plumed crest',
  },
  tailShape: {
    short: 'a short tail',
    long: 'a long tail',
    fanned: 'a fanned tail',
    forked: 'a forked tail',
    pointed: 'a pointed tail',
    streamer: 'long streamer tail feathers',
  },
  eyeColor: {
    brown: 'dark eyes',
    amber: 'amber eyes',
    hazel: 'dark eyes',
    green: 'pale eyes',
    blue: 'pale eyes',
    copper: 'orange eyes',
    yellow: 'yellow eyes',
    'odd-eyes': 'odd-colored eyes',
  },
};

const BIRD_FEATURE_ORDER = [
  'size',
  'build',
  'bodyType',
  'beakShape',
  'crest',
  'eyeColor',
  'tailShape',
];

function constrainBird(spec: Record<string, unknown>, _rng: Rng): void {
  if (spec.pattern === 'solid') delete spec.secondaryColor;
}

export const birdCatalog: SpeciesCatalog = {
  species: 'bird',
  noun: 'bird',
  babyNoun: 'chick',
  coveringNoun: 'plumage',
  featureValues: BIRD_FEATURE_VALUES,
  priors: ANIMAL_BASE_PRIORS,
  breeds: BIRD_BREEDS,
  phrases: BIRD_PHRASES,
  featureOrder: BIRD_FEATURE_ORDER,
  constrain: constrainBird,
};
