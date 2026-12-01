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
 * The Dog spec: the shared animal base plus canine-specific anatomy (coat, skull,
 * muzzle, ears, tail, legs, markings). Every field is optional; the caster fills
 * the rest from breed-weighted odds. The first fully-built species — the pattern
 * the others follow.
 */

/* ───────────────────────────── Dog-specific enums ─────────────────────────── */

export const DOG_COAT_LENGTHS = [
  'hairless',
  'short',
  'medium',
  'long',
  'wiry',
] as const;
export const dogCoatLengthSchema = enumOf(DOG_COAT_LENGTHS);

export const DOG_COAT_TEXTURES = [
  'smooth',
  'double',
  'wiry',
  'curly',
  'silky',
  'corded',
] as const;
export const dogCoatTextureSchema = enumOf(DOG_COAT_TEXTURES);

export const DOG_HEAD_SHAPES = [
  'brachycephalic', // short, flat-faced (pug, bulldog)
  'mesocephalic', // medium (labrador)
  'dolichocephalic', // long, narrow (collie, greyhound)
] as const;
export const dogHeadShapeSchema = enumOf(DOG_HEAD_SHAPES);

export const DOG_MUZZLE_LENGTHS = ['short', 'medium', 'long'] as const;
export const dogMuzzleLengthSchema = enumOf(DOG_MUZZLE_LENGTHS);

export const DOG_EAR_CARRIAGES = [
  'erect',
  'semi-erect',
  'button',
  'rose',
  'drop', // pendant / hanging
  'folded',
] as const;
export const dogEarCarriageSchema = enumOf(DOG_EAR_CARRIAGES);

export const DOG_EAR_SIZES = ['small', 'medium', 'large'] as const;
export const dogEarSizeSchema = enumOf(DOG_EAR_SIZES);

export const DOG_TAIL_TYPES = [
  'straight',
  'saber',
  'sickle',
  'curled',
  'plumed',
  'docked',
  'bobtail',
] as const;
export const dogTailTypeSchema = enumOf(DOG_TAIL_TYPES);

export const DOG_LEG_LENGTHS = ['short', 'medium', 'long'] as const;
export const dogLegLengthSchema = enumOf(DOG_LEG_LENGTHS);

export const DOG_MARKINGS = [
  'none',
  'mask',
  'blaze',
  'points',
  'saddle',
  'socks',
  'spotted',
] as const;
export const dogMarkingSchema = enumOf(DOG_MARKINGS);

/* ─────────────────────────────── The spec ─────────────────────────────────── */

export const dogSpecSchema = z
  .object({
    species: z.literal('dog').optional(),
    ...animalBaseShape,
    coatLength: dogCoatLengthSchema.optional(),
    coatTexture: dogCoatTextureSchema.optional(),
    headShape: dogHeadShapeSchema.optional(),
    muzzleLength: dogMuzzleLengthSchema.optional(),
    earCarriage: dogEarCarriageSchema.optional(),
    earSize: dogEarSizeSchema.optional(),
    tailType: dogTailTypeSchema.optional(),
    legLength: dogLegLengthSchema.optional(),
    markings: dogMarkingSchema.optional(),
  })
  .strict();
export type DogSpec = z.infer<typeof dogSpecSchema>;

/** The enum features the caster fills (base ∪ dog-specific). */
export const DOG_FEATURE_VALUES = {
  ...ANIMAL_BASE_FEATURE_VALUES,
  coatLength: DOG_COAT_LENGTHS,
  coatTexture: DOG_COAT_TEXTURES,
  headShape: DOG_HEAD_SHAPES,
  muzzleLength: DOG_MUZZLE_LENGTHS,
  earCarriage: DOG_EAR_CARRIAGES,
  earSize: DOG_EAR_SIZES,
  tailType: DOG_TAIL_TYPES,
  legLength: DOG_LEG_LENGTHS,
  markings: DOG_MARKINGS,
} as const;

/* ───────────────────────────── Breed taxonomy ─────────────────────────────── */

const F = 18; // overlay factor: strongly favor a breed-typical value

