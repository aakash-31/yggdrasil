import { GoogleGenerativeAI } from '@google/generative-ai';

let genAI = null;
let initializedKey = null;

function getGenAI() {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey) {
    return null;
  }
  if (!genAI || initializedKey !== apiKey) {
    genAI = new GoogleGenerativeAI(apiKey);
    initializedKey = apiKey;
  }
  return genAI;
}

// Keyword-based classification fallback mapping
const categoryKeywords = {
  'history': ['history', 'historic', 'ancient', 'empire', 'dynasty', 'archaeologist', 'archaeological', 'roman', 'medieval', 'century', 'renaissance', 'antiquity', 'pharaoh', 'war', 'civilization'],
  'geography': ['geography', 'geographical', 'map', 'continent', 'river', 'mountain', 'sea', 'ocean', 'border', 'country', 'territory', 'landscape', 'region', 'island', 'desert', 'location', 'volcano'],
  'current-affairs': ['news', 'politics', 'policy', 'government', 'election', 'president', 'protest', 'global events', 'summit', 'administration', 'treaty', 'diplomatic', 'parliament', 'senate'],
  'science': ['science', 'scientific', 'physics', 'biology', 'chemistry', 'space', 'astronomy', 'star', 'galaxy', 'quantum', 'research', 'study', 'researchers', 'scientist', 'laboratory', 'technology', 'medicine', 'genetics', 'brain'],
  'cinema': ['cinema', 'film', 'movie', 'actor', 'actress', 'director', 'hollywood', 'screen', 'theater', 'box office', 'festival', 'drama', 'cinematography', 'screening'],
  'finance': ['finance', 'financial', 'economy', 'economic', 'market', 'stock', 'banking', 'investment', 'interest rate', 'trade', 'inflation', 'dollar', 'money', 'business', 'bank', 'capital']
};

/**
 * Summarize text into exactly 2-3 sentences.
 */
export const summarizeText = async (title, content) => {
  const textToSummarize = `${title}. ${content}`;

  const client = getGenAI();
  if (!client) {
    return fallbackSummarizer(textToSummarize);
  }

  try {
    const model = client.getGenerativeModel({ model: 'gemini-1.5-flash' });
    const prompt = `You are Yggdrasil, an editorial knowledge curator. Summarize the following news/article content into exactly 2-3 clean, engaging, and informative sentences suitable for a literary magazine. Do not use generic summary openings like "This article discusses". Focus purely on the core facts and intrigue.
Title: ${title}
Content: ${content}`;

    const result = await model.generateContent(prompt);
    const summary = result.response.text().trim();
    return summary || fallbackSummarizer(textToSummarize);
  } catch (error) {
    console.error('Gemini Summarization Error, falling back:', error.message);
    return fallbackSummarizer(textToSummarize);
  }
};

/**
 * Classify article into categories.
 */
export const classifyText = async (title, content, categories) => {
  const textToClassify = `${title} ${content}`;
  const categoryNames = categories.map(c => c.name);

  const client = getGenAI();
  if (!client) {
    return fallbackClassifier(textToClassify, categories);
  }

  try {
    const model = client.getGenerativeModel({ model: 'gemini-1.5-flash' });
    const prompt = `You are Yggdrasil, an editorial knowledge curator. Categorize this article into one or more of these specific categories: ${categoryNames.join(', ')}.
An article can belong to multiple categories if it genuinely touches them. Return ONLY a JSON array of strings matching the category names exactly (e.g. ["History", "Cinema"]). Do not write anything else.

Title: ${title}
Content: ${content}`;

    const result = await model.generateContent(prompt);
    const responseText = result.response.text().trim();

    // Parse the JSON array
    const jsonMatch = responseText.match(/\[.*\]/s);
    if (jsonMatch) {
      const matchedNames = JSON.parse(jsonMatch[0]);
      // Map names back to category objects
      const matchedCats = categories.filter(c => matchedNames.includes(c.name));
      if (matchedCats.length > 0) return matchedCats;
    }

    return fallbackClassifier(textToClassify, categories);
  } catch (error) {
    console.error('Gemini Classification Error, falling back:', error.message);
    return fallbackClassifier(textToClassify, categories);
  }
};

// Fallback Summarizer
function fallbackSummarizer(text) {
  // Strip HTML
  const cleanText = text.replace(/<[^>]*>/g, '').trim();

  // Split into sentences using a simple punctuation regex
  const sentences = cleanText.split(/(?<=[.!?])\s+/);

  // Filter out very short or empty strings
  const validSentences = sentences.filter(s => s.trim().length > 10);

  if (validSentences.length === 0) {
    return cleanText.substring(0, 150) + '...';
  }

  // Get first 2 or 3 sentences
  const limit = Math.min(validSentences.length, 3);
  let summary = validSentences.slice(0, limit).join(' ');

  // If it's too long, truncate it
  if (summary.length > 350) {
    summary = summary.substring(0, 347) + '...';
  }

  return summary;
}

// Fallback Classifier
function fallbackClassifier(text, categories) {
  const lowercaseText = text.toLowerCase();
  const matchedCategories = [];

  for (const category of categories) {
    const slug = category.slug;
    const keywords = categoryKeywords[slug] || [];

    const matchesKeyword = keywords.some(keyword => {
      const regex = new RegExp(`\\b${keyword}\\b`, 'i');
      return regex.test(lowercaseText);
    });

    if (matchesKeyword) {
      matchedCategories.push(category);
    }
  }

  // If no match found, pick standard categories by simple keyword or return Current Affairs
  if (matchedCategories.length === 0) {
    const defaultCat = categories.find(c => c.slug === 'current-affairs') || categories[0];
    matchedCategories.push(defaultCat);
  }

  return matchedCategories;
}
