import axios from 'axios';
import Category from '../models/Category.js';
import Article from '../models/Article.js';
import IngestionLog from '../models/IngestionLog.js';
import { topicLists } from '../topicLists.js';

let running = false;

function getFirstThreeSentences(text) {
  if (!text) return '';
  const sentences = text.split(/(?<=[.!?])\s+/);
  const valid = sentences.filter((s) => s.trim().length > 10);
  if (valid.length === 0) return text.length > 200 ? `${text.substring(0, 200)}...` : text;
  return valid.slice(0, 3).join(' ');
}

async function fetchWikiData(title) {
  try {
    const url = `https://en.wikipedia.org/w/api.php?action=query&prop=extracts|pageimages&exintro=&explaintext=&piprop=original&titles=${encodeURIComponent(title)}&format=json&origin=*`;
    const response = await axios.get(url, {
      headers: { 'User-Agent': 'YggdrasilKnowledgeAggregator/1.0 (contact: explore@yggdrasil.org)' },
      timeout: 6000,
    });
    const pages = response.data?.query?.pages || {};
    const pageId = Object.keys(pages)[0];

    if (pageId === '-1') {
      console.warn(`Wikipedia page not found for title: ${title}`);
      return null;
    }

    const page = pages[pageId];
    return {
      extract: page.extract || '',
      imageUrl: page.original?.source || null,
    };
  } catch (error) {
    console.error(`Wikipedia fetch failed for ${title}:`, error.message);
    return null;
  }
}

export async function ingestReferenceArticles({ onlyIfEmpty = false } = {}) {
  if (running) {
    console.log('Reference ingestion already running; skipping.');
    return { success: true, skipped: true, articlesAdded: 0, message: 'Already running' };
  }

  running = true;
  let totalAdded = 0;

  try {
    if (onlyIfEmpty) {
      const existingCount = await Article.countDocuments({ contentType: 'reference' });
      if (existingCount > 0) {
        console.log(`Reference seed skipped (${existingCount} reference articles already exist).`);
        return { success: true, skipped: true, articlesAdded: 0, message: 'Already seeded' };
      }
      console.log('No reference articles found — seeding Wikipedia reference branches...');
    } else {
      console.log('Starting reference content ingestion from Wikipedia...');
    }

    const dbCategories = await Category.find();
    if (dbCategories.length === 0) {
      throw new Error('Categories not seeded.');
    }

    for (const branchSlug of Object.keys(topicLists)) {
      const categoryDoc = dbCategories.find((c) => c.slug === branchSlug);
      if (!categoryDoc) {
        console.warn(`Category not found in DB for slug: ${branchSlug}`);
        continue;
      }

      console.log(`Processing branch: ${categoryDoc.name} (${topicLists[branchSlug].length} topics)...`);

      for (const topic of topicLists[branchSlug]) {
        try {
          const sourceUrl = `https://en.wikipedia.org/wiki/${encodeURIComponent(topic.title)}`;
          const exists = await Article.exists({
            $or: [{ title: topic.title }, { sourceUrl }],
          });
          if (exists) continue;

          const wiki = await fetchWikiData(topic.title);
          if (!wiki || !wiki.extract.trim()) continue;

          const summary = getFirstThreeSentences(wiki.extract);
          if (!summary) continue;

          await Article.create({
            title: topic.title,
            summary,
            sourceUrl,
            sourceName: 'Wikipedia',
            imageUrl: wiki.imageUrl,
            category: categoryDoc._id,
            subCategory: topic.subCategory,
            contentType: 'reference',
          });
          totalAdded++;
          console.log(`Successfully ingested: "${topic.title}"`);

          await new Promise((resolve) => setTimeout(resolve, 300));
        } catch (itemError) {
          if (itemError.code !== 11000) {
            console.error(`Error saving topic "${topic.title}":`, itemError.message);
          }
        }
      }
    }

    const message = `Reference ingestion completed. Added ${totalAdded} articles.`;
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
    console.error('Reference ingestion failed:', error.message);
    try {
      await IngestionLog.create({
        timestamp: new Date(),
        status: 'failure',
        articlesAdded: totalAdded,
        message: `Reference ingestion failed: ${error.message}`,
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