/** A curated set of common breeds + a crossbreed catch-all. */
export const DOG_BREEDS: Record<string, BreedDef> = {
  labrador: {
    label: 'Labrador Retriever',
    size: 'large',
    overlay: {
      coatLength: { short: F },
      coatTexture: { double: F },
      headShape: { mesocephalic: F },
      earCarriage: { drop: F },
      tailType: { straight: F, saber: F / 2 },
      primaryColor: { black: F, golden: F, chocolate: F },
      pattern: { solid: F },
    },
  },
  'german-shepherd': {
    label: 'German Shepherd',
    size: 'large',
    overlay: {
      coatLength: { medium: F },
      coatTexture: { double: F },
      headShape: { dolichocephalic: F },
      earCarriage: { erect: F },
      tailType: { saber: F, plumed: F / 2 },
      primaryColor: { tan: F, black: F / 2 },
      secondaryColor: { black: F },
      pattern: { bicolor: F, sable: F / 2 },
      markings: { saddle: F, mask: F / 2 },
    },
  },
  'golden-retriever': {
    label: 'Golden Retriever',
    size: 'large',
    overlay: {
      coatLength: { long: F, medium: F / 2 },
      coatTexture: { silky: F },
      headShape: { mesocephalic: F },
      earCarriage: { drop: F },
      tailType: { plumed: F },
      primaryColor: { golden: F, cream: F / 2 },
      pattern: { solid: F },
    },
  },
  'french-bulldog': {
    label: 'French Bulldog',
    size: 'small',
    overlay: {
      coatLength: { short: F },
      coatTexture: { smooth: F },
      headShape: { brachycephalic: F },
      muzzleLength: { short: F },
      earCarriage: { erect: F },
      earSize: { large: F },
      tailType: { bobtail: F },
      legLength: { short: F },
      primaryColor: { fawn: F, cream: F / 2, brown: F / 2 },
      pattern: { solid: F, brindle: F / 2 },
    },
  },
  poodle: {
    label: 'Poodle',
    size: 'medium',
    overlay: {
      coatLength: { long: F },
      coatTexture: { curly: F },
      headShape: { dolichocephalic: F },
      earCarriage: { drop: F },
      tailType: { straight: F },
      primaryColor: { white: F, black: F, apricot: F, brown: F / 2 },
      pattern: { solid: F },
    },
  },
  beagle: {
    label: 'Beagle',
    size: 'small',
    overlay: {
      coatLength: { short: F },
      coatTexture: { smooth: F },
      headShape: { mesocephalic: F },
      earCarriage: { drop: F },
      earSize: { large: F },
      tailType: { saber: F },
      primaryColor: { white: F },
      secondaryColor: { tan: F, black: F },
      pattern: { tricolor: F },
    },
  },
  husky: {
    label: 'Siberian Husky',
    size: 'large',
    overlay: {
      coatLength: { medium: F },
      coatTexture: { double: F },
      headShape: { mesocephalic: F },
      earCarriage: { erect: F },
      tailType: { plumed: F, curled: F / 2 },
      eyeColor: { blue: F, 'odd-eyes': F / 2, brown: F / 2 },
      primaryColor: { grey: F, black: F / 2, white: F / 2 },
      secondaryColor: { white: F },
      pattern: { bicolor: F },
      markings: { mask: F },
    },
  },
  corgi: {
    label: 'Pembroke Welsh Corgi',
    size: 'small',
    overlay: {
      coatLength: { medium: F },
      coatTexture: { double: F },
      headShape: { mesocephalic: F },
      earCarriage: { erect: F },
      earSize: { large: F },
      tailType: { bobtail: F, docked: F / 2 },
      legLength: { short: F },
      primaryColor: { tan: F, red: F },
      secondaryColor: { white: F },
      pattern: { bicolor: F },
    },
  },
  dachshund: {
    label: 'Dachshund',
    size: 'small',
    overlay: {
      coatLength: { short: F, long: F / 2, wiry: F / 2 },
      headShape: { dolichocephalic: F },
      muzzleLength: { long: F },
      earCarriage: { drop: F },
      legLength: { short: F },
      tailType: { saber: F },
      primaryColor: { red: F, black: F / 2, chocolate: F / 2 },
      pattern: { solid: F },
    },
  },
  'border-collie': {
    label: 'Border Collie',
    size: 'medium',
    overlay: {
      coatLength: { medium: F, long: F / 2 },
      coatTexture: { double: F },
      headShape: { dolichocephalic: F },
      earCarriage: { 'semi-erect': F },
      tailType: { plumed: F },
      primaryColor: { black: F },
      secondaryColor: { white: F },
      pattern: { bicolor: F },
      markings: { blaze: F, socks: F / 2 },
    },
  },
  mixed: {
    label: 'mixed breed',
    weight: 2,
    overlay: {},
  },
};

