/**
 * Cerebryx Backend — server.js
 * Express app entry point. All other route and service files plug into this.
 */

require('dotenv').config();

const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const rateLimit = require('express-rate-limit');
const pinoHttp = require('pino-http');
const logger = require('./utils/logger');
const { testConnection } = require('./config/db');
const notifyService = require('./services/notify.service');

// Middleware
const errorHandler = require('./middleware/errorHandler');
const notFound = require('./middleware/notFound');

// Routes
const healthRoutes = require('./routes/health.routes');

// ─── App Setup ──────────────────────────────────────────────
const app = express();
const PORT = process.env.PORT || 3000;

// ─── Global Middleware ──────────────────────────────────────
app.use(helmet());
app.use(cors({ origin: false }));
app.use(express.json({ limit: '10mb' })); // Increased limit to 10mb for text uploads
app.use(
  pinoHttp({
    logger,
    customProps: (req) => ({
      userId: req.user?.userId,
    }),
    // Don't log health checks to avoid noise
    autoLogging: {
      ignore: (req) => req.url === '/health',
    },
  })
);

// ─── Routes ─────────────────────────────────────────────────
app.use('/health', healthRoutes);

// Future route mounts (uncomment as you build each day):
app.use('/auth', require('./routes/auth.routes'));         // Day 3
app.use('/', require('./routes/chat.routes'));                 // Day 5
app.use('/upload', require('./routes/upload.routes'));     // Day 10
// app.use('/search', require('./routes/search.routes'));     // Day 7
app.use('/memories', require('./routes/memory.routes'));   // Day 10
app.use('/account', require('./routes/account.routes'));   // Day 12
app.use('/notify', require('./routes/notify.routes'));     // Day 13

// ─── Error Handling (must be after all routes) ──────────────
app.use(notFound);
app.use(errorHandler);

// ─── Start Server ───────────────────────────────────────────
async function start() {
  // Test database connection on startup
  await testConnection();

  // Start weekly memory surfacing cron scheduler
  notifyService.startCronJob();

  app.listen(PORT, () => {
    logger.info(`Cerebryx backend running on port ${PORT}`);
    logger.info(`Environment: ${process.env.NODE_ENV || 'development'}`);
  });
}

start().catch((err) => {
  logger.fatal({ err: err.message }, 'Failed to start server');
  process.exit(1);
});

module.exports = app;
