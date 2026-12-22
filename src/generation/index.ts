import { z } from 'zod';
import { lookalikeLevelSchema } from './lookalike.js';
export * from './lookalike.js';
import { hairStyleSchema } from '../face/index.js';
import { demographicsSchema } from '../demographics/index.js';
import { visualStyleIdSchema } from '../visual-styles/index.js';
import {
  animalDemographicsSchema,
  characterKindSchema,
  characterSpecSchema,
  type CharacterSpec,
} from '../animal/index.js';

/**
 * Demographics that steer casting: human {@link Demographics} OR animal
 * {@link AnimalDemographics}. The request's `kind` says which to read.
 */
export const characterDemographicsSchema = z.union([
  demographicsSchema,
  animalDemographicsSchema,
]);
export type CharacterDemographics = z.infer<typeof characterDemographicsSchema>;

/**
 * Generation: compose a prompt from a FaceSpec and render N images through
 * `shapeshyft_api`. A request may name a saved character (`characterId`) or
 * carry an inline `spec` (for unsaved tweaking) — exactly one of the two.
 */

/** Framing of the shot the image should depict. */
export const SHOTS = [
  'headshot',
  'bust',
  'three-quarter',
  'full-length',
] as const;
export const shotSchema = z.enum(SHOTS);
export type Shot = z.infer<typeof shotSchema>;

/** Expression to render (independent of the FaceSpec, which is identity). */
export const EXPRESSIONS = [
  'neutral',
  'slight-smile',
  'smile',
  'serious',
  'surprised',
  'thoughtful',
] as const;
export const expressionSchema = z.enum(EXPRESSIONS);
export type Expression = z.infer<typeof expressionSchema>;

/** Output aspect/size presets (the backend maps these to shapeshyft params). */
export const IMAGE_SIZES = ['square', 'portrait', 'landscape'] as const;
export const imageSizeSchema = z.enum(IMAGE_SIZES);
export type ImageSize = z.infer<typeof imageSizeSchema>;

export const generationParamsSchema = z.object({
  count: z.coerce.number().int().min(1).max(10).default(1),
  size: imageSizeSchema.default('portrait'),
  shot: shotSchema.default('headshot'),
  expression: expressionSchema.default('neutral'),
  artStyle: visualStyleIdSchema.default('naturalistic'),
  /** The primary reference is a render of the approved interactive head. */
  headModel: z.literal(true).optional(),
  /** Preserve the hairstyle visible in the uploaded photo. */
  preservePhotoHairstyle: z.literal(true).optional(),
  /** A catalog hairstyle was chosen explicitly and overrides photo or prompt styling. */
  requestedHairstyle: hairStyleSchema.optional(),
  /** Resemblance strength when generating with a portrait reference. */
  lookalikeLevel: lookalikeLevelSchema.optional(),
  /** Optional deterministic seed; omitted = random each time. */
  seed: z.number().int().min(0).optional(),
  /** Free-text styling appended to the composed prompt (e.g. lighting). */
  styleNote: z.string().trim().max(600).optional(),
  /**
   * "Look" level as a fraction, 0..1: the share of eligible unset traits drawn
   * from good-looking odds; the rest use population odds. All hair traits use
   * population odds at every Look level.
   * The UI exposes it as a
   * 1–10 "Look" scale (plus "Any" = 0). Default 0.7 (Look 7).
   */
  conformity: z.coerce.number().min(0).max(1).default(0.7),
});
export type GenerationParams = z.infer<typeof generationParamsSchema>;

/** A data-URL reference image to condition on (same shape screenwriter uses). */
export const referenceImageSchema = z
  .string()
  .startsWith('data:image/')
  .max(15_000_000);

