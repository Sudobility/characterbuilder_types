import { z } from 'zod';

/**
 * Shared animal vocabulary + the generic per-species casting/prompt machinery.
 *
 * CharacterBuilder models non-human characters (dog, cat, mouse, rat, bird,
 * snake) ALONGSIDE the human {@link FaceSpec}. Each species has its OWN rich,
 * anatomically-correct spec (see `dog.ts`, `cat.ts`, …) — but biology overlaps,
 * so the primitives every species reuses (size, age, coat color/pattern, eye
 * color, pose, expression, accessories) live here, exported once.
 *
 * Mirrors the human conventions exactly:
 *  - every enum is exported BOTH as a `readonly string[]` and a `z.enum`;
 *  - every field on a species spec is OPTIONAL; the API CASTS unset fields from
 *    breed-weighted odds so the spec sent to the image model is COMPLETE — the
 *    same mechanism that defeats the "every AI animal looks the same" collapse;
 *  - enums carry a neutral/"none" member where a feature may not apply.
 */

export const enumOf = <T extends readonly [string, ...string[]]>(values: T) =>
  z.enum(values);

/* ─────────────────────────────── Shared enums ─────────────────────────────── */

/** Rough adult size class, shared by all mammals/birds (snakes override length). */
export const ANIMAL_SIZES = [
  'toy',
  'small',
  'medium',
  'large',
  'giant',
] as const;
export const animalSizeSchema = enumOf(ANIMAL_SIZES);
export type AnimalSize = z.infer<typeof animalSizeSchema>;

/** Life stage (the animal analog of the human age band). */
export const ANIMAL_AGE_STAGES = [
  'baby', // puppy / kitten / pup / chick / hatchling
  'juvenile',
  'young-adult',
  'adult',
  'senior',
] as const;
export const animalAgeStageSchema = enumOf(ANIMAL_AGE_STAGES);
export type AnimalAgeStage = z.infer<typeof animalAgeStageSchema>;

/** Body condition / frame. */
export const ANIMAL_BUILDS = [
  'slight',
  'lean',
  'average',
  'stocky',
  'muscular',
  'heavy',
] as const;
export const animalBuildSchema = enumOf(ANIMAL_BUILDS);
export type AnimalBuild = z.infer<typeof animalBuildSchema>;

export const ANIMAL_SEXES = ['male', 'female'] as const;
export const animalSexSchema = enumOf(ANIMAL_SEXES);
export type AnimalSex = z.infer<typeof animalSexSchema>;

/** Broad coat/fur/feather base color (snakes & birds narrow further per species). */
export const COAT_COLORS = [
  'black',
  'white',
  'cream',
  'fawn',
  'tan',
  'golden',
  'red',
  'brown',
  'chocolate',
  'grey',
  'blue-grey',
  'silver',
  'apricot',
] as const;
export const coatColorSchema = enumOf(COAT_COLORS);
export type CoatColor = z.infer<typeof coatColorSchema>;

/** How the coat/pattern is arranged. */
export const COAT_PATTERNS = [
  'solid',
  'bicolor',
  'tricolor',
  'tabby',
  'brindle',
  'merle',
  'spotted',
  'piebald',
  'pointed',
  'sable',
  'ticked',
  'roan',
] as const;
export const coatPatternSchema = enumOf(COAT_PATTERNS);
export type CoatPattern = z.infer<typeof coatPatternSchema>;

/** Eye color common to mammals. */
export const ANIMAL_EYE_COLORS = [
  'brown',
  'amber',
  'hazel',
  'green',
  'blue',
  'copper',
  'yellow',
  'odd-eyes', // heterochromia
] as const;
export const animalEyeColorSchema = enumOf(ANIMAL_EYE_COLORS);
export type AnimalEyeColor = z.infer<typeof animalEyeColorSchema>;

/** Rendered mood/expression. */
export const ANIMAL_EXPRESSIONS = [
  'neutral',
  'alert',
  'happy',
  'playful',
  'sleepy',
  'curious',
  'fierce',
  'gentle',
] as const;
export const animalExpressionSchema = enumOf(ANIMAL_EXPRESSIONS);
export type AnimalExpression = z.infer<typeof animalExpressionSchema>;

