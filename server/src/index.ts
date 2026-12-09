import { connectDatabase } from './config/db.js';
import { env } from './config/env.js';
import { createApp } from './app.js';
import { seedDatabaseIfEmpty } from './scripts/seed.js';

async function bootstrap() {
  await connectDatabase();
  await seedDatabaseIfEmpty();

  const app = createApp();
  app.listen(env.PORT, () => {
    console.log(`IncuX AI CareerForge API running on http://localhost:${env.PORT}`);
  });
}

bootstrap().catch((err) => {
  console.error('Fatal server startup error:', err);
  process.exit(1);
});
