import cookieParser from 'cookie-parser';
import cors from 'cors';
import express from 'express';
import helmet from 'helmet';
import { env } from './config/env.js';
import { isWorkerRuntime } from './config/runtimeContext.js';
import { requireCsrfProtection } from './middleware/csrf.js';
import { errorHandler, notFoundHandler } from './middleware/errorHandler.js';
import {
  httpRequestLogger,
  requestIdMiddleware,
} from './middleware/requestLogger.js';
import apiV1Routes from './routes/index.js';

const app = express();

// Trust proxy configuration (environment-controlled, never blindly true)
if (!isWorkerRuntime()) {
  app.set('trust proxy', env.trustProxy);
}

// Request ID & HTTP request logging
app.use(requestIdMiddleware);
app.use(httpRequestLogger);

// Security & request middleware
app.use(helmet());
app.use(
  cors({
    origin(origin, callback) {
      if (!origin || env.corsOrigins.includes(origin)) {
        return callback(null, true);
      }

      const corsError = new Error('Origin not allowed by CORS');
      corsError.statusCode = 403;
      return callback(corsError);
    },
    credentials: true,
  })
);
app.use(express.json({ limit: '1mb' }));
app.use(cookieParser());
app.use(requireCsrfProtection);

// API v1 routes
app.use('/api/v1', apiV1Routes);

// Error handling
app.use(notFoundHandler);
app.use(errorHandler);

export default app;
