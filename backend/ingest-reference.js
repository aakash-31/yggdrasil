import mongoose from 'mongoose';
import dotenv from 'dotenv';
import axios from 'axios';
import connectDB from './config/db.js';
import Category from './models/Category.js';
import Article from './models/Article.js';
import { topicLists } from './topicLists.js';

// Load env variables
dotenv.config();

// Helper to get first 2-3 sentences
function getFirstThreeSentences(text) {
  if (!text) return '';
  // Split on sentence boundaries
  const sentences = text.split(/(?<=[.!?])\s+/);
  const valid = sentences.filter(s => s.trim().length > 10);
  if (valid.length === 0) return text.substring(0, 200) + '...';
  return valid.slice(0, 3).join(' ');
}

// Fetch Wikipedia data
async function fetchWikiData(title) {
  try {
    const url = `https://en.wikipedia.org/w/api.php?action=query&prop=extracts|pageimages&exintro=&explaintext=&piprop=original&titles=${encodeURIComponent(title)}&format=json&origin=*`;
    const response = await axios.get(url, { 
      headers: { 'User-Agent': 'YggdrasilKnowledgeAggregator/1.0 (contact: explore@yggdrasil.org)' },
      timeout: 6000 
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
      imageUrl: page.original?.source || null
    };
  } catch (error) {
    console.error(`Wikipedia fetch failed for ${title}:`, error.message);
    return null;
  }
}

async function ingestReferenceContent() {
  // Connect to DB
  await connectDB();

  console.log('Starting reference content ingestion from Wikipedia...');
  let totalAdded = 0;

  try {
    // Load categories
    const dbCategories = await Category.find();
    if (dbCategories.length === 0) {
      console.error('Categories not seeded. Please run server first to seed categories.');
      process.exit(1);
    }

    // Loop over each branch in topicLists
    for (const branchSlug of Object.keys(topicLists)) {
      const categoryDoc = dbCategories.find(c => c.slug === branchSlug);
      if (!categoryDoc) {
        console.warn(`Category not found in DB for slug: ${branchSlug}`);
        continue;
      }

      console.log(`Processing branch: ${categoryDoc.name} (${topicLists[branchSlug].length} topics)...`);
      
      for (const topic of topicLists[branchSlug]) {
        try {
          // Check if article with this title already exists
          const exists = await Article.findOne({ title: topic.title });
          if (exists) {
            console.log(`Skipping: "${topic.title}" (already exists in DB)`);
            continue;
          }

          // Fetch from Wikipedia
          console.log(`Fetching: "${topic.title}"`);
          const wiki = await fetchWikiData(topic.title);
          
          if (!wiki || !wiki.extract.trim()) {
            console.warn(`Skipping: "${topic.title}" (no data returned)`);
            continue;
          }

          const summary = getFirstThreeSentences(wiki.extract);

          const article = new Article({
            title: topic.title,
            summary: summary,
            sourceUrl: `https://en.wikipedia.org/wiki/${encodeURIComponent(topic.title)}`,
            sourceName: 'Wikipedia',
            imageUrl: wiki.imageUrl,
            category: categoryDoc._id,
            subCategory: topic.subCategory,
            contentType: 'reference'
          });

          await article.save();
          totalAdded++;
          console.log(`Successfully ingested: "${topic.title}"`);
          
          // Tiny delay to avoid rate limiting
          await new Promise(resolve => setTimeout(resolve, 300));

        } catch (itemError) {
          console.error(`Error saving topic "${topic.title}":`, itemError.message);
        }
      }
    }

    console.log(`Reference ingestion completed! Successfully added ${totalAdded} articles.`);
  } catch (error) {
    console.error('Ingestion process failed:', error.message);
    process.exitCode = 1;
  } finally {
    await mongoose.connection.close();
    console.log('Database connection closed.');
  }
}

// Execute Ingestion
ingestReferenceContent();
