import Parser from 'rss-parser';
import Category from '../models/Category.js';
import Article from '../models/Article.js';
import IngestionLog from '../models/IngestionLog.js';

const parser = new Parser({
  headers: { 'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) YggdrasilAggregator/1.0' },
  timeout: 8000,
});

const NEWS_FEED = {
  url: 'https://feeds.bbci.co.uk/news/world/rss.xml',
  sourceName: 'BBC World News',
  subCategory: 'World News',
};

let running = false;

function getFirstThreeSentences(text) {
  if (!text) return '';
  const cleanText = text.replace(/<[^>]*>/g, '').trim();
  const sentences = cleanText.split(/(?<=[.!?])\s+/);
  const valid = sentences.filter((s) => s.trim().length > 10);
  if (valid.length === 0) return cleanText.length > 200 ? `${cleanText.substring(0, 200)}...` : cleanText;
  return valid.slice(0, 3).join(' ');
}

export async function ingestNewsArticles() {
  if (running) {
    console.log('News ingestion already running; skipping overlapping cycle.');
    return { success: true, skipped: true, articlesAdded: 0, message: 'Already running' };
  }

  running = true;
  let totalAdded = 0;

  try {
    const categoryDoc = await Category.findOne({ slug: 'current-affairs' });
    if (!categoryDoc) {
      throw new Error('Current Affairs category not found. Seed categories first.');
    }

    console.log(`Fetching RSS feed: ${NEWS_FEED.url}`);
    const feed = await parser.parseURL(NEWS_FEED.url);
    console.log(`Fetched ${feed.items.length} items from ${NEWS_FEED.sourceName}.`);

    for (const item of feed.items) {
      try {
        const sourceUrl = item.link || item.guid;
        if (!sourceUrl || !item.title) continue;

        const exists = await Article.exists({
          $or: [{ sourceUrl }, { title: item.title }],
        });
        if (exists) continue;

        const summary = getFirstThreeSentences(item.contentSnippet || item.content || item.summary || '');
        if (!summary) continue;

        await Article.create({
          title: item.title,
          summary,
          sourceUrl,
          sourceName: NEWS_FEED.sourceName,
          imageUrl: null,
          category: categoryDoc._id,
          subCategory: NEWS_FEED.subCategory,
          contentType: 'news',
          fetchedAt: item.pubDate ? new Date(item.pubDate) : new Date(),
        });
        totalAdded++;
      } catch (itemError) {
        if (itemError.code !== 11000) {
          console.error('Error saving news item:', itemError.message);
        }
      }
    }

    const message = `News ingestion completed (${NEWS_FEED.sourceName}). Added ${totalAdded} articles.`;
    console.log(message);

    await IngestionLog.create({
      timestamp: new Date(),
      status: 'success',
      articlesAdded: totalAdded,
      message,
      error: null,
    });

    return { success: true, skipped: false, articlesAdded: totalAdded, message };
  } catch (error) {
    console.error('News ingestion failed:', error.message);
    try {
      await IngestionLog.create({
        timestamp: new Date(),
        status: 'failure',
        articlesAdded: totalAdded,
        message: `News ingestion failed: ${error.message}`,
        error: error.message,
      });
    } catch (logErr) {
      console.error('Failed to record IngestionLog:', logErr.message);
    }
    return { success: false, skipped: false, articlesAdded: totalAdded, message: error.message };
  } finally {
    running = false;
  }
}