export const generateRequestSchema = z
  .object({
    /**
     * The owning character. With no `spec`, its saved spec is rendered. WITH a
     * `spec` (the editor's live draft), the draft is rendered but the generation
     * is still ASSOCIATED with this character — so its images show up in the
     * character's gallery and link back to it.
     */
    characterId: z.string().optional(),
    /** What kind of character to generate (`human` by default, or a species). */
    kind: characterKindSchema.default('human'),
    /** Partial spec (human or animal): any trait left unset is CAST before render. */
    spec: characterSpecSchema.optional(),
    /** Demographics that steer the casting of unset traits (human or animal). */
    demographics: characterDemographicsSchema.optional(),
    /**
     * The user's free-text prompt (the simplified /new flow). Appended verbatim to
     * the composed image prompt so the image model has the user's own wording to
     * work with, on top of the specified + cast traits.
     */
    description: z.string().trim().max(4000).optional(),
    imageNote: z.string().trim().max(400).optional(),
    params: generationParamsSchema.default({
      count: 1,
      size: 'portrait',
      shot: 'headshot',
      expression: 'neutral',
      artStyle: 'naturalistic',
      conformity: 0.7,
    }),
    referenceImage: referenceImageSchema.optional(),
    /**
     * Extra reference images (data URLs) beyond the primary `referenceImage` — e.g.
     * clothing/outfit photos to dress a full-body character sheet. The provider
     * receives them all as reference media (the ShapeShyft engine auto-detects
     * data-URL fields, arrays included); the prompt says how to use them.
     */
    referenceImages: z.array(referenceImageSchema).max(6).optional(),
    /** The selected catalog tile, used only as guidance for hair. */
    hairstyleReference: referenceImageSchema.max(750_000).optional(),
    /** Client-supplied key so a retried request never double-charges. */
    idempotencyKey: z.string().trim().min(8).max(200).optional(),
  })
  .refine(
    (request) =>
      !request.params.headModel ||
      (request.kind === 'human' && !!request.referenceImage),
    {
      path: ['referenceImage'],
      message: '3D-first generation requires a human head render',
    }
  )
  .refine(
    (request) =>
      !request.params.lookalikeLevel ||
      (request.params.headModel
        ? !!request.referenceImages?.length
        : !!request.referenceImage),
    {
      path: ['referenceImage'],
      message: 'A reference photo is required for look-alike generation',
    }
  )
  .refine(
    (request) =>
      !request.params.preservePhotoHairstyle ||
      (request.kind === 'human' &&
        (request.params.headModel
          ? !!request.referenceImages?.length
          : !!request.referenceImage)),
    {
      path: ['referenceImage'],
      message: 'A reference photo is required to keep its hairstyle',
    }
  )
  .refine(
    ({ kind, params }) =>
      !params.requestedHairstyle ||
      (kind === 'human' && !params.preservePhotoHairstyle),
    {
      path: ['params', 'requestedHairstyle'],
      message:
        'Choose either a catalog hairstyle or the hairstyle from the photo',
    }
  );
export type GenerateRequest = z.infer<typeof generateRequestSchema>;
/** The request shape a CLIENT sends (params optional; the server defaults them). */
export type GenerateRequestInput = z.input<typeof generateRequestSchema>;

/** Compose-only request: same inputs, but returns the prompt and charges nothing. */
export const composeRequestSchema = z
  .object({
    characterId: z.string().optional(),
    kind: characterKindSchema.default('human'),
    spec: characterSpecSchema.optional(),
    params: generationParamsSchema.partial().optional(),
  })
  .refine((v) => Boolean(v.characterId) !== Boolean(v.spec), {
    message: 'Provide exactly one of characterId or spec',
    path: ['spec'],
  });
export type ComposeRequest = z.infer<typeof composeRequestSchema>;
export type ComposeRequestInput = z.input<typeof composeRequestSchema>;

export interface ComposeResponse {
  /** The natural-language prompt the spec + params compose to. */
  prompt: string;
}

/**
 * Describe-to-spec: the user writes a free-text description of a face ("a weathered
 * fisherman in his 60s, deep-set grey eyes, broad nose…") and the API's LLM maps it
 * onto the structured FaceSpec vocabulary. The returned spec is a partial — only the
 * traits the description implies are set; the rest stay unset (cast at generation).
 */
