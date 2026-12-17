import { Router } from 'express';
import { getDBStatus } from '../config/db.js';

const router = Router();

router.get('/', (_req, res) => {
  const db = getDBStatus();
  res.json({
    ok: true,
    service: 'chiropractor-nyc-backend',
    database: db,
    timestamp: new Date().toISOString(),
  });
});

export default router;
