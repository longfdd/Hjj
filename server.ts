import 'dotenv/config';
import express from 'express';
import type { Request, Response } from 'express';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { GoogleGenAI } from '@google/genai';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const IMAGE_MODEL = 'gemini-3-pro-image-preview';

const VALID_IMAGE_SIZES = new Set(['1K', '2K', '4K']);
const VALID_ASPECT_RATIOS = new Set(['1:1', '3:4', '4:3', '9:16', '16:9']);

function getGeminiClient(): GoogleGenAI | null {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
    return null;
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

function classifyGeminiError(err: unknown): { status: number; message: string } {
  const raw = err instanceof Error ? err.message : String(err);
  const lower = raw.toLowerCase();

  if (
    lower.includes('permission_denied') ||
    lower.includes('api_key_invalid') ||
    lower.includes('api key not valid') ||
    lower.includes('403') ||
    lower.includes('401')
  ) {
    return {
      status: 403,
      message:
        'Your Gemini API key was rejected or lacks permission for gemini-3-pro-image-preview. Please check or select a billing-enabled API key in Settings > Secrets.',
    };
  }

  if (lower.includes('resource_exhausted') || lower.includes('429') || lower.includes('quota')) {
    return {
      status: 429,
      message:
        'Quota limit reached for gemini-3-pro-image-preview. High-resolution image generation requires a billing-enabled API key, which you can select in Settings > Secrets.',
    };
  }

  if (lower.includes('not_found') || lower.includes('404')) {
    return {
      status: 404,
      message: `The requested image model (${IMAGE_MODEL}) was not found for this API key. Please verify model access in Settings > Secrets.`,
    };
  }

  if (lower.includes('safety') || lower.includes('blocked')) {
    return {
      status: 400,
      message: 'The prompt was blocked by image safety filters. Try describing a scenic tabletop texture or gemstone motif.',
    };
  }

  return {
    status: 502,
    message: raw || 'Image generation failed unexpectedly. Please try again.',
  };
}

async function startServer(): Promise<void> {
  const app = express();
  app.use(express.json({ limit: '4mb' }));

  app.get('/api/health', (_req: Request, res: Response) => {
    res.json({ ok: true, imageModel: IMAGE_MODEL });
  });

  app.post('/api/images/generate', async (req: Request, res: Response) => {
    const body = req.body as {
      prompt?: unknown;
      imageSize?: unknown;
      aspectRatio?: unknown;
      target?: unknown;
    };

    const prompt = typeof body.prompt === 'string' ? body.prompt.trim() : '';
    const imageSize =
      typeof body.imageSize === 'string' && VALID_IMAGE_SIZES.has(body.imageSize)
        ? (body.imageSize as '1K' | '2K' | '4K')
        : '1K';
    const aspectRatio =
      typeof body.aspectRatio === 'string' && VALID_ASPECT_RATIOS.has(body.aspectRatio)
        ? body.aspectRatio
        : '16:9';
    const target = body.target === 'emblem' ? 'emblem' : body.target === 'print' ? 'print' : 'backdrop';

    if (!prompt || prompt.length < 3) {
      res.status(400).json({ error: 'Please enter a descriptive prompt (at least 3 characters).' });
      return;
    }

    if (prompt.length > 800) {
      res.status(400).json({ error: 'Prompt must be 800 characters or fewer.' });
      return;
    }

    const ai = getGeminiClient();
    if (!ai) {
      res.status(503).json({
        error:
          'No Gemini API key is configured. Please attach a billing-enabled API key in Settings > Secrets to generate 1K, 2K, or 4K artwork.',
      });
      return;
    }

    const framingHint =
      target === 'backdrop'
        ? 'Clean top-down tabletop game surface, rich tactile materials, calm low-clutter dark central area so colorful gemstones stand out clearly, no text or watermarks.'
        : target === 'emblem'
          ? 'Centered symmetrical luxury jeweler medallion emblem on a deep dark slate background, crisp geometric facets, metallic gold rim, no text.'
          : 'Editorial museum-grade gemstone and lapidary artwork, dramatic studio lighting, refined craft aesthetic, no text.';

    const composedPrompt = `${prompt}. ${framingHint}`;

    let lastError: unknown = null;
    for (let attempt = 0; attempt < 2; attempt++) {
      try {
        const response = await ai.models.generateContent({
          model: IMAGE_MODEL,
          contents: {
            parts: [{ text: composedPrompt }],
          },
          config: {
            imageConfig: {
              aspectRatio,
              imageSize,
            },
          },
        });

        let imageUrl: string | null = null;
        let note = '';

        for (const part of response.candidates?.[0]?.content?.parts ?? []) {
          if (part.inlineData?.data) {
            const mime = part.inlineData.mimeType ?? 'image/png';
            imageUrl = `data:${mime};base64,${part.inlineData.data}`;
          } else if (part.text) {
            note += part.text;
          }
        }

        if (!imageUrl) {
          res.status(502).json({
            error: note.trim() || 'The model did not return an image for this prompt. Try refining your description.',
          });
          return;
        }

        res.json({
          imageUrl,
          imageSize,
          aspectRatio,
          model: IMAGE_MODEL,
          note: note.trim() || undefined,
        });
        return;
      } catch (err) {
        lastError = err;
        const msg = err instanceof Error ? err.message.toLowerCase() : '';
        const isTransient = msg.includes('503') || msg.includes('unavailable') || msg.includes('fetch failed');
        if (!isTransient || attempt === 1) {
          break;
        }
        await new Promise((resolve) => setTimeout(resolve, 600));
      }
    }

    const mapped = classifyGeminiError(lastError);
    res.status(mapped.status).json({ error: mapped.message });
  });

  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req: Request, res: Response) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Relic Cascade server running on http://localhost:${PORT}`);
  });
}

startServer().catch((error) => {
  console.error('Failed to start server:', error);
  process.exit(1);
});
