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
 * The Snake spec. Snakes get their own color + pattern vocabulary (banded,
 * blotched, diamond…) overriding the mammal base, plus serpentine anatomy —
 * body length, girth, head shape, scale texture.
 */

/* ──────────────────────────── Snake-specific enums ────────────────────────── */

export const SNAKE_COLORS = [
  'black',
  'white',
  'brown',
  'tan',
  'olive',
  'green',
  'yellow',
  'orange',
  'red',
  'grey',
  'cream',
] as const;
export const snakeColorSchema = enumOf(SNAKE_COLORS);

export const SNAKE_PATTERNS = [
  'solid',
  'banded',
  'blotched',
  'striped',
  'diamond',
  'speckled',
  'reticulated',
] as const;
export const snakePatternSchema = enumOf(SNAKE_PATTERNS);

export const SNAKE_BODY_LENGTHS = [
  'short',
  'medium',
  'long',
  'very-long',
] as const;
export const snakeBodyLengthSchema = enumOf(SNAKE_BODY_LENGTHS);

export const SNAKE_GIRTHS = ['slender', 'medium', 'thick'] as const;
export const snakeGirthSchema = enumOf(SNAKE_GIRTHS);

export const SNAKE_HEAD_SHAPES = [
  'rounded',
  'arrow', // triangular / viper
  'broad',
  'narrow',
] as const;
export const snakeHeadShapeSchema = enumOf(SNAKE_HEAD_SHAPES);

export const SNAKE_SCALE_TEXTURES = [
  'smooth',
  'keeled',
  'glossy',
  'matte',
] as const;
export const snakeScaleTextureSchema = enumOf(SNAKE_SCALE_TEXTURES);

/* ─────────────────────────────── The spec ─────────────────────────────────── */

export const snakeSpecSchema = z
  .object({
    species: z.literal('snake').optional(),
    ...animalBaseShape,
    primaryColor: snakeColorSchema.optional(),
    secondaryColor: snakeColorSchema.optional(),
    pattern: snakePatternSchema.optional(),
    bodyLength: snakeBodyLengthSchema.optional(),
    girth: snakeGirthSchema.optional(),
    headShape: snakeHeadShapeSchema.optional(),
    scaleTexture: snakeScaleTextureSchema.optional(),
  })
  .strict();
export type SnakeSpec = z.infer<typeof snakeSpecSchema>;

export const SNAKE_FEATURE_VALUES = {
  ...ANIMAL_BASE_FEATURE_VALUES,
  primaryColor: SNAKE_COLORS,
  secondaryColor: SNAKE_COLORS,
  pattern: SNAKE_PATTERNS,
  bodyLength: SNAKE_BODY_LENGTHS,
  girth: SNAKE_GIRTHS,
  headShape: SNAKE_HEAD_SHAPES,
  scaleTexture: SNAKE_SCALE_TEXTURES,
} as const;

/* ───────────────────────────── Breed taxonomy ─────────────────────────────── */

const F = 18;

