import { createApp } from './app.js';
import { connectDatabase } from './config/database.js';
import { ensureDefaultAdminCredential } from './models/AdminCredential.js';
import { ENV } from './config/env.js';

const startServer = async () => {
  const app = createApp();

  // Connect to MongoDB and ensure default admin credential exists
  const connected = await connectDatabase();
  if (connected) {
    await ensureDefaultAdminCredential();
  }

  app.listen(ENV.PORT, '0.0.0.0', () => {
    console.log(`\n======================================================`);
    console.log(`🚀 Banashankari Enterprises Backend Server Running!`);
    console.log(`📡 URL: http://localhost:${ENV.PORT} (http://127.0.0.1:${ENV.PORT})`);
    console.log(`🩺 Health check: http://localhost:${ENV.PORT}/api/v1/health`);
    console.log(`⚙️ Mode: ${ENV.NODE_ENV}`);
    console.log(`👤 Initial Admin ID: ${ENV.INITIAL_ADMIN_ID}`);
    console.log(`======================================================\n`);
  });
};

startServer().catch((err) => {
  console.error('Fatal Server Startup Error:', err);
  process.exit(1);
});