/**
 * Body pose for a full-body shot. Mammal-general; snake (`coiled`) and bird
 * (`perched`) specs override `pose` with their own enum.
 */
export const ANIMAL_POSES = [
  'portrait',
  'sitting',
  'standing',
  'lying-down',
  'walking',
  'running',
  'playful',
] as const;
export const animalPoseSchema = enumOf(ANIMAL_POSES);
export type AnimalPose = z.infer<typeof animalPoseSchema>;

/** Optional worn item. */
export const ANIMAL_ACCESSORIES = [
  'none',
  'collar',
  'bandana',
  'harness',
  'bow',
  'tag',
  'costume',
] as const;
export const animalAccessorySchema = enumOf(ANIMAL_ACCESSORIES);
export type AnimalAccessory = z.infer<typeof animalAccessorySchema>;

/**
 * The shared base fields every species spec includes (via a spread into its own
 * `z.object`). Every animal has these; species files add their own anatomy and a
 * `species` literal discriminator. Kept as a plain shape (not a schema) so each
 * species can spread it into a single `.strict()` object.
 */
export const animalBaseShape = {
  size: animalSizeSchema.optional(),
  ageStage: animalAgeStageSchema.optional(),
  ageYears: z.number().min(0).max(40).optional(),
  sex: animalSexSchema.optional(),
  build: animalBuildSchema.optional(),
  primaryColor: coatColorSchema.optional(),
  secondaryColor: coatColorSchema.optional(),
  pattern: coatPatternSchema.optional(),
  eyeColor: animalEyeColorSchema.optional(),
  expression: animalExpressionSchema.optional(),
  pose: animalPoseSchema.optional(),
  accessory: animalAccessorySchema.optional(),
  /** Free-text breed/variety note (e.g. "merle Australian Shepherd"). */
  breedNote: z.string().trim().max(160).optional(),
  /** Any distinguishing mark (e.g. "white blaze", "notched left ear"). */
  distinguishingMark: z.string().trim().max(200).optional(),
  extraNotes: z.string().trim().max(2000).optional(),
} as const;

/**
 * The base enum feature catalog shared by every species. A species' own
 * `*_FEATURE_VALUES` map spreads this in and adds its species-specific enums.
 * The caster fills every key here that the species spec leaves unset.
 */
export const ANIMAL_BASE_FEATURE_VALUES = {
  size: ANIMAL_SIZES,
  ageStage: ANIMAL_AGE_STAGES,
  sex: ANIMAL_SEXES,
  build: ANIMAL_BUILDS,
  primaryColor: COAT_COLORS,
  secondaryColor: COAT_COLORS,
  pattern: COAT_PATTERNS,
  eyeColor: ANIMAL_EYE_COLORS,
  expression: ANIMAL_EXPRESSIONS,
  pose: ANIMAL_POSES,
  accessory: ANIMAL_ACCESSORIES,
} as const;

/**
 * Feature keys that describe HOW an image is staged, not the animal's identity.
 * The caster leaves them unset (generation params drive them); the completeness
 * gate ignores them too. Every species' catalog reuses this list.
 */
export const ANIMAL_STYLE_KEYS = ['pose', 'expression', 'accessory'] as const;

/**
 * Natural-language clauses for the shared base enums (size, build, eye color).
 * Reused by species that don't override them — notably the open-ended `other`
 * animal, whose prompt is built from the base vocabulary alone.
 */
export const ANIMAL_BASE_PHRASES: Record<string, Record<string, string>> = {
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

/**
 * Shared base priors for the identity traits that have a sensible "common" value
 * (so an unspecified animal doesn't draw an exotic pattern as often as a plain
 * one). Breed overlays multiply on top of these. Species merge this into their
 * own `priors`.
 */
export const ANIMAL_BASE_PRIORS: Record<string, Record<string, number>> = {
  pattern: { solid: 4, bicolor: 2 },
  ageStage: { adult: 4, 'young-adult': 2, senior: 1, juvenile: 1, baby: 1 },
};
