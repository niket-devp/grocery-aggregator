import { Router } from 'express';
import healthRoutes from './health.routes.js';
import authRoutes from './auth.routes.js';
import customerRoutes from './customer.routes.js';
import adminRoutes from './admin.routes.js';
import shopkeeperRoutes from './shopkeeper.routes.js';
import deliveryRoutes from './delivery.routes.js';

const apiRouter = Router();

apiRouter.use('/health', healthRoutes);
apiRouter.use('/auth', authRoutes);
apiRouter.use('/customer', customerRoutes);
apiRouter.use('/admin', adminRoutes);
apiRouter.use('/shopkeeper', shopkeeperRoutes);
apiRouter.use('/delivery', deliveryRoutes);

export default apiRouter;
