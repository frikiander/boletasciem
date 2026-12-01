// Vercel Serverless Function: /api/generate-comment
// Protege tu GEMINI_API_KEY en el servidor (variables de entorno de Vercel)

interface VercelRequest {
  method?: string;
  body?: { prompt?: string; model?: string };
}

interface VercelResponse {
  status: (code: number) => VercelResponse;
  json: (data: unknown) => void;
}

const ALLOWED_MODELS = new Set(['gemini-2.5-flash', 'gemini-2.5-flash-lite']);

export default async function handler(req: VercelRequest, res: VercelResponse) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    return res.status(503).json({
      error: 'GEMINI_API_KEY no configurada en el servidor.',
    });
  }

  const prompt = req.body?.prompt;
  const requestedModel = req.body?.model || 'gemini-2.5-flash';
  const model = ALLOWED_MODELS.has(requestedModel)
    ? requestedModel
    : 'gemini-2.5-flash';

  if (!prompt || typeof prompt !== 'string') {
    return res.status(400).json({ error: 'Prompt inválido.' });
  }

  try {
    const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent?key=${encodeURIComponent(apiKey)}`;
    const upstream = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        contents: [{ role: 'user', parts: [{ text: prompt }] }],
        generationConfig: {
          temperature: 0.78,
          topP: 0.92,
          maxOutputTokens: 700,
        },
      }),
    });

    if (!upstream.ok) {
      const detail = await upstream.text().catch(() => '');
      return res
        .status(upstream.status)
        .json({ error: 'Error desde Gemini API', detail: detail.slice(0, 200) });
    }

    const data = (await upstream.json()) as {
      candidates?: Array<{ content?: { parts?: Array<{ text?: string }> } }>;
    };

    const text =
      data.candidates?.[0]?.content?.parts
        ?.map((p) => p.text || '')
        .join('')
        .trim() || '';

    if (!text) {
      return res.status(502).json({ error: 'Respuesta vacía de Gemini.' });
    }

    return res.status(200).json({ text });
  } catch (err) {
    return res.status(500).json({
      error: err instanceof Error ? err.message : 'Error interno al llamar a Gemini.',
    });
  }
}
