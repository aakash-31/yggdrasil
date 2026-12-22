import Parser from 'rss-parser';
import axios from 'axios';
import Article from '../models/Article.js';
import Category from '../models/Category.js';
import IngestionLog from '../models/IngestionLog.js';
import { summarizeText, classifyText } from './gemini.js';

const parser = new Parser({
  headers: { 'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) YggdrasilAggregator/1.0' },
  timeout: 5000 // 5 seconds timeout
});

const RSS_FEEDS = [
  { url: 'https://feeds.bbci.co.uk/news/world/rss.xml', source: 'BBC World News', defaultSlug: 'current-affairs' },
  { url: 'https://feeds.bbci.co.uk/news/business/rss.xml', source: 'BBC Business', defaultSlug: 'finance' },
  { url: 'https://feeds.bbci.co.uk/news/science_and_environment/rss.xml', source: 'BBC Science & Environment', defaultSlug: 'science' },
  { url: 'https://feeds.bbci.co.uk/news/entertainment_and_arts/rss.xml', source: 'BBC Entertainment & Arts', defaultSlug: 'cinema' },
  { url: 'https://www.historytoday.com/feed', source: 'History Today', defaultSlug: 'history' },
  { url: 'https://www.geographyrealm.com/feed/', source: 'Geography Realm', defaultSlug: 'geography' }
];

const WIKI_TOPICS = [
  { term: 'History of science', defaultSlug: 'science' },
  { term: 'Ancient Rome and archaeology', defaultSlug: 'history' },
  { term: 'History of cinema', defaultSlug: 'cinema' },
  { term: 'Economic history and global finance', defaultSlug: 'finance' },
  { term: 'Deep sea exploration and oceanography', defaultSlug: 'geography' },
  { term: 'Plate tectonics and mountains', defaultSlug: 'geography' },
  { term: 'Renaissance banking Florence', defaultSlug: 'finance' },
  { term: 'French New Wave film movement', defaultSlug: 'cinema' },
  { term: 'Quantum computing development', defaultSlug: 'science' },
  { term: 'Space exploration Mars mission', defaultSlug: 'science' }
];