export const SNAKE_BREEDS: Record<string, BreedDef> = {
  corn: {
    label: 'Corn snake',
    size: 'medium',
    weight: 2,
    overlay: {
      bodyLength: { medium: F, long: F / 2 },
      girth: { slender: F, medium: F / 2 },
      headShape: { rounded: F, narrow: F / 2 },
      scaleTexture: { glossy: F, smooth: F / 2 },
      primaryColor: { orange: F, red: F / 2, tan: F / 2 },
      secondaryColor: { red: F, brown: F / 2 },
      pattern: { blotched: F, banded: F / 2 },
    },
  },
  'ball-python': {
    label: 'Ball python',
    size: 'medium',
    overlay: {
      bodyLength: { medium: F },
      girth: { thick: F, medium: F / 2 },
      headShape: { broad: F, arrow: F / 2 },
      scaleTexture: { smooth: F, matte: F / 2 },
      primaryColor: { brown: F, tan: F / 2, black: F / 2 },
      secondaryColor: { tan: F, cream: F / 2 },
      pattern: { blotched: F, speckled: F / 2 },
    },
  },
  king: {
    label: 'Kingsnake',
    size: 'medium',
    overlay: {
      bodyLength: { medium: F, long: F / 2 },
      girth: { slender: F, medium: F / 2 },
      headShape: { rounded: F },
      scaleTexture: { glossy: F },
      primaryColor: { black: F },
      secondaryColor: { white: F, yellow: F / 2 },
      pattern: { banded: F, striped: F / 2 },
    },
  },
  garter: {
    label: 'Garter snake',
    size: 'small',
    overlay: {
      bodyLength: { medium: F },
      girth: { slender: F },
      headShape: { narrow: F, rounded: F / 2 },
      scaleTexture: { keeled: F, matte: F / 2 },
      primaryColor: { green: F, olive: F / 2, black: F / 2 },
      secondaryColor: { yellow: F },
      pattern: { striped: F },
    },
  },
  boa: {
    label: 'Boa / Python (large)',
    size: 'large',
    overlay: {
      bodyLength: { 'very-long': F, long: F / 2 },
      girth: { thick: F },
      headShape: { broad: F, arrow: F / 2 },
      scaleTexture: { smooth: F, glossy: F / 2 },
      primaryColor: { brown: F, tan: F / 2, grey: F / 2 },
      secondaryColor: { brown: F, cream: F / 2 },
      pattern: { reticulated: F, diamond: F / 2, blotched: F / 2 },
    },
  },
  viper: {
    label: 'Viper / Rattlesnake',
    size: 'medium',
    overlay: {
      bodyLength: { medium: F },
      girth: { thick: F, medium: F / 2 },
      headShape: { arrow: F },
      scaleTexture: { keeled: F, matte: F / 2 },
      primaryColor: { tan: F, grey: F / 2, olive: F / 2 },
      secondaryColor: { brown: F },
      pattern: { diamond: F, blotched: F / 2 },
    },
  },
  mixed: {
    label: 'mixed / other snake',
    weight: 1,
    overlay: {},
  },
};

/* ─────────────────────────────── Prompt data ──────────────────────────────── */

const SNAKE_PHRASES: Record<string, Record<string, string>> = {
  bodyLength: {
    short: 'a short body',
    medium: 'a medium-length body',
    long: 'a long body',
    'very-long': 'a very long body',
  },
  girth: {
    slender: 'a slender girth',
    medium: 'a medium girth',
    thick: 'a thick, heavy-bodied girth',
  },
  headShape: {
    rounded: 'a rounded head',
    arrow: 'an arrow-shaped, triangular head',
    broad: 'a broad head',
    narrow: 'a narrow head',
  },
  scaleTexture: {
    smooth: 'smooth scales',
    keeled: 'keeled, ridged scales',
    glossy: 'glossy scales',
    matte: 'matte scales',
  },
  eyeColor: {
    brown: 'dark eyes',
    amber: 'amber eyes',
    hazel: 'dark eyes',
    green: 'pale eyes',
    blue: 'pale eyes',
    copper: 'copper eyes',
    yellow: 'yellow eyes with a slit pupil',
    'odd-eyes': 'odd-colored eyes',
  },
};

const SNAKE_FEATURE_ORDER = [
  'bodyLength',
  'girth',
  'headShape',
  'eyeColor',
  'scaleTexture',
];

function constrainSnake(spec: Record<string, unknown>, _rng: Rng): void {
  if (spec.pattern === 'solid') delete spec.secondaryColor;
}

export const snakeCatalog: SpeciesCatalog = {
  species: 'snake',
  noun: 'snake',
  babyNoun: 'hatchling',
  coveringNoun: 'scales',
  featureValues: SNAKE_FEATURE_VALUES,
  priors: ANIMAL_BASE_PRIORS,
  breeds: SNAKE_BREEDS,
  phrases: SNAKE_PHRASES,
  featureOrder: SNAKE_FEATURE_ORDER,
  constrain: constrainSnake,
};
