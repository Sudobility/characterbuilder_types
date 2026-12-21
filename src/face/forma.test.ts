import { describe, expect, it } from 'vitest';
import { createCharacterRequestSchema } from '../specs/index.js';
import { generateRequestSchema } from '../generation/index.js';
import { composePrompt } from '../prompt/index.js';
import {
  faceSpecSchema,
  FORMA_CONTROL_KEYS,
  HAIRSTYLE_CATALOG,
} from './index.js';

describe('3D head attributes', () => {
  const spec = {
    hairStyle: 'fulani-braids',
    hairStyleDetails: 'wooden beads',
    head3d: {
      version: '7.8.0',
      values: Object.fromEntries(FORMA_CONTROL_KEYS.map((key) => [key, 0])),
      flags: { hair: false },
      groom: 9,
    },
  };
  const referenceImage = 'data:image/jpeg;base64,AAAA';
  it('round-trips the full control set through character and generation payloads', () => {
    expect(
      createCharacterRequestSchema.parse({ name: 'Test', spec }).spec
    ).toEqual(spec);
    expect(
      generateRequestSchema.parse({
        spec,
        params: { headModel: true },
        referenceImage,
      }).spec
    ).toEqual(spec);
  });
  it('rejects unknown controls and 3D-first requests without a human render', () => {
    const invalidSpec = {
      head3d: { ...spec.head3d, values: { unknownControl: 3 } },
    };
    expect(
      createCharacterRequestSchema.safeParse({
        name: 'Test',
        spec: invalidSpec,
      }).success
    ).toBe(false);
    expect(
      generateRequestSchema.safeParse({ params: { headModel: true } }).success
    ).toBe(false);
    expect(
      generateRequestSchema.safeParse({
        kind: 'cat',
        params: { headModel: true },
        referenceImage,
      }).success
    ).toBe(false);
    expect(
      generateRequestSchema.safeParse({
        params: { headModel: true, lookalikeLevel: 'high' },
        referenceImage,
      }).success
    ).toBe(false);
  });
  it('includes researched hairstyle selections and details in portrait prompts', () => {
    const validated = faceSpecSchema.parse(spec);
    const prompt = composePrompt(validated);
    expect(prompt).toContain('fulani braids');
    expect(prompt).toContain('wooden beads');
    expect(prompt).not.toContain('head3d');
    expect(new Set(HAIRSTYLE_CATALOG.map(({ id }) => id)).size).toBe(
      HAIRSTYLE_CATALOG.length
    );
  });
});
