import express from 'express';
import cors from 'cors';
import routes from './routes/index.js';
import { errorHandler } from './middleware/errorHandler.js';
import { rateLimit } from './middleware/rateLimit.js';
import { correlationIdMiddleware } from './middleware/correlationId.js';
import { NODE_ENV, CORS_ORIGINS } from './config/env.js';

const app = express();

app.disable('x-powered-by');
app.use(correlationIdMiddleware);
app.use(cors({
  origin(origin, callback) {
    // Non-browser clients usually have no Origin header; authentication remains
    // mandatory for protected routes regardless of CORS.
    if (!origin) return callback(null, true);
    if (NODE_ENV !== 'production' && CORS_ORIGINS.length === 0) {
      return callback(null, true);
    }
    // Allow the canonical frontend and this project's Vercel deployment URLs.
    // Keep the match project/team-specific; never use a wildcard with credentials.
    let isTrustedVercelOrigin = false;
    try {
      const parsedOrigin = new URL(origin);
      isTrustedVercelOrigin =
        parsedOrigin.protocol === 'https:' &&
        parsedOrigin.origin === origin &&
        (
          parsedOrigin.hostname === 'geeta-university-discussion.vercel.app' ||
          /^geeta-university-discussion-[a-z0-9]+-vanshjawla001-5775\\.vercel\\.app$/i.test(parsedOrigin.hostname)
        );
    } catch {
      isTrustedVercelOrigin = false;
    }

    if (CORS_ORIGINS.includes(origin) || isTrustedVercelOrigin) {
      return callback(null, true);
    }

    const error = new Error('Origin is not allowed by CORS.');
    error.statusCode = 403;
    return callback(error);
  },
  credentials: true,
  methods: ['GET', 'HEAD', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Authorization', 'Content-Type', 'X-Request-Id'],
  exposedHeaders: ['X-Request-Id'],
  maxAge: 600,
}));

// Rate-limit before parsing request bodies to reduce parser-abuse impact.
app.use(rateLimit({ windowMs: 60 * 1000, max: 180, actionKey: 'global_api' }));
app.use(express.json({ limit: '1mb', strict: true }));
app.use(express.urlencoded({ extended: false, limit: '64kb', parameterLimit: 100 }));

// Health Check
app.get('/api/health', (req, res) => {
  res.json({
    status: 'ok',
    platform: 'Geeta University Discussion Platform',
    timestamp: new Date().toISOString(),
    requestId: req.id,
  });
});

// API Routes
app.use('/api', routes);

// Global Error Handler
app.use(errorHandler);

export default app;