export const describeRequestSchema = z.object({
  /** Free-text description of the character's appearance. */
  description: z.string().trim().min(1).max(4000),
  /** What kind of character the description is of (`human` by default). */
  kind: characterKindSchema.default('human'),
  /** Optional demographics to disambiguate traits the text leaves open. */
  demographics: characterDemographicsSchema.optional(),
});
export type DescribeRequest = z.infer<typeof describeRequestSchema>;

export interface DescribeResponse {
  /** The (partial) spec (human or animal) inferred from the description. */
  spec: CharacterSpec;
}

/**
 * Analyze-to-spec: the user uploads a headshot and a vision LLM reads the face
 * into the structured FaceSpec vocabulary (the inverse of generation). Like
 * describe, the returned spec is a partial — only the traits the photo shows.
 */
export const analyzeRequestSchema = z.object({
  /** The headshot to analyze, as a `data:image/...;base64,...` URL. */
  image: referenceImageSchema,
  /** What kind of character the photo is of (`human` by default). */
  kind: characterKindSchema.default('human'),
  /** Optional demographics to disambiguate traits the photo leaves ambiguous. */
  demographics: characterDemographicsSchema.optional(),
});
export type AnalyzeRequest = z.infer<typeof analyzeRequestSchema>;

/** Same shape as describe: the (partial) FaceSpec read from the image. */
export type AnalyzeResponse = DescribeResponse;

export const GENERATION_STATUSES = [
  'pending',
  'running',
  'succeeded',
  'failed',
] as const;
export type GenerationStatus = (typeof GENERATION_STATUSES)[number];

export interface GeneratedImage {
  id: string;
  mimeType: string;
  /** Resolvable URL for the stored image bytes. */
  url: string;
  /** The character kind this image depicts ('human' | species); 'human' if absent. */
  kind?: z.infer<typeof characterKindSchema>;
  width: number | null;
  height: number | null;
  /**
   * The fully-cast spec (human or animal) that produced THIS image. Generation
   * is ephemeral, so this is how a caller can inspect — or save as a character —
   * a result they liked. Absent on older rows generated before per-image specs
   * were recorded.
   */
  spec?: CharacterSpec;
  /** The prose prompt this specific image was rendered from. */
  prompt?: string;
  /**
   * The generation params (art style, size, shot, expression, Look level, style
   * note, seed) that produced THIS image, so a caller can faithfully re-render
   * it — e.g. a variation — with the SAME settings instead of resetting to
   * defaults. Populated by the single-image meta endpoint; may be absent on
   * list rows and on older generations.
   */
  params?: GenerationParams;
  /**
   * For a sheet generation, this image's view/direction label (e.g. `front`,
   * `back-left`). Absent on single-image (`face`) generations.
   */
  role?: string;
  /**
   * The character this headshot belongs to, if any (a character owns many
   * headshots, 1:M). `null`/absent = a loose candidate not yet named into a
   * character.
   */
  characterId?: string | null;
  /** Editable note for this character-image association. */
  note?: string | null;
  /**
   * The framing this image was rendered at (`headshot` | `bust` |
   * `three-quarter` | `full-length`); lets a character separate its headshots
   * from full-body shots.
   */
  shot?: string | null;
}

/** A completed (or failed) generation record, persisted for history. */
export interface Generation {
  id: string;
  characterId: string | null;
  /** The character kind this generation produces ('human' | species). */
  characterKind?: z.infer<typeof characterKindSchema>;
  prompt: string;
  params: GenerationParams;
  status: GenerationStatus;
  images: GeneratedImage[];
  creditsSpent: number;
  /** Set only when status is 'failed'. */
  error: string | null;
  createdAt: string;
  /** What kind of generation this is: the single-image `face` flow, or a sheet stage. */
  kind?: string;
  /** For a sheet stage, the prior image id it was conditioned on. */
  sourceImageId?: string | null;
}
