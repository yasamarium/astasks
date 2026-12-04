export function sendJson(response, status, data) {
  response.status(status).setHeader('Content-Type', 'application/json; charset=utf-8');
  return response.end(JSON.stringify(data));
}

export function requireApiKey(response) {
  const apiKey = process.env.GROQ_API_KEY;
  if (!apiKey) {
    sendJson(response, 503, {
      error: 'AI is not configured yet. Add GROQ_API_KEY to the project environment variables.',
    });
    return null;
  }
  return apiKey;
}
