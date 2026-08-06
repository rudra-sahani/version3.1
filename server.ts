import express from 'express';
import cors from 'cors';
import rateLimit from 'express-rate-limit';
import path from 'path';
import dotenv from 'dotenv';
import { createServer as createViteServer } from 'vite';

import authRouter from './backend/routes/auth.js';
import usersRouter from './backend/routes/users.js';
import reviewsRouter from './backend/routes/reviews.js';
import feedbackRouter from './backend/routes/feedback.js';
import evidenceRouter from './backend/routes/evidence.js';
import claimsRouter from './backend/routes/claims.js';
import biasRouter from './backend/routes/bias.js';
import reportsRouter from './backend/routes/reports.js';
import adminRouter from './backend/routes/admin.js';
import analyticsRouter from './backend/routes/analytics.js';
import organizationRouter from './backend/routes/organization.js';
import departmentsRouter from './backend/routes/departments.js';
import teamsRouter from './backend/routes/teams.js';
import designationsRouter from './backend/routes/designations.js';
import hierarchyRouter from './backend/routes/hierarchy.js';
import workforceImportRouter from './backend/routes/workforce-import.js';
import reviewCyclesRouter from './backend/routes/review-cycles.js';
import settingsRouter from './backend/routes/settings.js';
import { validateEmailConfigOnStartup, checkEmailHealth } from './backend/lib/mailer.js';
import { authMiddleware, AuthenticatedRequest } from './backend/middleware/auth.js';
import { rbacMiddleware } from './backend/middleware/rbac.js';

dotenv.config();

async function startServer() {
  // Validate email service configuration on startup
  validateEmailConfigOnStartup();

  const app = express();
  app.set('trust proxy', 1);
  const PORT = Number(process.env.PORT) || 3000;

  // Explicit CORS configuration with ALLOWED_ORIGINS allow-list
  const rawAllowedOrigins = process.env.ALLOWED_ORIGINS;
  const allowedOriginsList = rawAllowedOrigins
    ? rawAllowedOrigins.split(',').map((o) => o.trim()).filter(Boolean)
    : [];

  const corsOptions: cors.CorsOptions = {
    origin: (origin, callback) => {
      if (!origin) {
        return callback(null, true);
      }

      if (allowedOriginsList.length > 0) {
        if (allowedOriginsList.includes('*') || allowedOriginsList.includes(origin)) {
          return callback(null, true);
        }
        return callback(null, false);
      }

      return callback(null, true);
    },
    credentials: true
  };

  app.use(cors(corsOptions));
  app.use(express.json());

  // Strict rate limiter for sensitive authentication endpoints
  const authStrictLimiter = rateLimit({
    windowMs: 15 * 60 * 1000, // 15 minutes
    max: 5, // Limit each IP to 5 requests per 15-minute window
    standardHeaders: true,
    legacyHeaders: false,
    message: {
      success: false,
      error: {
        code: 'ERR_RATE_LIMIT_EXCEEDED',
        message: 'Too many requests from this IP address. Please try again after 15 minutes.'
      },
      timestamp: new Date().toISOString()
    }
  });

  app.use('/api/v1/auth/signup', authStrictLimiter);
  app.use('/api/v1/auth/resend-verification', authStrictLimiter);
  app.use('/api/v1/auth/forgot-password', authStrictLimiter);

  // Mount API V1 routes
  app.use('/api/v1/auth', authRouter);
  app.use('/api/v1/organization', organizationRouter);
  app.use('/api/v1/departments', departmentsRouter);
  app.use('/api/v1/teams', teamsRouter);
  app.use('/api/v1/designations', designationsRouter);
  app.use('/api/v1/hierarchy', hierarchyRouter);
  app.use('/api/v1/workforce-import', workforceImportRouter);
  app.use('/api/v1/review-cycles', reviewCyclesRouter);
  app.use('/api/v1/settings', settingsRouter);
  app.use('/api/v1/users', usersRouter);
  app.use('/api/v1/reviews', reviewsRouter);
  app.use('/api/v1/feedback', feedbackRouter);
  app.use('/api/v1/evidence', evidenceRouter);
  app.use('/api/v1/claims', claimsRouter);
  app.use('/api/v1/bias', biasRouter);
  app.use('/api/v1/reports', reportsRouter);
  app.use('/api/v1', adminRouter);
  app.use('/api/v1/analytics', analyticsRouter);

  // Healthcheck
  app.get('/api/health', (req, res) => {
    res.json({ status: 'ok', name: 'VeriReview AI API', timestamp: new Date().toISOString() });
  });

  // Email diagnostic route (Admin-Only)
  const handleEmailHealth = async (req: AuthenticatedRequest, res: express.Response) => {
    const orgId = req.user?.organization_id || undefined;
    const health = await checkEmailHealth(orgId);
    const statusCode = health.status === 'healthy' || health.status === 'mock' ? 200 : 503;
    return res.status(statusCode).json({
      success: health.status !== 'unhealthy',
      data: health,
      timestamp: new Date().toISOString()
    });
  };

  app.get('/api/health/email', authMiddleware, rbacMiddleware(['HR_ADMIN', 'OWNER']), handleEmailHealth);
  app.get('/api/v1/health/email', authMiddleware, rbacMiddleware(['HR_ADMIN', 'OWNER']), handleEmailHealth);

  // API 404 Fallback - Ensure missing API calls return JSON errors instead of falling through to HTML
  app.use('/api/*', (req, res) => {
    res.status(404).json({
      error: {
        message: `API endpoint ${req.originalUrl} not found`,
        code: 'NOT_FOUND'
      }
    });
  });

  // Global Server Error Handler
  app.use((err: any, req: express.Request, res: express.Response, _next: express.NextFunction) => {
    console.error('[Unhandled Server Error]:', err);
    if (res.headersSent) {
      return;
    }
    res.status(err.status || 500).json({
      error: {
        message: err.message || 'Internal Server Error',
        code: err.code || 'INTERNAL_ERROR'
      }
    });
  });

  // Vite middleware or production static serving
  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa'
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`VeriReview AI Full-Stack Server running on http://0.0.0.0:${PORT}`);
  });
}

startServer();
