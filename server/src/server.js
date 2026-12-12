import 'dotenv/config';
import app from './app.js';
import { closeDatabase, initializeDatabase } from './config/database.js';

const PORT = Number(process.env.PORT || 5000);

async function start() {
  await initializeDatabase();
  const server = app.listen(PORT, '0.0.0.0', () => {
    console.log(`SalesflowCRM API listening on port ${PORT}`);
  });

  const shutdown = () => {
    server.close(async () => {
      await closeDatabase();
      process.exit(0);
    });
  };
  process.on('SIGTERM', shutdown);
  process.on('SIGINT', shutdown);
}

start().catch((error) => {
  console.error('Could not start the API:', error);
  process.exit(1);
});
