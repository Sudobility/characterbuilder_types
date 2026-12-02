/**
 * The generic per-species casting + prompt machinery. Each species (dog, cat, …)
 * contributes a {@link SpeciesCatalog} describing its feature vocabulary, breed
 * taxonomy, base priors, and prompt phrasing; these pure functions then CAST a
 * complete spec and COMPOSE a prompt for ANY species from its catalog.
 *
 * This is the animal analog of the human `casting/` + `prompt/` modules, but
 * breed-driven rather than ancestry-driven: a breed overlay replaces the human
 * ancestry taxonomy as the thing that makes a coherent individual.
 */
import {
  hashSeed,
  mulberry32,
  normalize,
  weightedPick,
  type Rng,
  type Weights,
} from '../casting/rng.js';
import { ANIMAL_STYLE_KEYS, type AnimalSize } from './common.js';
import type { AnimalSpecies } from './kinds.js';

/** value -> probability map for one feature. */
export type AnimalTraitDistribution = Record<string, number>;
/** Per-feature distributions, keyed by the species' feature keys. */
export type AnimalDistributions = Record<string, AnimalTraitDistribution>;

/** A breed/variety: a label + a per-feature weight overlay that skews the odds. */
export interface BreedDef {
  label: string;
  /** Typical adult size for the breed (seeds `size` when the user leaves it unset). */
  size?: AnimalSize;
  /** value -> factor multipliers per feature key (the breed's phenotype). */
  overlay: Partial<Record<string, Weights>>;
  /** Relative odds of this breed when none is specified (default 1). */
  weight?: number;
}

/** Everything the generic caster + composer need to know about one species. */
export interface SpeciesCatalog {
  species: AnimalSpecies;
  /** The noun for this animal in prose ("dog"); babyNoun is used for `ageStage: baby`. */
  noun: string;
  babyNoun?: string;
  /** What the body covering is called in prose — "coat" (default), "plumage", "scales". */
  coveringNoun?: string;
  /** Enum feature key -> allowed values (includes the shared base keys). */
  featureValues: Record<string, readonly string[]>;
  /** Optional base weight map per feature (favored values); uniform if absent. */
  priors?: Partial<Record<string, Weights>>;
  /** Breed/variety key -> definition. The caster samples one when none is given. */
  breeds: Record<string, BreedDef>;
  /** Per-feature value -> natural-language clause for the preview prompt. */
  phrases: Record<string, Record<string, string>>;
  /** Head-to-tail ordering of feature keys for the prompt. */
  featureOrder: string[];
  /**
   * Feature keys the caster must NOT fill (staging, not identity — pose,
   * expression, accessory). Defaults to {@link ANIMAL_STYLE_KEYS} when omitted.
   */
  styleKeys?: readonly string[];
  /**
   * Extra free-text keys (beyond the base breedNote/distinguishingMark/extraNotes)
   * that {@link sanitizeAnimalSpecWith} should preserve for this species — e.g. the
   * `other` catalog's `animalName` and `description`.
   */
  freeformKeys?: readonly string[];
  /** Species hard constraints applied after the independent draws (mutates spec). */
  constrain?: (spec: Record<string, unknown>, rng: Rng) => void;
}

export interface AnimalCastOptions {
  seed?: number;
  /** Explicit breed key; overrides demographics. */
  breed?: string;
  /** Pre-built distributions (skip breed resolution). */
  distributions?: AnimalDistributions;
}

export interface AnimalCastResult {
  spec: Record<string, unknown>;
  distributions: AnimalDistributions;
  /** The breed key(s) resolved for this cast. */
  breeds: string[];
}

/** Pick a breed key from the catalog weighted by each breed's `weight` (default 1). */
function sampleBreed(catalog: SpeciesCatalog, rng: Rng): string {
  const weights: Weights = {};
  for (const [key, def] of Object.entries(catalog.breeds))
    weights[key] = def.weight ?? 1;
  return weightedPick(weights, rng);
}

/** Build per-feature distributions from the base priors × a breed overlay. */
function buildAnimalDistributions(
  catalog: SpeciesCatalog,
  overlay: Partial<Record<string, Weights>>
): AnimalDistributions {
  const out: AnimalDistributions = {};
  for (const [key, values] of Object.entries(catalog.featureValues)) {
    const prior = catalog.priors?.[key];
    const weights: Record<string, number> = {};
    for (const value of values) weights[value] = prior?.[value] ?? 1;
    const factors = overlay[key];
    if (factors)
      for (const [value, factor] of Object.entries(factors))
        if (value in weights) weights[value]! *= factor;
    out[key] = normalize(weights);
  }
  return out;
}

