import { z } from 'zod';

export interface ModelDef {
  endpoint: string;
  input: z.ZodType<Record<string, unknown>>;
}

const IMAGE_SIZES = [
  'square_hd',
  'square',
  'portrait_4_3',
  'portrait_16_9',
  'landscape_4_3',
  'landscape_16_9',
] as const;

export const MODELS: Record<string, ModelDef> = {
  /** Background removal for photo items: `{ image_url }` → `{ image: { url } }`. */
  'birefnet-v2': {
    endpoint: 'fal-ai/birefnet/v2',
    input: z
      .object({
        image_url: z.string().url(),
        refine_foreground: z.boolean().optional(),
        output_format: z.enum(['png', 'webp']).optional(),
      })
      .strict(),
  },
  /**
   * Vision LLM used to auto-tag a garment photo: `{ prompt, model, image_urls }` → `{ output: string }`. fal passes `model`
   * to OpenRouter, which retires models (Gemini 2.5 Flash-Lite is reported gone there since 2026-10-20, see #46). When photos
   * suddenly come back untagged, check first that this model still exists.
   */
  'vision-tagger': {
    endpoint: 'openrouter/router/vision',
    input: z
      .object({
        prompt: z.string().min(1).max(4000),
        system_prompt: z.string().max(1000).optional(),
        model: z.enum(['google/gemini-3.1-flash-lite']),
        image_urls: z.array(z.string().url()).min(1).max(1),
        temperature: z.number().min(0).max(1).optional(),
        max_tokens: z.number().int().min(1).max(2000).optional(),
      })
      .strict(),
  },
  /**
   * Image edit (Gemini 2.5 Flash Image) used to render one garment from a photo as a flat-lay product shot:
   * `{ prompt, image_urls }` → `{ images: [{ url }], description }`.
   */
  'nano-banana-edit': {
    endpoint: 'fal-ai/nano-banana/edit',
    input: z
      .object({
        prompt: z.string().min(1).max(2000),
        image_urls: z.array(z.string().url()).min(1).max(4),
        num_images: z.number().int().min(1).max(1).optional(),
        aspect_ratio: z.enum(['auto', '1:1', '3:4', '4:3', '4:5', '5:4', '2:3', '3:2']).optional(),
        output_format: z.enum(['jpeg', 'png', 'webp']).optional(),
      })
      .strict(),
  },
  'flux-schnell': {
    endpoint: 'fal-ai/flux/schnell',
    input: z
      .object({
        prompt: z.string().min(1).max(500),
        image_size: z.enum(IMAGE_SIZES).optional(),
      })
      .strict(),
  },
};

export type ParseModelResult =
  | { ok: true; modelId: string; endpoint: string; input: Record<string, unknown> }
  | { ok: false; code: 'UNKNOWN_MODEL' | 'INVALID_INPUT'; message: string };

export function getModel(model: string): ModelDef | undefined {
  return Object.prototype.hasOwnProperty.call(MODELS, model) ? MODELS[model] : undefined;
}

export function parseModelInput(model: unknown, input: unknown): ParseModelResult {
  const def = typeof model === 'string' ? getModel(model) : undefined;
  if (!def) return { ok: false, code: 'UNKNOWN_MODEL', message: 'Unknown model' };
  const parsed = def.input.safeParse(input);
  if (!parsed.success) {
    const msg = parsed.error.issues.map((i) => `${i.path.join('.') || 'input'}: ${i.message}`).join('; ');
    return { ok: false, code: 'INVALID_INPUT', message: msg };
  }
  return { ok: true, modelId: model as string, endpoint: def.endpoint, input: parsed.data };
}
