import cors from 'cors';
import express from 'express';
import helmet from 'helmet';
import { errorHandler } from './middleware/error-handler.js';
import { healthRouter } from './routes/health.js';
import { roomRouter } from './routes/rooms.js';
import { ApiError } from './utils/api-error.js';

export function createApp() {
     const app = express();
     const corsOrigins = (process.env.CORS_ORIGINS ?? 'http://localhost:5173')
          .split(',')
          .map((origin) => origin.trim())
          .filter(Boolean);

     app.disable('x-powered-by');
     app.use(helmet());
     app.use(cors({ origin: corsOrigins }));
     app.use(express.json({ limit: '1mb' }));
     app.use(healthRouter);
     app.use('/api/v1', roomRouter);
     app.use((_request, _response, next) => {
          next(new ApiError(404, 'Route not found', { code: 'not_found' }));
     });
     app.use(errorHandler);
     return app;
}
