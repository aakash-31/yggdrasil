import express from 'express';
import Category from '../models/Category.js';
import Article from '../models/Article.js';

const router = express.Router();

// @desc    Get all branches (categories) with article counts
// @route   GET /api/categories
// @access  Public
router.get('/', async (req, res) => {
  try {
    const [categories, counts] = await Promise.all([
      Category.find().lean(),
      Article.aggregate([
        { $group: { _id: '$category', count: { $sum: 1 } } },
      ]),
    ]);

    const countMap = new Map(counts.map((c) => [String(c._id), c.count]));
    const result = categories.map((cat) => ({
      ...cat,
      articleCount: countMap.get(String(cat._id)) || 0,
    }));

    res.json(result);
  } catch (error) {
    console.error('Categories fetch error:', error.message);
    res.status(500).json({ message: 'Internal server error' });
  }
});

export default router;
