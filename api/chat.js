import { sendJson, requireApiKey } from './_utils.js';

const MAX_BODY_BYTES = 20_000;
const MAX_MESSAGES = 20;
const MAX_MESSAGE_CHARS = 4_000;
const MODEL_ID = /^[a-zA-Z0-9._:-]{1,120}$/;

export default async function handler(request, response) {
  response.setHeader('Cache-Control', 'no-store');
  if (request.method !== 'POST') {
    response.setHeader('Allow', 'POST');
    return sendJson(response, 405, { error: 'Use POST for chat requests.' });
  }

  const apiKey = requireApiKey(response);
  if (!apiKey) return;

  let body;
  try {
    const raw = typeof request.body === 'string' ? request.body : JSON.stringify(request.body ?? {});
    if (Buffer.byteLength(raw, 'utf8') > MAX_BODY_BYTES) {
      return sendJson(response, 413, { error: 'That chat request is too large.' });
    }
    body = typeof request.body === 'object' && request.body !== null
      ? request.body
      : JSON.parse(raw);
  } catch {
    return sendJson(response, 400, { error: 'Invalid JSON request.' });
  }

  const { model, messages } = body || {};
  if (typeof model !== 'string' || !MODEL_ID.test(model)) {
    return sendJson(response, 400, { error: 'Choose a valid model from the model list.' });
  }
  if (!Array.isArray(messages) || messages.length < 1 || messages.length > MAX_MESSAGES) {
    return sendJson(response, 400, { error: `Send between 1 and ${MAX_MESSAGES} chat messages.` });
  }

  const safeMessages = [];
  for (const message of messages) {
    if (!message || !['user', 'assistant'].includes(message.role) ||
        typeof message.content !== 'string' || message.content.length > MAX_MESSAGE_CHARS) {
      return sendJson(response, 400, { error: 'A chat message is invalid or too long.' });
    }
    safeMessages.push({ role: message.role, content: message.content });
  }
  if (safeMessages[safeMessages.length - 1].role !== 'user') {
    return sendJson(response, 400, { error: 'The last chat message must be from you.' });
  }

  try {
    const upstream = await fetch('https://api.groq.com/openai/v1/chat/completions', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${apiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ model, messages: safeMessages, temperature: 0.7, max_tokens: 1200 }),
      signal: AbortSignal.timeout(55000),
    });
    const payload = await upstream.json().catch(() => ({}));
    if (!upstream.ok) {
      const status = upstream.status === 401 ? 502 : upstream.status;
      const message = upstream.status === 429
        ? 'Groq rate limit reached. Wait a little and try again.'
        : upstream.status === 401
          ? 'Groq rejected the server API key. Check GROQ_API_KEY in your deployment settings.'
          : (payload.error?.message || 'The AI request could not be completed.');
      return sendJson(response, status, { error: message });
    }
    return sendJson(response, 200, payload);
  } catch {
    return sendJson(response, 502, { error: 'Groq is temporarily unavailable. Please try again.' });
  }
}
