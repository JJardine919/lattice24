import express from 'express';
import salesRoutes from './sales.js';

const router = express.Router();

// Health check
router.get('/health', (req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

// Sales routes
router.use('/sales', salesRoutes);

export default router;
