import app from '../src/app.js';
import { initializeDatabase } from '../src/config/database.js';

let databaseInitialization;

export default async function handler(req, res) {
  try {
    // Runs once per warm serverless instance, rather than on every request.
    databaseInitialization ??= initializeDatabase();
    await databaseInitialization;

    return app(req, res);
  } catch (error) {
    // Allow a later request to retry initialization.
    databaseInitialization = undefined;

    console.error('API initialization failed:', error);

    if (res.headersSent) return;

    res.statusCode = 503;
    res.setHeader('Content-Type', 'application/json');
    res.end(JSON.stringify({ message: 'Service temporarily unavailable' }));
  }
}
