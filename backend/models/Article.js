import mongoose from 'mongoose';

const articleSchema = new mongoose.Schema({
  title: {
    type: String,
    required: true,
    trim: true,
    unique: true // Deduplicate by title
  },
  summary: {
    type: String,
    required: true,
  },
  sourceUrl: {
    type: String,
    required: true,
    trim: true,
  },
  sourceName: {
    type: String,
    required: true,
    default: 'Wikipedia',
  },
  imageUrl: {
    type: String,
    default: null,
  },
  category: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Category',
    required: true,
  },
  subCategory: {
    type: String,
    required: true,
  },
  contentType: {
    type: String,
    enum: ['reference', 'news'],
    default: 'reference',
  },
  fetchedAt: {
    type: Date,
    default: Date.now,
  }
});

articleSchema.index({ category: 1, fetchedAt: -1 });
articleSchema.index({ category: 1, subCategory: 1, title: 1 });
articleSchema.index({ sourceUrl: 1 });

const Article = mongoose.model('Article', articleSchema);
export default Article;