/** Merge two breed overlays by per-feature random parent choice (mixed breeds). */
function pickParentOverlay(
  a: Partial<Record<string, Weights>>,
  b: Partial<Record<string, Weights>>,
  keys: string[],
  rng: Rng
): Partial<Record<string, Weights>> {
  const out: Partial<Record<string, Weights>> = {};
  for (const key of keys) {
    const from = rng() < 0.5 ? a : b;
    if (from[key]) out[key] = from[key];
  }
  return out;
}

/**
 * Cast a complete spec for one species: keep every set field, draw every unset
 * enum feature from the breed-weighted odds, then apply species constraints.
 */
export function castAnimalSpecWith(
  catalog: SpeciesCatalog,
  partial: Record<string, unknown> = {},
  demo: AnimalDemographics = {},
  opts: AnimalCastOptions = {}
): AnimalCastResult {
  const seed =
    opts.seed ??
    (hashSeed(JSON.stringify({ s: catalog.species, demo, b: opts.breed })) ^
      ((Math.random() * 0xffffffff) | 0)) >>>
      0;
  const rng = mulberry32(seed);

  const spec: Record<string, unknown> = { ...partial };
  const keys = Object.keys(catalog.featureValues);

  // Resolve breed(s): explicit opt → demographics breed/mix → a sampled breed so
  // an unspecified animal is still a coherent individual, not a random mashup.
  let distributions: AnimalDistributions;
  let breeds: string[];
  if (opts.distributions) {
    distributions = opts.distributions;
    breeds = [];
  } else {
    const named = opts.breed ? [opts.breed] : resolveDemoBreeds(demo);
    const valid = named.filter((b) => b in catalog.breeds);
    breeds = valid.length ? valid : [sampleBreed(catalog, rng)];
    const overlay =
      breeds.length > 1
        ? pickParentOverlay(
            catalog.breeds[breeds[0]!]!.overlay,
            catalog.breeds[breeds[1]!]!.overlay,
            keys,
            rng
          )
        : catalog.breeds[breeds[0]!]!.overlay;
    distributions = buildAnimalDistributions(catalog, overlay);
    // Seed size from the (first) breed's typical size when left unset.
    const breedSize = catalog.breeds[breeds[0]!]!.size;
    if (spec.size == null && breedSize != null) spec.size = breedSize;
    if (spec.breedNote == null)
      spec.breedNote = breeds.map((b) => catalog.breeds[b]!.label).join(' × ');
  }

  // Seed demographic-ish fields the user set in demographics but not the spec.
  if (spec.sex == null && demo.sex != null) spec.sex = demo.sex;
  if (spec.ageStage == null && demo.ageStage != null)
    spec.ageStage = demo.ageStage;
  if (spec.size == null && demo.size != null) spec.size = demo.size;

  const styleKeys = new Set(catalog.styleKeys ?? ANIMAL_STYLE_KEYS);
  for (const key of keys) {
    if (styleKeys.has(key)) continue; // staging, not identity — left unset
    if (spec[key] != null) continue;
    const dist = distributions[key];
    spec[key] = dist ? weightedPick(dist, rng) : catalog.featureValues[key]![0];
  }

  catalog.constrain?.(spec, rng);
  spec.species = catalog.species;
  return { spec, distributions, breeds };
}

/** Compose a natural-language image prompt for a species from its catalog. */
export function composeAnimalPromptWith(
  catalog: SpeciesCatalog,
  spec: Record<string, unknown>,
  opts: { pose?: string; expression?: string } = {}
): string {
  const noun =
    spec.ageStage === 'baby' && catalog.babyNoun
      ? catalog.babyNoun
      : catalog.noun;
  const clauses: string[] = [];
  for (const key of catalog.featureOrder) {
    const value = spec[key];
    if (typeof value !== 'string' || value === '') continue;
    const phrase = catalog.phrases[key]?.[value];
    if (phrase) clauses.push(phrase);
  }

  const article = /^[aeiou]/i.test(noun) ? 'an' : 'a';
  const parts: string[] = [`A portrait of ${article} ${noun}.`];
  if (clauses.length) parts.push(`It has ${clauses.join(', ')}.`);

  const color = describeColor(spec, catalog.coveringNoun ?? 'coat');
  if (color) parts.push(color);

  const pose = (opts.pose ?? spec.pose) as string | undefined;
  if (pose && pose !== 'portrait')
    parts.push(`Shown ${pose.replace(/-/g, ' ')}.`);
  const expression = (opts.expression ?? spec.expression) as string | undefined;
  if (expression && expression !== 'neutral')
    parts.push(`A ${expression} expression.`);
  if (spec.accessory && spec.accessory !== 'none')
    parts.push(`Wearing a ${String(spec.accessory).replace(/-/g, ' ')}.`);
  if (spec.distinguishingMark)
    parts.push(`Distinguishing feature: ${spec.distinguishingMark}.`);
  if (spec.extraNotes) parts.push(String(spec.extraNotes));
  parts.push(ANIMAL_PHOTOREAL_DIRECTIVE);
  return parts.join(' ');
}

