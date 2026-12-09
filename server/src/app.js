import express from 'express';
import helmet from 'helmet';
import cors from 'cors';
import morgan from 'morgan';
import mongoose from 'mongoose';
import { env } from './config/env.js';
import { ApiError } from './utils/ApiError.js';
import { notFoundHandler, errorHandler } from './middleware/errorHandler.js';
import authRoutes from './routes/auth.js';
import searchRoutes from './routes/search.js';
import memberRoutes from './routes/members.js';
import vehicleRoutes from './routes/vehicles.js';
import reportRoutes from './routes/reports.js';
import adminRoutes from './routes/admin.js';

export function createApp() {
  const app = express();

  // Render / Vercel sit behind a proxy; trust exactly one hop for correct req.ip.
  app.set('trust proxy', 1);
  app.disable('x-powered-by');

  app.use(
    helmet({
      crossOriginResourcePolicy: { policy: 'cross-origin' },
      contentSecurityPolicy: false, // API only; the SPA sets its own CSP headers.
    })
  );

  app.use(
    cors({
      origin(origin, callback) {
        // Native apps, curl and same-origin requests send no Origin header.
        if (!origin) return callback(null, true);
        if (env.clientOrigins.includes(origin.replace(/\/$/, ''))) return callback(null, true);
        return callback(new ApiError(403, `Origin ${origin} is not allowed by CORS`));
      },
      methods: ['GET', 'POST', 'PATCH', 'DELETE', 'OPTIONS'],
      allowedHeaders: ['Content-Type', 'Authorization'],
      maxAge: 86400,
    })
  );

  // 3mb accommodates a 2MB CSV paste for the admin import endpoint.
  app.use(express.json({ limit: '3mb' }));
  app.use(morgan(env.isProduction ? 'combined' : 'dev'));

  app.get('/api/health', (_req, res) => {
    res.json({
      status: 'ok',
      uptime: Math.round(process.uptime()),
      database: mongoose.connection.readyState === 1 ? 'connected' : 'disconnected',
      time: new Date().toISOString(),
    });
  });

  app.use('/api/auth', authRoutes);
  app.use('/api/search', searchRoutes);
  app.use('/api/members', memberRoutes);
  app.use('/api/vehicles', vehicleRoutes);
  app.use('/api/reports', reportRoutes);
  app.use('/api/admin', adminRoutes);

  app.use(notFoundHandler);
  app.use(errorHandler);

  return app;
}
