import { createApp } from './app.js';
import { connectDatabase } from './config/database.js';
import { ENV } from './config/env.js';
import { ensureDefaultAdminCredential } from './models/AdminCredential.js';

const startServer = async () => {
  const app = createApp();

  // Connect to MongoDB and ensure separate admin_credentials collection is initialized
  await connectDatabase();
  await ensureDefaultAdminCredential().catch((err) => {
    console.error('Failed to ensure default admin credential:', err);
  });

  app.listen(ENV.PORT, '0.0.0.0', () => {
    console.log(`\n======================================================`);
    console.log(`🚀 Banashankari Enterprises Backend Server Running!`);
    console.log(`📡 URL: http://localhost:${ENV.PORT} (http://127.0.0.1:${ENV.PORT})`);
    console.log(`🩺 Health check: http://localhost:${ENV.PORT}/api/v1/health`);
    console.log(`⚙️ Mode: ${ENV.NODE_ENV}`);
    console.log(`👤 Initial Admin: ${ENV.INITIAL_ADMIN_EMAIL}`);
    console.log(`======================================================\n`);
  });
};

startServer().catch((err) => {
  console.error('Fatal Server Startup Error:', err);
  process.exit(1);
});
