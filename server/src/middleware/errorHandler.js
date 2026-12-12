export function notFound(req, res) {
  res.status(404).json({ error: 'API route not found' });
}

export function errorHandler(error, _req, res, _next) {
  if (error.code === '23505') return res.status(409).json({ error: 'A record with that name already exists.' });
  if (error.code === '23503') return res.status(400).json({ error: 'The selected related record does not exist.' });
  if (error.type === 'entity.parse.failed') return res.status(400).json({ error: 'Request body must be valid JSON.' });
  if (error.type === 'entity.too.large') return res.status(413).json({ error: 'Request body is too large.' });
  if (error.status && error.status < 500) return res.status(error.status).json({ error: error.message });
  console.error(error);
  return res.status(500).json({ error: 'An unexpected server error occurred.' });
}
