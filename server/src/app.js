import express from 'express';
import cors from 'cors';
import healthRoutes from './routes/healthRoutes.js';
import customerRoutes from './routes/customerRoutes.js';
import adminRoutes from './routes/adminRoutes.js';
import shopkeeperRoutes from './routes/shopkeeperRoutes.js';
import deliveryRoutes from './routes/deliveryRoutes.js';
import { errorHandler, notFoundHandler } from './middleware/errorHandler.js';

export function createApp() {
  const app = express();

  const allowedOrigin = process.env.CLIENT_ORIGIN || 'http://localhost:5173';
  app.use(cors({ origin: allowedOrigin, credentials: true }));
  app.use(express.json());

  app.use('/api/health', healthRoutes);
  app.use('/api/customer', customerRoutes);
  app.use('/api/admin', adminRoutes);
  app.use('/api/shopkeeper', shopkeeperRoutes);
  app.use('/api/delivery', deliveryRoutes);

  app.use(notFoundHandler);
  app.use(errorHandler);

  return app;
}

export default createApp;
