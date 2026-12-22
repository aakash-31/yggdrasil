import express from 'express';
import { runIngestion } from '../services/ingestor.js';
import IngestionLog from '../models/IngestionLog.js';
import { protect, adminOnly } from '../middleware/auth.js';

const router = express.Router();
let ingestionInProgress = false;

// @desc    Manually trigger ingestion cycle
// @route   POST /api/ingest/trigger
// @access  Private/Admin
router.post('/trigger', protect, adminOnly, async (req, res) => {
  if (ingestionInProgress) {
    return res.status(409).json({
      success: false,
      message: 'An ingestion cycle is already running. Please wait for it to finish.',
    });
  }

  ingestionInProgress = true;
  try {
    const result = await runIngestion();
    if (result.success) {
      res.json(result);
    } else {
      res.status(500).json(result);
    }
  } catch (error) {
    console.error('Manual ingestion error:', error.message);
    res.status(500).json({ success: false, message: 'Ingestion failed unexpectedly' });
  } finally {
    ingestionInProgress = false;
  }
});

// @desc    Get ingestion logs
// @route   GET /api/ingest/logs
// @access  Private/Admin
router.get('/logs', protect, adminOnly, async (req, res) => {
  try {
    const logs = await IngestionLog.find().sort({ timestamp: -1 }).limit(50);
    res.json(logs);
  } catch (error) {
    console.error('Ingestion logs error:', error.message);
    res.status(500).json({ message: 'Internal server error' });
  }
});

export default router;