/* ─────────────────────────────── Prompt data ──────────────────────────────── */

const DOG_PHRASES: Record<string, Record<string, string>> = {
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
    heavy: 'a heavy, broad build',
  },
  coatLength: {
    hairless: 'a hairless coat',
    short: 'a short coat',
    medium: 'a medium-length coat',
    long: 'a long coat',
    wiry: 'a wiry coat',
  },
  coatTexture: {
    smooth: 'smooth fur',
    double: 'a dense double coat',
    wiry: 'coarse, wiry fur',
    curly: 'curly fur',
    silky: 'silky, feathered fur',
    corded: 'corded fur',
  },
  headShape: {
    brachycephalic: 'a short, flat-faced head',
    mesocephalic: 'a medium, balanced head',
    dolichocephalic: 'a long, narrow head',
  },
  muzzleLength: {
    short: 'a short muzzle',
    medium: 'a medium muzzle',
    long: 'a long muzzle',
  },
  earCarriage: {
    erect: 'erect, pricked ears',
    'semi-erect': 'semi-erect ears',
    button: 'button ears',
    rose: 'rose ears',
    drop: 'drop, pendant ears',
    folded: 'folded ears',
  },
  earSize: {
    small: 'small ears',
    medium: '',
    large: 'large ears',
  },
  tailType: {
    straight: 'a straight tail',
    saber: 'a saber tail',
    sickle: 'a sickle tail',
    curled: 'a tail curled over the back',
    plumed: 'a plumed, feathered tail',
    docked: 'a docked tail',
    bobtail: 'a natural bobtail',
  },
  legLength: {
    short: 'short legs',
    medium: '',
    long: 'long legs',
  },
  markings: {
    none: '',
    mask: 'a dark facial mask',
    blaze: 'a white blaze on the face',
    points: 'tan points',
    saddle: 'a saddle marking over the back',
    socks: 'white socks',
    spotted: 'spotted markings',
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

const DOG_FEATURE_ORDER = [
  'size',
  'build',
  'headShape',
  'muzzleLength',
  'earCarriage',
  'earSize',
  'eyeColor',
  'coatLength',
  'coatTexture',
  'markings',
  'legLength',
  'tailType',
];

/** Dog hard constraints: keep independent draws biologically coherent. */
function constrainDog(spec: Record<string, unknown>, _rng: Rng): void {
  // A hairless coat has no texture to describe.
  if (spec.coatLength === 'hairless') delete spec.coatTexture;
  // Wiry coat length and texture agree.
  if (spec.coatLength === 'wiry') spec.coatTexture = 'wiry';
  // Flat-faced breeds have short muzzles.
  if (spec.headShape === 'brachycephalic') spec.muzzleLength = 'short';
  // A solid pattern has no distinct secondary color.
  if (spec.pattern === 'solid') delete spec.secondaryColor;
}

export const dogCatalog: SpeciesCatalog = {
  species: 'dog',
  noun: 'dog',
  babyNoun: 'puppy',
  featureValues: DOG_FEATURE_VALUES,
  priors: ANIMAL_BASE_PRIORS,
  breeds: DOG_BREEDS,
  phrases: DOG_PHRASES,
  featureOrder: DOG_FEATURE_ORDER,
  constrain: constrainDog,
};