/**
 * Realism directive appended to every animal image prompt so the result reads
 * as an authentic wildlife / pet photograph rather than an AI render. Mirrors
 * the human `PHOTOREAL_DIRECTIVE` but speaks to fur/feather/scale and animal
 * anatomy instead of skin.
 */
export const ANIMAL_PHOTOREAL_DIRECTIVE =
  'Render as an authentic, unretouched photograph of a real, living animal — a professional pet or wildlife portrait, or a cinematic film still, that is indistinguishable from a genuine photo. ' +
  'Physically real lighting from a believable source, with natural shadow falloff and accurate color; no flat, even, all-over glow. ' +
  'Real coat seen up close: individual hairs, fur, feathers or scales with natural direction, sheen and slight disarray; a moist nose with real specular highlights; detailed eyes with small catchlights from the light source and irises that do not glow. ' +
  'Naturally asymmetric, imperfect features and a candid, unposed moment. ' +
  'Captured on a real lens: focus on the eyes, shallow but natural depth of field, gentle (not exaggerated) background blur, and subtle film grain or sensor noise. ' +
  'Correct, complete animal anatomy — the right number of legs, toes, ears and claws, nothing extra or malformed. ' +
  'Avoid every hallmark of AI imagery: over-smooth or plastic fur, perfect symmetry, over-sharpening, waxy highlights, impossible lighting, and warped backgrounds. No viewer should be able to tell this image was AI-generated.';

/** Free-text / numeric keys kept by {@link sanitizeAnimalSpecWith} (from the base shape). */
const ANIMAL_FREEFORM_KEYS = [
  'breedNote',
  'distinguishingMark',
  'extraNotes',
] as const;

/**
 * Clean an UNTRUSTED spec (e.g. an LLM describe/analyze result) for a species:
 * keep only enum keys whose value is in the species vocabulary, plus the known
 * free-text keys and a numeric `ageYears`. A stray key/value from the model can
 * never produce an invalid spec. Mirrors the human `sanitizeFaceSpec`.
 */
export function sanitizeAnimalSpecWith(
  catalog: SpeciesCatalog,
  raw: unknown
): Record<string, unknown> {
  const input = (raw ?? {}) as Record<string, unknown>;
  const out: Record<string, unknown> = { species: catalog.species };
  for (const [key, values] of Object.entries(catalog.featureValues)) {
    const v = input[key];
    if (typeof v === 'string' && (values as readonly string[]).includes(v))
      out[key] = v;
  }
  for (const key of [
    ...ANIMAL_FREEFORM_KEYS,
    ...(catalog.freeformKeys ?? []),
  ]) {
    const v = input[key];
    if (typeof v === 'string' && v.trim()) out[key] = v.trim().slice(0, 2000);
  }
  if (typeof input.ageYears === 'number' && Number.isFinite(input.ageYears))
    out.ageYears = Math.min(40, Math.max(0, input.ageYears));
  return out;
}

/** The shared color sentence (primary + secondary + pattern) for any species. */
function describeColor(
  spec: Record<string, unknown>,
  coveringNoun = 'coat'
): string {
  const primary = spec.primaryColor as string | undefined;
  if (!primary) return '';
  const pattern = spec.pattern as string | undefined;
  const secondary = spec.secondaryColor as string | undefined;
  let s = `${primary.replace(/-/g, ' ')} coloring`;
  if (secondary && secondary !== primary)
    s += ` with ${secondary.replace(/-/g, ' ')} markings`;
  if (pattern && pattern !== 'solid')
    s += `, in a ${pattern.replace(/-/g, ' ')} pattern`;
  // "scales are", but "coat/plumage/fur is" — crude plural check on the noun.
  const verb = /s$/.test(coveringNoun) ? 'are' : 'is';
  return `Its ${coveringNoun} ${verb} ${s}.`;
}

// Imported lazily to avoid a cycle; the demographics type only.
import type { AnimalDemographics } from './demographics.js';

/** Breed keys named by a demographics object (top-level breed and/or `mix`). */
function resolveDemoBreeds(demo: AnimalDemographics): string[] {
  if (demo.mix && demo.mix.length)
    return demo.mix.map((m) => m.breed).filter((b): b is string => !!b);
  return demo.breed ? [demo.breed] : [];
}
