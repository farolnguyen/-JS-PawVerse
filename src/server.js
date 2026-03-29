import 'dotenv/config';
import app from './app.js';
import { connectDb } from './config/database.js';
import { config } from './config/env.js';

try {
  await connectDb();
  app.listen(config.port, () => {
    console.log(`PawVerse API listening on http://localhost:${config.port}`);
  });
} catch (e) {
  console.error('Failed to start server', e);
  process.exit(1);
}