export const runIngestion = async () => {
  console.log('Starting content ingestion run...');
  const startTime = new Date();
  let articlesAddedCount = 0;
  const errors = [];
  const processedUrls = new Set();

  try {
    // 1. Fetch categories
    const categories = await Category.find();
    if (categories.length === 0) {
      throw new Error('No categories found in database. Ingestion aborted.');
    }

    // List to gather raw feeds
    const rawArticles = [];

    // 2. Fetch RSS Feeds
    for (const feed of RSS_FEEDS) {
      try {
        console.log(`Fetching RSS feed: ${feed.url}`);
        const parsed = await parser.parseURL(feed.url);
        
        for (const item of parsed.items) {
          const url = item.link || item.guid;
          if (!url || processedUrls.has(url)) continue;
          processedUrls.add(url);

          rawArticles.push({
            title: item.title,
            content: item.contentSnippet || item.content || item.summary || '',
            sourceUrl: url,
            sourceName: feed.source,
            imageUrl: null,
            subCategory: feed.source,
            contentType: 'news',
            fetchedAt: item.pubDate ? new Date(item.pubDate) : new Date(),
            defaultSlug: feed.defaultSlug || 'current-affairs'
          });
        }
      } catch (err) {
        console.error(`Error parsing RSS feed ${feed.url}:`, err.message);
        errors.push(`RSS feed error (${feed.url}): ${err.message}`);
      }
    }

    // 3. Fetch Wikipedia Topic Articles
    for (const topic of WIKI_TOPICS) {
      try {
        console.log(`Querying Wikipedia for: ${topic.term}`);
        const searchUrl = `https://en.wikipedia.org/w/api.php?action=query&list=search&srsearch=${encodeURIComponent(topic.term)}&format=json&origin=*`;
        const searchRes = await axios.get(searchUrl, {
          headers: { 'User-Agent': 'YggdrasilKnowledgeAggregator/1.0' },
          timeout: 5000
        });
        
        const searchResults = searchRes.data?.query?.search || [];
        // Process top 2 results per topic to keep ingestion light and relevant
        const topResults = searchResults.slice(0, 2);

        for (const res of topResults) {
          const pageId = res.pageid;
          const url = `https://en.wikipedia.org/wiki/${encodeURIComponent(res.title)}`;
          
          if (processedUrls.has(url)) continue;
          processedUrls.add(url);

          // Get extract (full introduction paragraph) and original image if available
          const extractUrl = `https://en.wikipedia.org/w/api.php?action=query&prop=extracts|pageimages&exintro=&explaintext=&piprop=original&pageids=${pageId}&format=json&origin=*`;
          const extractRes = await axios.get(extractUrl, {
            headers: { 'User-Agent': 'YggdrasilKnowledgeAggregator/1.0' },
            timeout: 5000
          });
          
          const pages = extractRes.data?.query?.pages || {};
          const pageData = pages[pageId] || {};
          const extractText = pageData.extract || res.snippet || '';

          rawArticles.push({
            title: res.title,
            content: extractText.replace(/<[^>]*>/g, ''), // Strip tags just in case
            sourceUrl: url,
            sourceName: 'Wikipedia',
            imageUrl: pageData.original?.source || null,
            subCategory: topic.term,
            contentType: 'reference',
            fetchedAt: new Date(),
            defaultSlug: topic.defaultSlug
          });
        }
      } catch (err) {
        console.error(`Error querying Wikipedia for ${topic.term}:`, err.message);
        errors.push(`Wiki error (${topic.term}): ${err.message}`);
      }
    }

    console.log(`Fetched ${rawArticles.length} raw articles. Processing duplicates and running summarizer/classifier...`);

    // 4. Process raw articles (check duplicate, classify, summarize, and save)
    for (const item of rawArticles) {
      try {
        // Check if article already exists by sourceUrl or title (unique in schema)
        const exists = await Article.findOne({
          $or: [{ sourceUrl: item.sourceUrl }, { title: item.title }]
        });
        if (exists) {
          continue; // Deduplicated!
        }

        // Get matching categories
        let matchedCategories = await classifyText(item.title, item.content, categories);
        
        // If classifier returned empty, default to item's default category slug
        if (matchedCategories.length === 0) {
          const fallbackCat = categories.find(c => c.slug === item.defaultSlug) || categories.find(c => c.slug === 'current-affairs');
          if (fallbackCat) matchedCategories.push(fallbackCat);
        }

        const primaryCategory = matchedCategories[0];
        if (!primaryCategory) {
          continue;
        }

        // Generate summary
        const summary = await summarizeText(item.title, item.content);

        // Save Article matching models/Article.js schema
        const newArticle = new Article({
          title: item.title,
          summary: summary,
          sourceUrl: item.sourceUrl,
          sourceName: item.sourceName,
          imageUrl: item.imageUrl || null,
          category: primaryCategory._id,
          subCategory: item.subCategory || 'General',
          contentType: item.contentType || 'reference',
          fetchedAt: item.fetchedAt || new Date()
        });

        await newArticle.save();
        articlesAddedCount++;
      } catch (err) {
        if (err.code === 11000) {
          continue; // Duplicate title race condition
        }
        console.error(`Failed to process article "${item.title}":`, err.message);
        // Continue parsing next articles
      }
    }

    // 5. Log success status
    const duration = (new Date() - startTime) / 1000;
    const logMessage = `Ingested successfully. Added ${articlesAddedCount} articles in ${duration}s. Feeds processed: ${RSS_FEEDS.length}, Wikipedia Topics: ${WIKI_TOPICS.length}.`;
    console.log(logMessage);

    const successLog = new IngestionLog({
      timestamp: new Date(),
      status: 'success',
      articlesAdded: articlesAddedCount,
      message: logMessage,
      error: errors.length > 0 ? errors.join('; ') : null
    });
    await successLog.save();

    return {
      success: true,
      articlesAdded: articlesAddedCount,
      message: logMessage
    };

  } catch (error) {
    console.error('Ingestion cycle failed:', error.message);
    const failureLog = new IngestionLog({
      timestamp: new Date(),
      status: 'failure',
      articlesAdded: articlesAddedCount,
      message: `Ingestion failed: ${error.message}`,
      error: error.message
    });
    await failureLog.save();

    return {
      success: false,
      articlesAdded: articlesAddedCount,
      message: error.message
    };
  }
};
