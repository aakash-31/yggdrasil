import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import { rateLimit } from 'express-rate-limit';
import mongoose from 'mongoose';
import connectDB from './config/db.js';
import articleRoutes from './routes/articles.js';
import categoryRoutes from './routes/categories.js';
import authRoutes from './routes/auth.js';
import ingestRoutes from './routes/ingest.js';
import { ingestNewsArticles } from './services/newsIngestor.js';
import { ingestReferenceArticles } from './services/referenceIngestor.js';

const app = express();
const isProd = process.env.NODE_ENV === 'production';

// Trust first proxy when deployed behind Render/Railway/Fly/Nginx
if (isProd) {
  app.set('trust proxy', 1);
}

// Security headers
app.use(helmet());

// CORS allowlist via CORS_ORIGIN (comma-separated)
const allowedOrigins = (process.env.CORS_ORIGIN || '')
  .split(',')
  .map((o) => o.trim())
  .filter(Boolean);

app.use(cors({
  origin(origin, callback) {
    // Allow non-browser clients (curl, health checks, cron)
    if (!origin) return callback(null, true);
    if (allowedOrigins.includes(origin)) return callback(null, true);
    if (!isProd && allowedOrigins.length === 0) return callback(null, true);
    return callback(new Error('Not allowed by CORS'));
  },
}));

// Body parsing with size cap
app.use(express.json({ limit: '1mb' }));

// Rate limiting for API routes
const apiLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 300,
  standardHeaders: true,
  legacyHeaders: false,
});
const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 30,
  standardHeaders: true,
  legacyHeaders: false,
  message: { message: 'Too many authentication attempts, please try again later.' },
});
const ingestTriggerLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 10,
  standardHeaders: true,
  legacyHeaders: false,
  message: { message: 'Too many ingestion triggers, please try again later.' },
});
app.use('/api', apiLimiter);

// Health check
app.get('/api/health', (req, res) => {
  const dbReady = mongoose.connection.readyState === 1;
  res.status(dbReady ? 200 : 503).json({
    status: dbReady ? 'ok' : 'degraded',
    database: dbReady ? 'connected' : 'disconnected',
  });
});

// Routes
app.use('/api/auth', authLimiter, authRoutes);
app.use('/api/ingest/trigger', ingestTriggerLimiter);
app.use('/api/ingest', ingestRoutes);
app.use('/api/articles', articleRoutes);
app.use('/api/categories', categoryRoutes);

// Base route
app.get('/', (req, res) => {
  res.json({ message: 'Yggdrasil API is running...' });
});

// 404 handler
app.use((req, res) => {
  res.status(404).json({ message: 'Route not found' });
});

// Error handling middleware
app.use((err, req, res, next) => {
  const statusCode = err.statusCode || (err.message === 'Not allowed by CORS' ? 403 : (res.statusCode === 200 ? 500 : res.statusCode));
  if (statusCode >= 500) {
    console.error('Unhandled error:', err);
  }
  res.status(statusCode).json({
    message: isProd && statusCode >= 500 ? 'Internal server error' : err.message,
    ...(isProd ? {} : { stack: err.stack }),
  });
});

const PORT = Number.parseInt(process.env.PORT, 10) || 5001;

const startServer = async () => {
  try {
    if (isProd && !process.env.JWT_SECRET?.trim()) {
      throw new Error('JWT_SECRET environment variable is required in production');
    }

    await connectDB();

    const server = app.listen(PORT, () => {
      console.log(`Server running in ${process.env.NODE_ENV || 'development'} mode on port ${PORT}`);
    });

    // Optional built-in news scheduler (enabled by default unless set to "false")
    let ingestIntervalId = null;
    const autoIngestEnabled = (process.env.AUTO_INGEST_ENABLED || 'true').toLowerCase() !== 'false';
    const parsedHours = Number.parseFloat(process.env.AUTO_INGEST_INTERVAL_HOURS);
    const intervalHours = Number.isFinite(parsedHours) && parsedHours >= 0.25 ? parsedHours : 6;

    if (autoIngestEnabled) {
      const intervalMs = Math.round(intervalHours * 60 * 60 * 1000);
      console.log(`Auto news ingestion enabled: running on startup and every ${intervalHours}h.`);
      // Run asynchronously after listen so health checks aren't blocked
      setImmediate(() => {
        ingestReferenceArticles({ onlyIfEmpty: true }).catch((err) => {
          console.error('Startup reference seed error:', err.message);
        });
        ingestNewsArticles().catch((err) => {
          console.error('Startup news ingestion error:', err.message);
        });
      });
      ingestIntervalId = setInterval(() => {
        ingestNewsArticles().catch((err) => {
          console.error('Scheduled news ingestion error:', err.message);
        });
      }, intervalMs);
      ingestIntervalId.unref();
    }

    const shutdown = (signal) => {
      console.log(`${signal} received. Shutting down gracefully...`);
      if (ingestIntervalId) {
        clearInterval(ingestIntervalId);
      }
      server.close(async () => {
        try {
          await mongoose.connection.close();
          console.log('MongoDB connection closed.');
          process.exit(0);
        } catch (closeErr) {
          console.error('Error closing MongoDB connection:', closeErr.message);
          process.exit(1);
        }
      });
    };

    process.on('SIGTERM', () => shutdown('SIGTERM'));
    process.on('SIGINT', () => shutdown('SIGINT'));
  } catch (error) {
    console.error(`Failed to start server: ${error.message}`);
    process.exit(1);
  }
};

startServer();
