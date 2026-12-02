import { z } from 'zod';
import {
  ANIMAL_BASE_FEATURE_VALUES,
  ANIMAL_BASE_PHRASES,
  ANIMAL_BASE_PRIORS,
  animalBaseShape,
} from './common.js';
import {
  composeAnimalPromptWith,
  type BreedDef,
  type SpeciesCatalog,
} from './catalog.js';
import type { Rng } from '../casting/rng.js';

/**
 * The OPEN-ENDED animal: any creature the user names themselves (axolotl, red
 * panda, octopus, dragonfly…). Unlike the rich per-species specs (dog, cat, …),
 * `other` has NO fixed anatomy vocabulary and NO breeds — the user supplies the
 * animal's name and a free-text description, and only the shared animal base
 * (size, color, pattern, eye color, build, staging) is offered as structured
 * traits. The caster still fills those from the base priors so every generated
 * individual is coherent, and the prompt leads with the user's own words.
 */

/* ─────────────────────────────── The spec ─────────────────────────────────── */

export const otherAnimalSpecSchema = z
  .object({
    species: z.literal('other').optional(),
    ...animalBaseShape,
    /** What kind of animal this is, in the user's own words (the prompt noun). */
    animalName: z.string().trim().min(1).max(80).optional(),
    /** Free-text description of how the animal looks. */
    description: z.string().trim().max(2000).optional(),
  })
  .strict();
export type OtherAnimalSpec = z.infer<typeof otherAnimalSpecSchema>;

/** The enum features the caster fills (shared animal base only — no anatomy). */
export const OTHER_FEATURE_VALUES = { ...ANIMAL_BASE_FEATURE_VALUES } as const;

/* ───────────────────────────── Catalog plumbing ───────────────────────────── */

/**
 * `other` has no breeds, but the generic caster samples a breed to build its
 * distributions — so a single neutral "generic" breed (no overlay) makes the
 * caster fall straight through to the base priors.
 */
const OTHER_BREEDS: Record<string, BreedDef> = {
  generic: { label: 'animal', overlay: {}, weight: 1 },
};

/** Which base traits to mention in prose (color/pattern come via the composer). */
const OTHER_FEATURE_ORDER = ['size', 'build', 'eyeColor'];

/** Keep the independent base draws coherent. */
function constrainOther(spec: Record<string, unknown>, _rng: Rng): void {
  // A solid pattern has no distinct secondary color.
  if (spec.pattern === 'solid') delete spec.secondaryColor;
}

export const otherCatalog: SpeciesCatalog = {
  species: 'other',
  // Overridden per-call with the user's `animalName`; this is only the fallback.
  noun: 'animal',
  featureValues: OTHER_FEATURE_VALUES,
  priors: ANIMAL_BASE_PRIORS,
  breeds: OTHER_BREEDS,
  phrases: ANIMAL_BASE_PHRASES,
  featureOrder: OTHER_FEATURE_ORDER,
  freeformKeys: ['animalName', 'description'],
  constrain: constrainOther,
};

/**
 * Compose an image prompt for an `other` animal: the noun is the user's
 * `animalName`, and the user's free-text `description` leads the prose (folded in
 * as the notes the generic composer already surfaces), followed by the shared
 * base traits and the animal photorealism directive.
 */
export function composeOtherAnimalPrompt(
  spec: Record<string, unknown>,
  opts: { pose?: string; expression?: string } = {}
): string {
  const name = String(spec.animalName ?? '').trim() || 'animal';
  const desc = String(spec.description ?? '').trim();
  const merged = desc
    ? { ...spec, extraNotes: [desc, spec.extraNotes].filter(Boolean).join(' ') }
    : spec;
  return composeAnimalPromptWith({ ...otherCatalog, noun: name }, merged, opts);
}
