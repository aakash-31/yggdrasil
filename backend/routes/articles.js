import express from 'express';
import mongoose from 'mongoose';
import Article from '../models/Article.js';
import Category from '../models/Category.js';
import User from '../models/User.js';
import { protect } from '../middleware/auth.js';

const router = express.Router();
const MAX_LIMIT = 100;

function escapeRegex(value) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

// @desc    Search articles by title, summary, or subCategory
// @route   GET /api/articles/search?q=term
// @access  Public
router.get('/search', async (req, res) => {
  const rawQuery = typeof req.query.q === 'string' ? req.query.q.trim() : '';
  if (!rawQuery) {
    return res.status(400).json({ message: 'Search query is required' });
  }
  if (rawQuery.length > 100) {
    return res.status(400).json({ message: 'Search query is too long' });
  }

  try {
    const safePattern = new RegExp(escapeRegex(rawQuery), 'i');
    const articles = await Article.find({
      $or: [
        { title: safePattern },
        { summary: safePattern },
        { subCategory: safePattern },
      ],
    })
      .populate('category', 'name slug')
      .sort({ fetchedAt: -1 })
      .limit(50);

    res.json(articles);
  } catch (error) {
    console.error('Article search error:', error.message);
    res.status(500).json({ message: 'Internal server error' });
  }
});

// @desc    Get current user's bookmarked articles
// @route   GET /api/articles/bookmarks
// @access  Private
router.get('/bookmarks', protect, async (req, res) => {
  try {
    const user = await User.findById(req.user._id).populate({
      path: 'bookmarks',
      populate: { path: 'category', select: 'name slug' },
    });

    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }

    const sorted = [...(user.bookmarks || [])].sort(
      (a, b) => new Date(b.fetchedAt) - new Date(a.fetchedAt)
    );
    res.json(sorted);
  } catch (error) {
    console.error('Bookmarks fetch error:', error.message);
    res.status(500).json({ message: 'Internal server error' });
  }
});

// @desc    Get articles (can filter by category slug)
// @route   GET /api/articles
// @access  Public
router.get('/', async (req, res) => {
  const { category, limit, page } = req.query;
  const filter = {};

  try {
    if (category) {
      if (typeof category !== 'string') {
        return res.status(400).json({ message: 'Invalid category parameter' });
      }
      const catDoc = await Category.findOne({ slug: category.trim().toLowerCase() });
      if (!catDoc) {
        return res.status(404).json({ message: 'Category not found' });
      }
      filter.category = catDoc._id;
    }

    const parsedLimit = Number.parseInt(limit, 10);
    const queryLimit = Number.isFinite(parsedLimit) && parsedLimit > 0
      ? Math.min(parsedLimit, MAX_LIMIT)
      : 50;

    const parsedPage = Number.parseInt(page, 10);
    const currentPage = Number.isFinite(parsedPage) && parsedPage > 0 ? parsedPage : 1;
    const skip = (currentPage - 1) * queryLimit;

    // For global feed and current affairs, show latest first;
    // for reference branches, group by subCategory and title.
    const sortField = !category || category === 'current-affairs'
      ? { fetchedAt: -1 }
      : { subCategory: 1, title: 1 };

    const articles = await Article.find(filter)
      .populate('category', 'name slug')
      .sort(sortField)
      .skip(skip)
      .limit(queryLimit);

    res.json(articles);
  } catch (error) {
    console.error('Articles fetch error:', error.message);
    res.status(500).json({ message: 'Internal server error' });
  }
});

// @desc    Toggle bookmark on an article for the current user
// @route   POST /api/articles/:id/bookmark
// @access  Private
router.post('/:id/bookmark', protect, async (req, res) => {
  if (!mongoose.isValidObjectId(req.params.id)) {
    return res.status(400).json({ message: 'Invalid article ID' });
  }

  try {
    const articleExists = await Article.exists({ _id: req.params.id });
    if (!articleExists) {
      return res.status(404).json({ message: 'Article not found' });
    }

    const user = await User.findById(req.user._id);
    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }

    const articleIdStr = String(req.params.id);
    const alreadyBookmarked = user.bookmarks.some((id) => String(id) === articleIdStr);

    if (alreadyBookmarked) {
      user.bookmarks = user.bookmarks.filter((id) => String(id) !== articleIdStr);
    } else {
      user.bookmarks.push(req.params.id);
    }

    await user.save();
    res.json({
      bookmarked: !alreadyBookmarked,
      bookmarks: user.bookmarks.map((id) => String(id)),
    });
  } catch (error) {
    console.error('Bookmark toggle error:', error.message);
    res.status(500).json({ message: 'Internal server error' });
  }
});

// @desc    Get single article detail
// @route   GET /api/articles/:id
// @access  Public
router.get('/:id', async (req, res) => {
  if (!mongoose.isValidObjectId(req.params.id)) {
    return res.status(400).json({ message: 'Invalid article ID' });
  }

  try {
    const article = await Article.findById(req.params.id).populate('category', 'name slug');
    if (!article) {
      return res.status(404).json({ message: 'Article not found' });
    }
    res.json(article);
  } catch (error) {
    console.error('Article detail fetch error:', error.message);
    res.status(500).json({ message: 'Internal server error' });
  }
});

export default router;
