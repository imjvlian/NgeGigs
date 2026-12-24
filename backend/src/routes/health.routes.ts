import { Router } from 'express';

import { env } from '../config/env';
import { getDbStatus } from '../config/database';

const startedAt = Date.now();

export const healthRouter = Router();

healthRouter.get('/', (_req, res) => {
  res.json({
    success: true,
    data: {
      status: 'ok',
      service: '@ngegig/backend',
      environment: env.NODE_ENV,
      database: getDbStatus(),
      uptimeSeconds: Math.floor((Date.now() - startedAt) / 1000),
      timestamp: new Date().toISOString(),
    },
  });
});
