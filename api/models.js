import { sendJson, requireApiKey } from './_utils.js';

export default async function handler(_request, response) {
  response.setHeader('Cache-Control', 'no-store');
  const apiKey = requireApiKey(response);
  if (!apiKey) return;

  try {
    const upstream = await fetch('https://api.groq.com/openai/v1/models', {
      headers: { Authorization: `Bearer ${apiKey}` },
      signal: AbortSignal.timeout(10000),
    });
    const payload = await upstream.json().catch(() => ({}));
    if (!upstream.ok) {
      return sendJson(response, upstream.status === 401 ? 502 : upstream.status, {
        error: upstream.status === 401
          ? 'Groq rejected the server API key. Check GROQ_API_KEY in your deployment settings.'
          : 'Could not load models from Groq.',
      });
    }

    const models = (payload.data || [])
      .filter((model) => model && typeof model.id === 'string')
      .map((model) => ({ id: model.id }))
      .sort((a, b) => a.id.localeCompare(b.id));

    return sendJson(response, 200, { data: models });
  } catch {
    return sendJson(response, 502, { error: 'Groq is temporarily unavailable. Please try again.' });
  }
}
